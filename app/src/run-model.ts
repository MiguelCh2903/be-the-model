/** node src/run-model.ts <model> [set] [attempts: "5", or "2-3" to continue] [task ids, comma separated] */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Task } from "./types.ts";
import { modelSeat } from "./seat-model.ts";
import { inToolGroup, OMITTED_TOOLS, openToolbox } from "./tools.ts";
import { runTask } from "./loop.ts";
import { flushTelemetry, startTelemetry } from "./telemetry.ts";
import { TASKS_DIR } from "./paths.ts";

const [model, set = "pilot", attemptsText = "1", only] = process.argv.slice(2);
if (!model) throw new Error("Usage: node src/run-model.ts <model> [set] [attempts] [ids]");

const NUM_CTX = Number(process.env.NUM_CTX ?? 32_768);
const NUM_PREDICT = 8192;
const tasks: Task[] = JSON.parse(readFileSync(join(TASKS_DIR, `${set}.json`), "utf8")).tasks.map(inToolGroup);
const chosen = only ? tasks.filter((task) => only.split(",").includes(task.id)) : tasks;

console.log(`Telemetry: ${startTelemetry(tasks[0]!.set)}`);
const { models } = await (await fetch("http://127.0.0.1:11434/api/tags")).json();
const installed = models.find((entry: any) => entry.name === model);
if (!installed) throw new Error(`${model} is not installed`);

const [firstAttempt, lastAttempt] = attemptsText.includes("-") ? attemptsText.split("-").map(Number) : [1, Number(attemptsText)];

const toolbox = await openToolbox();
let correct = 0;
let total = 0;
try {
  for (let attempt = firstAttempt!; attempt <= lastAttempt!; attempt++) {
    for (const task of chosen) {
      const settings = { model, numCtx: NUM_CTX, numPredict: NUM_PREDICT, seed: attempt };
      const run = await runTask({
        task,
        toolbox,
        attempt,
        seat: modelSeat(settings),
        settings: { ...settings, omittedTools: OMITTED_TOOLS, seedPerTurn: "seed * 1000 + turn", numGpu: 99, digest: installed.digest, quantization: installed.details?.quantization_level },
      });
      total++;
      if (run.verdict?.correct) correct++;
      const tools = run.steps.filter((step) => step.type === "tool");
      console.log(
        [
          `${task.id} a${attempt}`,
          run.verdict?.correct ? "OK  " : run.outcome === "answered" ? "FAIL" : run.outcome,
          `${run.steps.length - tools.length} decisions`,
          `${tools.length} tools (${tools.filter((step) => step.result?.isError).length} errors)`,
          `${Math.round(run.decidingMs / 1000)}s deciding, ${Math.round(run.toolMs / 1000)}s tools`,
          `${run.usage?.inputTokens ?? "-"}/${run.usage?.outputTokens ?? "-"} tokens`,
          run.failure ?? run.verdict?.detail,
        ].join(" | "),
      );
    }
  }
} finally {
  await toolbox.close();
  await flushTelemetry();
}
console.log(`${model}: ${correct} of ${total}`);
