/**
 * node src/recheck.ts <set>
 * Applies the current verifier to answers already saved. The run files are never
 * changed: both verdicts go to experiment/results/<set>-recheck.json.
 * Forecasts are asked again, so use it soon after the runs.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PROTOCOL_VERSION } from "./loop.ts";
import { RESULTS_DIR, TASKS_DIR } from "./paths.ts";
import type { RunRecord, Task } from "./types.ts";
import { verify } from "./verify.ts";

const set = process.argv[2];
if (!set) throw new Error("Usage: node src/recheck.ts <set>");
const tasks: Task[] = JSON.parse(readFileSync(join(TASKS_DIR, `${set}.json`), "utf8")).tasks;

const rows = [];
for (const seat of readdirSync(join(RESULTS_DIR, set))) {
  for (const file of readdirSync(join(RESULTS_DIR, set, seat))) {
    const run: RunRecord = JSON.parse(readFileSync(join(RESULTS_DIR, set, seat, file), "utf8"));
    if (run.outcome !== "answered") continue;
    const now = await verify(tasks.find((task) => task.id === run.taskId)!, run.finalText);
    rows.push({
      seat, runId: run.runId, taskId: run.taskId, attempt: run.attempt,
      before: { protocolVersion: run.protocolVersion, correct: run.verdict?.correct, detail: run.verdict?.detail },
      now: { protocolVersion: PROTOCOL_VERSION, correct: now.correct, detail: now.detail },
    });
  }
}

writeFileSync(
  join(RESULTS_DIR, `${set}-recheck.json`),
  JSON.stringify({ set, checkedAt: new Date().toISOString(), rows }, null, 2) + "\n",
);
for (const row of rows.filter((row) => row.before.correct !== row.now.correct)) {
  console.log(`${row.seat} ${row.taskId} a${row.attempt}: ${row.before.correct} -> ${row.now.correct} | ${row.now.detail}`);
}
console.log(`before: ${rows.filter((row) => row.before.correct).length} of ${rows.length}; now: ${rows.filter((row) => row.now.correct).length} of ${rows.length}`);
