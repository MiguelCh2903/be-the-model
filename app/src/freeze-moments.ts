/**
 * node src/freeze-moments.ts [set]
 *
 * Copies from each pilot run the exact context the model had before deciding,
 * joins it to its card, and records what every option of the card returns.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Card, Message, Moment, Need, RunRecord, Task } from "./types.ts";
import { decisionStumbled } from "./checks.ts";
import { loadMoments, recorded } from "./moments.ts";
import { openToolbox } from "./tools.ts";
import { MOMENTS_DIR, ROOT_DIR, TASKS_DIR } from "./paths.ts";

const set = process.argv[2] ?? "pilot-2";
const source: { set: Moment["set"]; note: string; cards: (Card & { id: string; run: string; decision: number; need?: Need })[] } = JSON.parse(
  readFileSync(join(MOMENTS_DIR, `${set}-cards.json`), "utf8"),
);

const tasks: Task[] = JSON.parse(readFileSync(join(TASKS_DIR, `${source.set}.json`), "utf8")).tasks;

const moments = source.cards.map(({ id, run: file, decision, need: written, ...card }): Moment => {
  const run: RunRecord = JSON.parse(readFileSync(join(ROOT_DIR, "experiment", "results", file), "utf8"));
  const { template, expected } = tasks.find((task) => task.id === run.taskId)!;
  const need = written ?? { kind: "task", template, expected };
  return { id, set: source.set, taskId: run.taskId, source: { run: file, decision }, system: run.system, messages: before(run, decision), need, card };
});
writeFileSync(join(MOMENTS_DIR, `${set}.json`), `${JSON.stringify({ set: source.set, note: source.note, moments }, null, 2)}\n`);

const toolbox = await openToolbox();
const tools = recorded(toolbox, set);
try {
  for (const { id, need, card } of loadMoments(set)) {
    for (const option of card.options) {
      const used = [];
      for (const call of option.calls) {
        used.push({ call: { id: "", ...call }, result: await tools.call({ id: "", ...call }) });
      }
      console.log(`${id} ${option.id}: ${decisionStumbled(need, used) ? "stumbles" : "works"}`);
    }
  }
} finally {
  await toolbox.close();
}

/** The conversation up to, and not including, the nth decision (from 1). */
function before(run: RunRecord, nth: number): Message[] {
  const messages: Message[] = [{ role: "user", text: run.prompt }];
  let decisions = 0;
  for (const step of run.steps) {
    if (step.decision) {
      if (++decisions === nth) return messages;
      const { text, reasoning, toolCalls } = step.decision;
      messages.push({ role: "assistant", text, toolCalls, ...(reasoning ? { reasoning } : {}) });
    } else {
      messages.push({ role: "tool", callId: step.call!.id, name: step.call!.name, ...step.result! });
    }
  }
  throw new Error(`${run.runId} has only ${decisions} decisions`);
}
