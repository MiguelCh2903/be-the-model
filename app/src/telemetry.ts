import { appendFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import * as Sentry from "@sentry/node";
import type { Context, Decision, Message } from "./types.ts";
import { APP_DIR, ROOT_DIR } from "./paths.ts";

export const AGENT_NAME = "Travel Assistant";

/**
 * With SENTRY_DSN in .env, spans go to Sentry. Without it nothing leaves this
 * computer: the same envelopes are written to app/.local/envelopes.ndjson.
 */
export function startTelemetry(environment: string): "sentry" | "local file" {
  const envFile = join(ROOT_DIR, ".env");
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const dsn = process.env.SENTRY_DSN;

  const options: Sentry.NodeOptions = {
    dsn: dsn || "https://local@localhost/1",
    environment,
    tracesSampleRate: 1,
    // The default would send this computer's name.
    serverName: "local",
    // Automatic HTTP spans would appear under the model (it calls Ollama) and
    // never under a person, and the two traces must keep the same shape.
    defaultIntegrations: false,
  };
  if (dsn) {
    // The SDK drops what it cannot deliver without a word, and a session cannot be repeated.
    options.transport = (transportOptions) => {
      const transport = Sentry.makeNodeTransport(transportOptions);
      return {
        ...transport,
        async send(envelope) {
          const answer = await Promise.resolve(transport.send(envelope)).catch(() => ({ statusCode: undefined }));
          if (answer.statusCode !== 200) {
            console.warn(`Sentry did NOT take a trace (${answer.statusCode ?? "no answer"}). The result file is still saved.`);
          }
          return answer;
        },
      };
    };
  } else {
    const dir = join(APP_DIR, ".local");
    mkdirSync(dir, { recursive: true });
    const file = join(dir, "envelopes.ndjson");
    options.transport = (transportOptions) =>
      Sentry.createTransport(transportOptions, async (request) => {
        const body = typeof request.body === "string" ? request.body : new TextDecoder().decode(request.body);
        appendFileSync(file, body.endsWith("\n") ? body : `${body}\n`);
        return { statusCode: 200 };
      });
  }
  Sentry.init(options);
  return dsn ? "sentry" : "local file";
}

export const flushTelemetry = () => Sentry.flush(10_000);

/** Sentry's {role, parts} message format; complex values must be JSON strings. */
export function toParts(messages: Message[]): string {
  return JSON.stringify(
    messages.map((message) => {
      if (message.role === "user") return { role: "user", parts: [{ type: "text", content: message.text }] };
      if (message.role === "tool") {
        return {
          role: "tool",
          parts: [{ type: "tool_call_response", id: message.callId, name: message.name, content: message.text }],
        };
      }
      return { role: "assistant", parts: decisionParts(message) };
    }),
  );
}

export function decisionParts(decision: Pick<Decision, "text" | "reasoning" | "toolCalls">) {
  return [
    ...(decision.reasoning ? [{ type: "reasoning", content: decision.reasoning }] : []),
    ...(decision.text ? [{ type: "text", content: decision.text }] : []),
    ...decision.toolCalls.map((call) => ({
      type: "tool_call",
      id: call.id,
      name: call.name,
      arguments: call.arguments,
    })),
  ];
}

export function toolDefinitions(context: Context): string {
  return JSON.stringify(context.tools.map(({ name, description }) => ({ name, description })));
}
