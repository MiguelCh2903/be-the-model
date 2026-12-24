/**
 * node src/run-moments.ts <model> [set] [times] [views: context,card] [moment ids]
 *
 * The model decides again at every frozen moment, with all it had back then and
 * with the short card people see. Attempts already saved are not repeated, so
 * an interrupted run can simply be started again.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { RunRecord, TaskSet } from "./types.ts";
import { asCard, cardSeat, chooser, loadMoments, recorded, shuffle } from "./moments.ts";
import { modelSeat } from "./seat-model.ts";
import { OMITTED_TOOLS, openToolbox } from "./tools.ts";
import { runTask } from "./loop.ts";
import { flushTelemetry, startTelemetry } from "./telemetry.ts";
import { RESULTS_DIR } from "./paths.ts";

const [model, set = "pilot-2", timesText = "20", viewsText = "context,card", only] = process.argv.slice(2);
if (!model) throw new Error("Usage: node src/run-moments.ts <model> [set] [times] [views] [moment ids]");
if (OMITTED_TOOLS.length) throw new Error("Unset OMIT_TOOLS: the moments were frozen with every tool.");

const views = viewsText.split(",") as ("context" | "card")[];
const moments = loadMoments(set).filter(({ id }) => !only || only.split(",").includes(id));
// "7 days of forecast" asked for on another day brings other dates than the frozen context expects.
const today = new Date().toISOString().slice(0, 10);
const stale = moments.filter(({ system }) => !system.includes(`Fecha y hora actuales: ${today}`));
if (views.includes("context") && stale.length) {
  throw new Error(`Frozen on another UTC day than ${today}: ${stale.map(({ id }) => id).join(", ")}. New tool calls would not match.`);
}

const { models } = await (await fetch("http://127.0.0.1:11434/api/tags")).json();
const installed = models.find((entry: any) => entry.name === model);
if (!installed) throw new Error(`${model} is not installed`);

const group = `${moments[0]!.set}-moments` satisfies TaskSet;
const dir = join(RESULTS_DIR, group, model.replace(/[^\w.-]+/g, "-"));
const saved = existsSync(dir) ? readdirSync(dir).map((file) => JSON.parse(readFileSync(join(dir, file), "utf8")) as RunRecord) : [];
const done = new Set(saved.filter((run) => run.outcome !== "technical_failure").map((run) => `${run.momentId} ${run.view} ${run.attempt}`));

console.log(`Telemetry: ${startTelemetry(group)}`);
const toolbox = recorded(await openToolbox(), set);
try {
  // One moment at a time: Ollama keeps its long context loaded between attempts.
  for (const moment of moments) {
    for (const view of views) {
      for (let attempt = 1; attempt <= Number(timesText); attempt++) {
        if (done.has(`${moment.id} ${view} ${attempt}`)) continue;
        const settings = { model, numCtx: Number(process.env.NUM_CTX ?? 32_768), numPredict: 8192, seed: attempt };
        const options = shuffle(moment.card.options);
        const shown = view === "card" ? asCard(moment, options) : moment;
        const run = await runTask({
          task: { id: moment.taskId, set: group, prompt: shown.messages[0]!.text },
          moment: shown,
          seat: view === "card" ? cardSeat(modelSeat(settings), options) : { ...modelSeat(settings), view },
          toolbox: view === "card" ? { ...toolbox, definitions: [chooser(options)] } : toolbox,
          attempt,
          settings: { ...settings, digest: installed.digest, quantization: installed.details?.quantization_level, ...(view === "card" ? { optionOrder: options.map(({ id }) => id) } : {}) },
        });
        const verdict = run.stumbled === null ? "no verdict" : run.stumbled ? "STUMBLED" : "ok";
        console.log([`${moment.id} ${view} a${attempt}`, verdict, run.steps[0]?.decision?.choice ?? "", `${Math.round(run.decidingMs / 1000)}s`, run.failure ?? ""].join(" | "));
      }
      await flushTelemetry();
    }
  }
} finally {
  await toolbox.close();
  await flushTelemetry();
}
