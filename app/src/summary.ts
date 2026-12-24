/** node src/summary.ts [set] - counts straight from the result files. */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { RunRecord } from "./types.ts";
import { RESULTS_DIR } from "./paths.ts";

const root = join(RESULTS_DIR, process.argv[2] ?? "pilot");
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
}
