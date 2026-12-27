/**
 * node src/run-cases.ts <model> [retry]
 *
 * The tasks of protocol 1.4, 3 attempts each. What is already saved is not
 * repeated, so an interrupted run can simply be started again; "retry" gives
 * its one repeat to what failed for technical reasons.
 *
 * With TRIAL=c1-1,c2-1 it is a trial of the code: Sentry gets it under the
 * environment "test" and the files stay in app/.local, away from the evidence.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { RunRecord } from "./types.ts";
import { runCase, type CaseTask } from "./cases.ts";
import { changedFiles, savedFingerprints } from "./fingerprints.ts";
import { isTechnical, MAX_TRIES } from "./fixes.ts";
import { modelSeat } from "./seat-model.ts";
import { OMITTED_TOOLS, openToolbox } from "./tools.ts";
import { flushTelemetry, startTelemetry } from "./telemetry.ts";
import { APP_DIR, RESULTS_DIR, TASKS_DIR } from "./paths.ts";

const [model, retry] = process.argv.slice(2);
if (!model) throw new Error("Usage: node src/run-cases.ts <model> [retry]");
if (OMITTED_TOOLS.length) throw new Error("Unset OMIT_TOOLS: these runs use every tool.");
const trial = process.env.TRIAL?.split(",");
if (!trial) {
  const changed = changedFiles();
  if (changed.length) throw new Error(`Frozen files changed: ${changed.join(", ")}`);
  if (!savedFingerprints().files["experiment/tasks/cases.json"]) throw new Error("Freeze the tasks first: npm run fingerprints -- write");
}
const resultsDir = trial ? join(APP_DIR, ".local", "results") : RESULTS_DIR;
const all: CaseTask[] = JSON.parse(readFileSync(join(TASKS_DIR, "cases.json"), "utf8")).tasks;
const tasks = trial ? all.filter(({ id }) => trial.includes(id)) : all;

const dir = join(resultsDir, "cases", model.replace(/[^\w.-]+/g, "-"));
const saved = existsSync(dir) ? readdirSync(dir).map((name) => JSON.parse(readFileSync(join(dir, name), "utf8")) as RunRecord) : [];
const queue = [1, ...(trial ? [] : [2, 3])]
  .flatMap((attempt) => tasks.map((task) => ({ task, attempt })))
  .filter(({ task, attempt }) => {
    const tries = saved.filter((run) => run.taskId === task.id && run.attempt === attempt);
    return trial || !tries.length || (retry === "retry" && tries.length < MAX_TRIES && tries.every(isTechnical));
  });

const { models } = await (await fetch("http://127.0.0.1:11434/api/tags")).json();
const installed = models.find((entry: any) => entry.name === model);
if (!installed) throw new Error(`${model} is not installed`);
const toolbox = await openToolbox();
try {
  console.log(`Telemetry: ${startTelemetry(trial ? "test" : "cases")} | ${queue.length} runs to go`);
  for (const [i, { task, attempt }] of queue.entries()) {
    const settings = { model, numCtx: 32_768, numPredict: 8192, seed: attempt };
    const name = `${i + 1}/${queue.length} ${task.id} a${attempt}`;
    try {
      const run = await runCase({
        task,
        attempt,
        toolbox,
        resultsDir,
        seat: modelSeat(settings),
        settings: { ...settings, seedPerTurn: "seed * 1000 + turn", numGpu: 99, digest: installed.digest, quantization: installed.details?.quantization_level },
      });
      const tools = run.steps.filter(({ type }) => type === "tool");
      const outcome = isTechnical(run) ? "TECHNICAL" : run.verdict?.correct ? "OK" : run.silentFailure ? "SILENT" : "FAIL";
      console.log([name, outcome, `${tools.length} tools (${tools.filter(({ result }) => result?.isError).length} errors)`, `${Math.round((run.decidingMs + run.toolMs) / 1000)}s`, run.failure ?? run.verdict?.detail].join(" | "));
    } catch (error) {
      // The answer could not be checked, so nothing was saved. It stays pending and the rest goes on.
      console.log(`${name} | NOT SAVED | ${error instanceof Error ? error.message : error}`);
    }
    await flushTelemetry();
  }
} finally {
  await toolbox.close();
  await flushTelemetry();
}
