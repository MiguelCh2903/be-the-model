/**
 * node src/run-fix.ts <model> [set: reserved] [attempts: 3] [task ids, comma separated] [retry]
 *
 * The same tasks with the tools as they are and with the fix written in
 * experiment/fixes/<set>.json, taking turns. What is already saved is not
 * repeated, so an interrupted run can simply be started again; "retry" gives
 * its one repeat to what failed for technical reasons.
 *
 * "cases-reserved" is the fix of protocol 1.4, and "cases-reserved-2" that of
 * 1.5: their answers are checked in cases.ts, and what counts is how many are wrong. "reserved" is that of 1.3.
 * Any other set is a rehearsal: Sentry gets it under the environment
 * "test" and the result files stay in app/.local, away from the evidence.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { RunRecord, Task } from "./types.ts";
import { changedFiles, hash, savedFingerprints } from "./fingerprints.ts";
import { runCase, type CaseTask } from "./cases.ts";
import { compare, compareAnswers, fixedToolbox, fixFile, isTechnical, loadFix, MAX_TRIES, taskFor, VERSIONS, type Version } from "./fixes.ts";
import { modelSeat } from "./seat-model.ts";
import { OMITTED_TOOLS, openToolbox } from "./tools.ts";
import { runTask } from "./loop.ts";
import { flushTelemetry, startTelemetry } from "./telemetry.ts";
import { APP_DIR, RESULTS_DIR, TASKS_DIR } from "./paths.ts";

const words = process.argv.slice(2);
const retry = words.includes("retry");
const [model, set = "reserved", attempts = "3", only] = words.filter((word) => word !== "retry");
if (!model) throw new Error("Usage: node src/run-fix.ts <model> [set] [attempts] [task ids] [retry]");
if (OMITTED_TOOLS.length) throw new Error("Unset OMIT_TOOLS: the fix is the only change.");

const cases = set === "cases-reserved" || set === "cases-reserved-2";
const real = set === "reserved" || cases;
if (real) {
  if (attempts !== "3" || only) throw new Error("The protocol asks for every reserved task, 3 attempts with each version");
  // Nobody opens the reserved tasks until the fix is written down for good.
  const changed = changedFiles();
  if (changed.length) throw new Error(`Frozen files changed: ${changed.join(", ")}`);
  if (!savedFingerprints().files[fixFile(set)]) throw new Error(`Write ${fixFile(set)} and freeze it first: npm run fingerprints -- write fix`);
}
const fix = loadFix(set);
const fixHash = hash(fixFile(set));
const resultsDir = real ? RESULTS_DIR : join(APP_DIR, ".local", "results");
const all: (Task | CaseTask)[] = JSON.parse(readFileSync(join(TASKS_DIR, `${set}.json`), "utf8")).tasks;
const tasks = only ? all.filter(({ id }) => only.split(",").includes(id)) : all;

const runs = VERSIONS.flatMap((version) => {
  const dir = join(resultsDir, `${set}-${version}`, model.replace(/[^\w.-]+/g, "-"));
  return existsSync(dir) ? readdirSync(dir).map((file) => JSON.parse(readFileSync(join(dir, file), "utf8")) as RunRecord) : [];
});
if (runs.some(({ settings }) => settings.fix && settings.fix !== fixHash)) throw new Error(`${fixFile(set)} changed after some runs were made with it`);

const planned = Array.from({ length: Number(attempts) }, (_, i) => tasks.map((task) => ({ task, taskId: task.id, attempt: i + 1 }))).flat();
const queue = planned.flatMap(({ task, attempt }, i) =>
  // Whoever goes second finds the services as the first one left them, so they swap places.
  (i % 2 ? VERSIONS.toReversed() : [...VERSIONS])
    .filter((version) => {
      const tries = runs.filter((run) => run.taskSet === `${set}-${version}` && run.taskId === task.id && run.attempt === attempt);
      return !tries.length || (retry && tries.length < MAX_TRIES && tries.every(isTechnical));
    })
    .map((version) => ({ task, attempt, version })),
);

// "7 days of forecast" is other dates tomorrow, so both versions need the same UTC day (until 19:00 in Lima).
const utcDay = () => new Date().toISOString().slice(0, 10);
const day = runs.map(({ startedAt }) => startedAt.slice(0, 10)).sort()[0] ?? utcDay();
if (queue.length && day === utcDay()) await work();
else if (queue.length) console.log(`These runs began on ${day} UTC and that day is over: ${queue.length} were left undone.`);
report();

async function work() {
  // The rehearsal took about a minute and a half each, and the cases half a minute; this leaves some margin.
  const each = cases ? 1 : 2;
  const left = (Date.parse(`${day}T24:00:00Z`) - Date.now()) / 60_000;
  if (!runs.length && left < queue.length * each) {
    throw new Error(`${queue.length} runs may take ${queue.length * each} minutes and the UTC day ends in ${Math.round(left)}. Start after it changes.`);
  }
  const { models } = await (await fetch("http://127.0.0.1:11434/api/tags")).json();
  const installed = models.find((entry: any) => entry.name === model);
  if (!installed) throw new Error(`${model} is not installed`);

  const original = await openToolbox();
  try {
    const toolboxes = { original, fixed: fixedToolbox(original, fix) } satisfies Record<Version, typeof original>;
    console.log(`Telemetry: ${startTelemetry(real ? set : "test")} | ${queue.length} runs to go`);
    for (const { task, attempt, version } of queue) {
      if (utcDay() !== day) {
        console.log("The UTC day is over: stopping here.");
        break;
      }
      const settings = { model: model!, numCtx: 32_768, numPredict: 8192, seed: attempt };
      const name = `${task.id} a${attempt} ${version}`;
      try {
        const options = {
          toolbox: toolboxes[version],
          attempt,
          seat: modelSeat(settings),
          settings: { ...settings, seedPerTurn: "seed * 1000 + turn", numGpu: 99, digest: installed.digest, quantization: installed.details?.quantization_level, ...(version === "fixed" ? { fix: fixHash } : {}) },
          resultsDir,
        };
        const run = cases
          ? await runCase({ ...options, task: taskFor(task as CaseTask, version, fix) })
          : await runTask({ ...options, task: taskFor(task as Task, version, fix) });
        runs.push(run);
        console.log([name, isTechnical(run) ? "TECHNICAL" : run.verdict?.correct ? "OK" : "FAIL", `${Math.round(run.decidingMs / 1000)}s deciding`, run.failure ?? run.verdict?.detail].join(" | "));
      } catch (error) {
        // The answer could not be verified, so nothing was saved. It stays pending and the rest goes on.
        console.log(`${name} | NOT SAVED | ${error instanceof Error ? error.message : error}`);
      }
      await flushTelemetry();
    }
  } finally {
    await original.close();
    await flushTelemetry();
  }
}

function report() {
  if (cases) {
    const { pairs, lost, pending, original, fixed, conclusion } = compareAnswers(runs, planned);
    console.log(`\n${pairs} of ${planned.length} runs with each version`);
    console.log(`  wrong: ${original.wrong} original, ${fixed.wrong} fixed`);
    console.log(`  wrong without a single error: ${original.silent} original, ${fixed.silent} fixed`);
    if (lost.length) console.log(`  left out in both versions, technical failure twice: ${lost.join(", ")}`);
    if (pending) console.log(`  ${pending} pending. Run it again; add "retry" for the technical failures, once the services are back`);
    return console.log(`  ${conclusion}`);
  }
  const { pairs, lost, pending, original, fixed, conclusion } = compare(runs, fix, planned);
  console.log(`\n${real ? "" : "REHEARSAL, not evidence. "}${pairs} of ${planned.length} runs with each version`);
  console.log(`  stumbled with ${fix.tool}: ${original.stumbled} original, ${fixed.stumbled} fixed`);
  console.log(`  correct: ${original.correct} original, ${fixed.correct} fixed`);
  if (lost.length) console.log(`  left out in both versions, technical failure twice: ${lost.join(", ")}`);
  if (pending) console.log(`  ${pending} pending. Run it again; add "retry" for the technical failures, once the services are back`);
  console.log(`  ${conclusion}`);
}
