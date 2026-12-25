/** node src/summary.ts [set] [attempt: 1] - counts straight from the result files. */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { RunRecord, Task } from "./types.ts";
import { checkCall, isStumble, targetOfTask } from "./checks.ts";
import { RESULTS_DIR, TASKS_DIR } from "./paths.ts";

const set = process.argv[2] ?? "pilot";
const root = join(RESULTS_DIR, set);
const attempt = Number(process.argv[3] ?? 1);
const { tasks, seed }: { tasks: Task[]; seed: number } = JSON.parse(readFileSync(join(TASKS_DIR, `${set.split(/-(?:without-|original$|fixed$)/)[0]}.json`), "utf8"));
const targets = new Map(tasks.map((task) => [task.id, targetOfTask(task)]));
const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

for (const seat of readdirSync(root)) {
  const runs = readdirSync(join(root, seat)).map(
    (file) => JSON.parse(readFileSync(join(root, seat, file), "utf8")) as RunRecord,
  );
  const tools = runs.flatMap((run) => run.steps.filter((step) => step.type === "tool").map((step) => ({ run, step })));
  const failed = tools.filter(({ step }) => step.result?.isError);
  const usage = runs.flatMap((run) => (run.usage ? [run.usage] : []));

  console.log(`\n${seat}: ${runs.filter((run) => run.verdict?.correct).length} of ${runs.length} correct`);
  for (const id of [...new Set(runs.map((run) => run.taskId))].sort()) {
    const same = runs.filter((run) => run.taskId === id);
    const misses = same.filter((run) => !run.verdict?.correct);
    console.log(
      `  ${id}: ${same.length - misses.length}/${same.length}` +
        misses.map((run) => `\n      a${run.attempt} ${run.outcome}: ${run.failure ?? run.verdict?.detail}`).join(""),
    );
  }
  const byTask = Map.groupBy(runs, (run) => run.taskId);
  const passed = [...byTask.values()].filter((same) => same.filter((run) => run.verdict?.correct).length > same.length / 2);
  console.log(`  ${passed.length} of ${byTask.size} tasks right in most attempts`);
  console.log(`  ${average(runs.map((run) => run.decidingMs / 1000)).toFixed(0)} s deciding per task`);
  if (usage.length) {
    console.log(`  ${Math.round(average(usage.map((u) => u.inputTokens)))} in / ${Math.round(average(usage.map((u) => u.outputTokens)))} out tokens per task`);
  }
  console.log(`  ${failed.length} of ${tools.length} tool calls failed`);
  const kinds = Map.groupBy(failed, ({ step }) => `${step.call!.name}: ${step.result!.text.replace(/\s+/g, " ").slice(0, 150)}`);
  for (const [kind, cases] of [...kinds].sort((a, b) => b[1].length - a[1].length)) {
    console.log(`    ${cases.length}x ${kind}\n        e.g. ${cases[0]!.run.taskId} ${JSON.stringify(cases[0]!.step.call!.arguments).slice(0, 160)}`);
  }

  // The same marks the spans carry, to compare with Sentry. Runs from before
  // protocol 0.6 did not keep them, so they are worked out here.
  const calls = runs.flatMap((run) => {
    let decision = 0;
    return run.steps.flatMap(({ decision: made, call, result, check }) => {
      if (made) decision++;
      return call && result ? [{ run, decision, tool: call.name, check: check ?? checkCall(targets.get(run.taskId) ?? {}, call, result) }] : [];
    });
  });
  console.log("  tool.check");
  for (const [kind, same] of [...Map.groupBy(calls, ({ tool, check }) => `${tool} ${check}`)].sort((a, b) => b[1].length - a[1].length)) {
    console.log(`    ${same.length}x ${kind}`);
  }
  // Drawn by hash: the seed was fixed before the runs, and the id of a run is
  // not known until it happens, so nobody can choose who comes first.
  const drawn = ({ run, decision }: (typeof calls)[number]) => createHash("sha256").update(`${seed} ${run.runId} ${decision}`).digest("hex");
  const inOrder = (some: typeof calls) => some.sort((a, b) => (drawn(a) < drawn(b) ? -1 : 1));
  const show = ({ run, decision, tool, check }: (typeof calls)[number]) => console.log(`    ${run.taskId} ${tool} ${check}: decision ${decision} of ${run.runId}`);
  const here = calls.filter(({ run }) => run.attempt === attempt);
  const first = Map.groupBy(here.filter(({ check }) => isStumble(check)), ({ run, tool }) => `${run.taskId} ${tool}`);
  console.log(`  ${first.size} candidates in attempt ${attempt}, as drawn: the first stumble with each tool in each task`);
  inOrder([...first.values()].map(([call]) => call!)).forEach(show);
  const clean = [...Map.groupBy(here, ({ run, decision }) => `${run.runId} ${decision}`).values()].filter((same) => same.every(({ check }) => check === "ok"));
  console.log(`  ${clean.length} decisions without a stumble, as drawn; the first six`);
  inOrder(clean.map(([call]) => call!)).slice(0, 6).forEach(show);
}
