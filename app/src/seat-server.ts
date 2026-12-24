/**
 * node src/seat-server.ts <alias> [set]
 *
 * The human seat: a local page that shows the same context the model receives
 * and turns what the person does into a decision. The loop does the rest.
 */
import { readFileSync } from "node:fs";
import { createServer, type IncomingMessage } from "node:http";
import { join } from "node:path";
import type { Context, Decision, Seat, Task } from "./types.ts";
import { inToolGroup, OMITTED_TOOLS, openToolbox } from "./tools.ts";
import { MAX_DECISIONS, runTask } from "./loop.ts";
import { flushTelemetry, startTelemetry } from "./telemetry.ts";
import { APP_DIR, TASKS_DIR } from "./paths.ts";

const [alias, set = "pilot"] = process.argv.slice(2);
if (!alias || !/^[a-z][a-z0-9-]{0,15}$/.test(alias)) {
  throw new Error("Usage: node src/seat-server.ts <alias like p1> [set]. Never a real name.");
}
const PORT = Number(process.env.PORT ?? 8790);
const ORIGIN = `http://127.0.0.1:${PORT}`;

const tasks: Task[] = JSON.parse(readFileSync(join(TASKS_DIR, `${set}.json`), "utf8")).tasks.map(inToolGroup);
const toolbox = await openToolbox();
console.log(`Telemetry: ${startTelemetry(tasks[0]!.set)}`);

let waiting: { context: Context; turn: number; resolve: (decision: Decision) => void } | null = null;
let running: Task | null = null;
let lastOutcome: string | null = null;
let turn = 0;
let calls = 0;
const done = new Set<string>();

const seat: Seat = {
  occupant: "human",
  alias,
  model: "human",
  provider: "human",
  // No usage is returned: a person has no tokens (ADR-0005).
  decide: (context) => new Promise((resolve) => (waiting = { context, turn: ++turn, resolve })),
};

async function start(task: Task) {
  running = task;
  turn = 0;
  try {
    const run = await runTask({ task, seat, toolbox, attempt: 1, settings: { interface: "web page", omittedTools: OMITTED_TOOLS } });
    done.add(task.id);
    // The person is not told whether the answer was right: it would teach.
    lastOutcome = run.outcome;
    console.log(`${task.id} ${alias}: ${run.outcome}, ${run.verdict?.correct ? "OK" : "FAIL"} | ${run.failure ?? run.verdict?.detail}`);
    await flushTelemetry();
  } finally {
    running = null;
  }
}

const server = createServer(async (request, response) => {
  const send = (status: number, body: unknown) => {
    response.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
    response.end(JSON.stringify(body));
  };
  try {
    if (request.method === "GET" && request.url === "/") {
      response.writeHead(200, {
        "content-type": "text/html; charset=utf-8",
        "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'",
      });
      return response.end(readFileSync(join(APP_DIR, "public", "seat.html")));
    }
    if (request.method === "GET" && request.url === "/state") {
      return send(200, {
        tasks: tasks.map((task) => ({ id: task.id, done: done.has(task.id) })),
        running: running?.id ?? null,
        lastOutcome,
        maxDecisions: MAX_DECISIONS,
        waiting: waiting && { turn: waiting.turn, context: waiting.context },
      });
    }
    if (request.method === "POST") {
      // Only our own page may decide, not another site open in the browser.
      if (request.headers.origin !== ORIGIN) return send(403, { error: "wrong origin" });
      const body = await readJson(request);
      if (request.url === "/start") {
        const task = tasks.find((candidate) => candidate.id === body.task);
        if (!task || running) return send(409, { error: "cannot start that task now" });
        void start(task);
        return send(202, {});
      }
      if (request.url === "/decide") {
        if (!waiting || body.turn !== waiting.turn) return send(409, { error: "no decision is expected" });
        const { resolve } = waiting;
        waiting = null;
        resolve(
          typeof body.answer === "string"
            ? { text: body.answer, toolCalls: [] }
            : { text: "", toolCalls: [{ id: `call_${++calls}`, name: String(body.tool), arguments: body.arguments ?? {} }] },
        );
        return send(202, {});
      }
    }
    send(404, { error: "not found" });
  } catch (error) {
    send(400, { error: error instanceof Error ? error.message : String(error) });
  }
});
server.listen(PORT, "127.0.0.1", () => console.log(`Seat for ${alias} at ${ORIGIN}`));

process.on("SIGINT", async () => {
  await flushTelemetry();
  await toolbox.close();
  process.exit(0);
});

async function readJson(request: IncomingMessage): Promise<any> {
  let text = "";
  for await (const part of request) {
    text += part;
    if (text.length > 100_000) throw new Error("too long");
  }
  return JSON.parse(text);
}
