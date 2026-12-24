import type { Context, Decision, Message, Seat, ToolCall } from "./types.ts";

const OLLAMA = "http://127.0.0.1:11434";

export interface ModelSettings {
  model: string;
  numCtx: number;
  /** Ceiling for one decision, thinking included. */
  numPredict: number;
  seed: number;
}

export function modelSeat(settings: ModelSettings): Seat {
  let calls = 0;
  let decisions = 0;
  return {
    occupant: "model",
    alias: settings.model,
    model: settings.model,
    provider: "ollama",
    async decide(context) {
      const response = await fetch(`${OLLAMA}/api/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model: settings.model,
          messages: [{ role: "system", content: context.system }, ...context.messages.map(toOllama)],
          tools: context.tools.map((tool) => ({
            type: "function",
            function: { name: tool.name, description: tool.description, parameters: tool.inputSchema },
          })),
          stream: true,
          keep_alive: "15m",
          options: {
            num_ctx: settings.numCtx,
            num_predict: settings.numPredict,
            // Repeatable, but different on every turn: one seed for the whole run
            // makes an almost unchanged context produce the same words again.
            seed: settings.seed * 1000 + ++decisions,
            // Every layer on the GPU. Left alone, Ollama reserves room for the image
            // encoder, which this agent never uses, and moves layers to the CPU.
            num_gpu: 99,
          },
        }),
      });
      if (!response.ok || !response.body) {
        throw new Error(`Ollama answered HTTP ${response.status}: ${(await response.text()).slice(0, 300)}`);
      }

      const decision: Decision = { text: "", toolCalls: [] };
      let reasoning = "";
      for await (const chunk of lines(response.body)) {
        if (chunk.error) throw new Error(`Ollama: ${chunk.error}`);
        decision.text += chunk.message?.content ?? "";
        reasoning += chunk.message?.thinking ?? "";
        for (const call of chunk.message?.tool_calls ?? []) {
          decision.toolCalls.push({
            id: call.id ?? `call_${++calls}`,
            name: call.function.name,
            arguments: call.function.arguments ?? {},
          } satisfies ToolCall);
        }
        if (chunk.done) {
          decision.finishReason = chunk.done_reason;
          decision.usage = { inputTokens: chunk.prompt_eval_count ?? 0, outputTokens: chunk.eval_count ?? 0 };
        }
      }
      if (reasoning) decision.reasoning = reasoning;
      if (!decision.usage) throw new Error("Ollama closed the stream before finishing");
      // Ollama drops old messages silently when the window fills up. That would
      // be our mistake, not the model's, so it must stop the run.
      if (decision.usage.inputTokens + decision.usage.outputTokens >= settings.numCtx) {
        throw new Error(`Context window of ${settings.numCtx} is full`);
      }
      return decision;
    },
  };
}

function toOllama(message: Message) {
  if (message.role === "user") return { role: "user", content: message.text };
  if (message.role === "tool") return { role: "tool", content: message.text, tool_name: message.name, tool_call_id: message.callId };
  return {
    role: "assistant",
    content: message.text,
    ...(message.reasoning ? { thinking: message.reasoning } : {}),
    ...(message.toolCalls.length
      ? { tool_calls: message.toolCalls.map((call) => ({ id: call.id, function: { name: call.name, arguments: call.arguments } })) }
      : {}),
  };
}

async function* lines(body: ReadableStream<Uint8Array>): AsyncGenerator<any> {
  const decoder = new TextDecoder();
  let buffer = "";
  for await (const part of body) {
    buffer += decoder.decode(part, { stream: true });
    let end: number;
    while ((end = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, end).trim();
      buffer = buffer.slice(end + 1);
      if (line) yield JSON.parse(line);
    }
  }
  if (buffer.trim()) yield JSON.parse(buffer);
}
