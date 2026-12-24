import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as Sentry from "@sentry/node";
import type { Context, Message, RunRecord, Seat, StepRecord, Task } from "./types.ts";
import type { Toolbox } from "./tools.ts";
import { AGENT_NAME, decisionParts, toolDefinitions, toParts } from "./telemetry.ts";
import { verify } from "./verify.ts";
import { RESULTS_DIR } from "./paths.ts";

export const PROTOCOL_VERSION = "0.3";
export const MAX_DECISIONS = 15;

export function systemPrompt(now: Date): string {
  return [
    "Eres un asistente de viaje. Resuelves encargos con las herramientas disponibles.",
    "Responde con datos obtenidos de las herramientas, no de memoria.",
    `Dispones de un máximo de ${MAX_DECISIONS} turnos; en cada turno usas herramientas o das la respuesta final.`,
    "Termina la respuesta final con la línea RESPUESTA que pide el encargo, en el formato indicado.",
    `Fecha y hora actuales: ${now.toISOString().slice(0, 16).replace("T", " ")} UTC.`,
  ].join("\n");
}

/** One task, one occupant. This file never asks who is deciding. */
export async function runTask(options: {
  task: Task;
  seat: Seat;
  toolbox: Toolbox;
  attempt: number;
  settings: Record<string, unknown>;
}): Promise<RunRecord> {
  const { task, seat, toolbox, attempt, settings } = options;
  const startedAt = new Date();
  const runId = `${task.id}-${seat.alias.replace(/[^\w.-]+/g, "-")}-a${attempt}-${randomUUID().slice(0, 8)}`;
  const messages: Message[] = [{ role: "user", text: task.prompt }];
  const context: Context = { system: systemPrompt(startedAt), tools: toolbox.definitions, messages };
  const steps: StepRecord[] = [];
  const usage = { inputTokens: 0, outputTokens: 0 };
  let sawUsage = false;
  let outcome: RunRecord["outcome"] = "out_of_steps";
  let failure: string | undefined;
  let finalText = "";

  const seatAttributes = {
    // Written on every span: Sentry.setConversationId() needs an integration that
    // telemetry.ts turns off, and without the id nothing reaches Conversations.
    "gen_ai.conversation.id": runId,
    "gen_ai.agent.name": AGENT_NAME,
    "gen_ai.provider.name": seat.provider,
    "seat.occupant": seat.occupant,
    "seat.alias": seat.alias,
    "task.id": task.id,
    "task.set": task.set,
    "protocol.version": PROTOCOL_VERSION,
  };

  const verdict = await Sentry.withIsolationScope(() =>
    Sentry.startSpan(
      {
        op: "gen_ai.invoke_agent",
        name: `invoke_agent ${AGENT_NAME}`,
        attributes: {
          ...seatAttributes,
          "gen_ai.operation.name": "invoke_agent",
          "gen_ai.request.model": seat.model,
          "gen_ai.system_instructions": context.system,
          "gen_ai.input.messages": toParts(messages),
        },
      },
      async (agentSpan) => {
        try {
          for (let turn = 0; turn < MAX_DECISIONS; turn++) {
            const decision = await timed(steps, "decision", (step) =>
              Sentry.startSpan(
                {
                  op: "gen_ai.chat",
                  name: `chat ${seat.model}`,
                  attributes: {
                    ...seatAttributes,
                    "gen_ai.operation.name": "chat",
                    "gen_ai.request.model": seat.model,
                    "gen_ai.system_instructions": context.system,
                    "gen_ai.tool.definitions": toolDefinitions(context),
                    "gen_ai.input.messages": toParts(messages),
                  },
                },
                async (span) => {
                  const made = await seat.decide(context);
                  step.decision = made;
                  span.setAttributes({
                    "gen_ai.response.model": seat.model,
                    "gen_ai.output.messages": JSON.stringify([{ role: "assistant", parts: decisionParts(made) }]),
                  });
                  if (made.finishReason) {
                    span.setAttribute("gen_ai.response.finish_reasons", JSON.stringify([made.finishReason]));
                  }
                  if (made.usage) {
                    sawUsage = true;
                    usage.inputTokens += made.usage.inputTokens;
                    usage.outputTokens += made.usage.outputTokens;
                    span.setAttributes({
                      "gen_ai.usage.input_tokens": made.usage.inputTokens,
                      "gen_ai.usage.output_tokens": made.usage.outputTokens,
                    });
                  }
                  return made;
                },
              ),
            );

            messages.push({
              role: "assistant",
              text: decision.text,
              toolCalls: decision.toolCalls,
              ...(decision.reasoning ? { reasoning: decision.reasoning } : {}),
            });

            if (decision.toolCalls.length === 0) {
              finalText = decision.text;
              outcome = "answered";
              break;
            }

            for (const call of decision.toolCalls) {
              const result = await timed(steps, "tool", (step) => {
                step.call = call;
                return Sentry.startSpan(
                  {
                    op: "gen_ai.execute_tool",
                    name: `execute_tool ${call.name}`,
                    attributes: {
                      ...seatAttributes,
                      "gen_ai.operation.name": "execute_tool",
                      "gen_ai.tool.name": call.name,
                      "gen_ai.tool.type": "function",
                      "gen_ai.tool.call.id": call.id,
                      "gen_ai.tool.call.arguments": JSON.stringify(call.arguments),
                    },
                  },
                  async (span) => {
                    const output = await toolbox.call(call);
                    step.result = output;
                    span.setAttribute("gen_ai.tool.call.result", output.text);
                    if (output.isError) {
                      span.setAttribute("error.type", "tool_error");
                      span.setStatus({ code: 2, message: "internal_error" });
                    }
                    return output;
                  },
                );
              });
              messages.push({ role: "tool", callId: call.id, name: call.name, ...result });
            }
          }
        } catch (error) {
          outcome = "technical_failure";
          failure = error instanceof Error ? error.message : String(error);
          agentSpan.setStatus({ code: 2, message: "internal_error" });
          agentSpan.setAttribute("error.type", "technical_failure");
        }

        const checked = outcome === "technical_failure" ? null : await verify(task, finalText);
        agentSpan.setAttribute(
          "gen_ai.output.messages",
          JSON.stringify([{ role: "assistant", parts: [{ type: "text", content: finalText }] }]),
        );
        agentSpan.setAttribute("task.outcome", outcome);
        if (checked) agentSpan.setAttribute("task.correct", checked.correct);
        return checked;
      },
    ),
  );

  const sum = (type: StepRecord["type"]) => steps.filter((s) => s.type === type).reduce((total, s) => total + s.ms, 0);
  const record: RunRecord = {
    runId,
    protocolVersion: PROTOCOL_VERSION,
    taskId: task.id,
    taskSet: task.set,
    occupant: seat.occupant,
    alias: seat.alias,
    model: seat.model,
    attempt,
    settings,
    startedAt: startedAt.toISOString(),
    endedAt: new Date().toISOString(),
    outcome,
    ...(failure ? { failure } : {}),
    finalText,
    verdict,
    decidingMs: sum("decision"),
    toolMs: sum("tool"),
    usage: sawUsage ? usage : null,
    system: context.system,
    prompt: task.prompt,
    steps,
  };
  const dir = join(RESULTS_DIR, task.set, seat.alias.replace(/[^\w.-]+/g, "-"));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${runId}.json`), `${JSON.stringify(record, null, 2)}\n`);
  return record;
}

async function timed<T>(steps: StepRecord[], type: StepRecord["type"], work: (step: StepRecord) => Promise<T>): Promise<T> {
  const step: StepRecord = { type, startedAt: new Date().toISOString(), ms: 0 };
  steps.push(step);
  const start = performance.now();
  try {
    return await work(step);
  } finally {
    step.ms = Math.round(performance.now() - start);
  }
}
