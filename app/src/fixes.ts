import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { RunRecord, Task, ToolDefinition } from "./types.ts";
import type { Toolbox } from "./tools.ts";
import { isStumble } from "./checks.ts";
import { ROOT_DIR } from "./paths.ts";

/**
 * One change to what the agent is told, written down before it is tried. The
 * servers stay as their authors publish them (ADR-0004): only the texts the
 * model reads change, in this layer of ours.
 */
export interface Fix {
  /** What the comparison with people suggested. */
  why: string;
  /** The tool whose stumbles are counted. */
  tool: string;
  /** Either texts of the tools... */
  edits?: Edit[];
  /** ...or one more line for the agent, after the errand: the system prompt is frozen with the loop. */
  instruction?: string;
}

export interface Edit {
  tool: string;
  /** Without a field, the description of the tool itself. */
  field?: string;
  /** Word for word as the server gives it; empty when the field has no description. */
  from: string;
  to: string;
}

export const VERSIONS = ["original", "fixed"] as const;
export type Version = (typeof VERSIONS)[number];

export const fixFile = (set: string) => `experiment/fixes/${set}.json`;
export const loadFix = (set: string): Fix => JSON.parse(readFileSync(join(ROOT_DIR, fixFile(set)), "utf8"));

/** The tools as the fix describes them. What they do is untouched. */
export function fixedToolbox(toolbox: Toolbox, fix: Fix): Toolbox {
  if (!fix.why?.trim()) throw new Error("The fix does not say why");
  if (Boolean(fix.edits?.length) === Boolean(fix.instruction?.trim())) throw new Error("A fix is either edits or an instruction: one change at a time");
  if (!toolbox.definitions.some(({ name }) => name === fix.tool)) throw new Error(`There is no tool named ${fix.tool}`);
  const definitions = structuredClone(toolbox.definitions);
  for (const edit of fix.edits ?? []) {
    const place = placeOf(definitions, edit);
    const now = place.description ?? "";
    // A text that is not there would silently repeat the original version.
    if (edit.from ? now.split(edit.from).length !== 2 : now) {
      throw new Error(`"${edit.from}" must appear once in ${[edit.tool, edit.field].filter(Boolean).join(".")}, which says: "${now}"`);
    }
    if (edit.from === edit.to) throw new Error("An edit changes nothing");
    // As a function, so that "$&" and the like stay plain text.
    place.description = edit.from ? now.replace(edit.from, () => edit.to) : edit.to;
  }
  return { ...toolbox, definitions };
}

function placeOf(definitions: ToolDefinition[], { tool, field }: Edit): { description?: string } {
  const definition = definitions.find(({ name }) => name === tool);
  const place = field ? (definition?.inputSchema.properties as Record<string, { description?: string }> | undefined)?.[field] : definition;
  if (!place) throw new Error(`There is no ${[tool, field].filter(Boolean).join(".")}`);
  return place;
}

/** Each version has its own group, in the files and in Sentry. */
export function taskFor<T extends Pick<Task, "set" | "prompt">>(task: T, version: Version, fix: Fix): T {
  return {
    ...task,
    set: `${task.set}-${version}` as Task["set"],
    prompt: version === "fixed" && fix.instruction ? `${task.prompt}\n\n${fix.instruction}` : task.prompt,
  };
}

export const versionOf = (run: RunRecord): Version => (run.taskSet.endsWith("-fixed") ? "fixed" : "original");

/**
 * Failures that are not of the decision. A wrong answer after a service was
 * down is one of them; a right one stands. On the main tasks this picks the
 * same four runs that were set aside by hand.
 */
export function isTechnical(run: RunRecord): boolean {
  return run.outcome === "technical_failure" || (!run.verdict?.correct && run.steps.some(({ check }) => check === "service_failure"));
}

/** The protocol allows one repeat, with the same seed. */
export const MAX_TRIES = 2;

type Planned = { taskId: string; attempt: number }[];
type Conclusion = "unfinished" | "cannot conclude" | "worked" | "did not work";

export interface Comparison {
  /** Task and attempt with a valid run of both versions. */
  pairs: number;
  /** Lost to technical failures twice: neither version counts, so that both are counted over the same tasks. */
  lost: string[];
  /** Still to run or to repeat. */
  pending: number;
  original: Count;
  fixed: Count;
  conclusion: Conclusion;
}
interface Count {
  stumbled: number;
  correct: number;
}

function pairUp(runs: RunRecord[], planned: Planned) {
  const pairs: Record<Version, RunRecord>[] = [];
  const lost: string[] = [];
  let pending = 0;
  for (const { taskId, attempt } of planned) {
    const tries = (version: Version) => runs.filter((run) => run.taskId === taskId && run.attempt === attempt && versionOf(run) === version);
    const [original, fixed] = VERSIONS.map((version) => tries(version).find((run) => !isTechnical(run)));
    if (original && fixed) pairs.push({ original, fixed });
    else if (VERSIONS.some((version) => tries(version).filter(isTechnical).length >= MAX_TRIES)) lost.push(`${taskId} a${attempt}`);
    else pending++;
  }
  return { pairs, lost, pending };
}

/** The criterion of protocol 1.0, "Probar el arreglo", steps 4 to 6. */
export function compare(runs: RunRecord[], fix: Pick<Fix, "tool">, planned: Planned): Comparison {
  const { pairs, lost, pending } = pairUp(runs, planned);
  const count = (version: Version): Count => ({
    stumbled: pairs.filter((pair) => pair[version].steps.some(({ call, check }) => call?.name === fix.tool && isStumble(check))).length,
    correct: pairs.filter((pair) => pair[version].verdict?.correct).length,
  });
  const [original, fixed] = [count("original"), count("fixed")];
  return {
    pairs: pairs.length,
    lost,
    pending,
    original,
    fixed,
    conclusion: pending
      ? "unfinished"
      : original.stumbled < 4
        ? "cannot conclude"
        : fixed.stumbled <= original.stumbled / 2 && fixed.correct >= original.correct - 2
          ? "worked"
          : "did not work",
  };
}

/** The criterion of protocol 1.4, step 6: wrong answers, because those failures give no sign. */
export function compareAnswers(runs: RunRecord[], planned: Planned) {
  const { pairs, lost, pending } = pairUp(runs, planned);
  const count = (version: Version) => ({
    wrong: pairs.filter((pair) => !pair[version].verdict?.correct).length,
    silent: pairs.filter((pair) => pair[version].silentFailure).length,
  });
  const [original, fixed] = [count("original"), count("fixed")];
  const conclusion: Conclusion = pending ? "unfinished" : original.wrong < 4 ? "cannot conclude" : fixed.wrong <= original.wrong / 2 ? "worked" : "did not work";
  return { pairs: pairs.length, lost, pending, original, fixed, conclusion };
}
