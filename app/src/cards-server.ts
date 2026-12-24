/**
 * node src/cards-server.ts <alias> [set]
 *
 * The human seat, one decision at a time (ADR-0011). Each card is a moment of a
 * model run; the choice goes through the same loop, tools and spans as the model's.
 *
 * The alias "test" is for trying it out: Sentry gets it under the environment
 * "test" and the result files stay in app/.local, away from the evidence.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createServer, type IncomingMessage } from "node:http";
import { join } from "node:path";
import type { CardOption, Context, Decision, Moment, RunRecord, Seat, TaskSet } from "./types.ts";
import { loadMoments, recorded, shuffle } from "./moments.ts";
import { OMITTED_TOOLS, openToolbox } from "./tools.ts";
import { runTask } from "./loop.ts";
import { flushTelemetry, startTelemetry } from "./telemetry.ts";
import { APP_DIR, RESULTS_DIR } from "./paths.ts";

const [alias, set = "pilot-2"] = process.argv.slice(2);
if (!alias || !/^(p\d{1,2}|test)$/.test(alias)) {
  throw new Error("Usage: node src/cards-server.ts <p1, p2... or test> [set]. Never a real name.");
}
if (OMITTED_TOOLS.length) throw new Error("Unset OMIT_TOOLS: a card shows the same tools the model had.");
const PORT = Number(process.env.PORT ?? 8792);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const testing = alias === "test";
const resultsDir = testing ? join(APP_DIR, ".local", "results") : RESULTS_DIR;

const moments = loadMoments(set);
const group = `${moments[0]!.set}-moments` satisfies TaskSet;
// If the computer restarts halfway, nobody decides the same card twice.
const decided = testing ? new Set<string>() : alreadyDecided(join(resultsDir, group, alias));
const total = moments.length;
const queue = shuffle(moments.filter((moment) => !decided.has(moment.id)));

const toolbox = recorded(await openToolbox(), set);
console.log(`Telemetry: ${startTelemetry(testing ? "test" : group)}`);

let current: { moment: Moment; options: CardOption[]; context: Context; resolve: (decision: Decision) => void } | null = null;
let running: Promise<void> | null = null;
let acceptedAt: string | null = null;
let failed = false;

/** Shows the next card. Resolves when the loop asks for the decision, so the clock starts with the card. */
function next(): Promise<void> {
  const moment = queue.shift()!;
  const options = shuffle(moment.card.options);
  const { promise: asked, resolve: ask, reject } = Promise.withResolvers<void>();
  const seat: Seat = {
    occupant: "human",
    alias: alias!,
    model: "human",
    provider: "human",
    view: "card",
    // No usage is returned: a person has no tokens (ADR-0005).
    decide: (context) =>
      new Promise((resolve) => {
        current = { moment, options, context, resolve };
        ask();
      }),
  };
  running = runTask({
    task: { id: moment.taskId, set: group, prompt: moment.messages[0]!.text },
    moment,
    seat,
    toolbox,
    attempt: 1,
    settings: { acceptedAt, position: decided.size + 1, optionOrder: options.map(({ id }) => id) },
    resultsDir,
  })
    .then((run) => {
      // On this screen only: telling the person would teach them for the next card.
      console.log(`${moment.id} ${alias}: ${run.steps[0]?.decision?.choice}, stumbled: ${run.stumbled}, ${run.outcome} | ${Math.round(run.decidingMs / 1000)}s`);
      if (run.outcome === "technical_failure") throw new Error(run.failure);
      decided.add(moment.id);
    })
    .catch((error) => {
      failed = true;
      console.error(error);
      reject(error);
    })
    .finally(() => (running = null));
  return asked;
}

function decide(choice: string, text: string): Decision {
  const option = current!.options.find(({ id }) => id === choice);
  if (option) return { text: "", toolCalls: option.calls.map((call, i) => ({ id: `call_${i + 1}`, ...call })), choice };
  if (choice !== "other" || !text) throw new Error("choose an option or write another");
  return { text, toolCalls: [], choice };
}

/** What the page may know. Never the calls, the need or the notes: they give the answer away. */
function state() {
  return {
    total,
    done: decided.size,
    failed,
    card: current && {
      errand: current.moment.card.errand,
      facts: current.moment.card.facts,
      ask: current.moment.card.ask,
      options: current.options.map(({ id, label }) => ({ id, label })),
      context: current.context,
    },
  };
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
      return response.end(readFileSync(join(APP_DIR, "public", "cards.html")));
    }
    if (request.method === "GET" && request.url === "/state") return send(200, state());
    if (request.method === "POST") {
      // Only our own page may decide, not another site open in the browser.
      if (request.headers.origin !== ORIGIN) return send(403, { error: "wrong origin" });
      const body = await readJson(request);
      if (request.url === "/next") {
        if (running || failed || !queue.length) return send(409, state());
        acceptedAt ??= new Date().toISOString();
        await next();
        return send(200, state());
      }
      if (request.url === "/decide") {
        if (!current) return send(409, state());
        const decision = decide(String(body.choice), String(body.text ?? "").trim().slice(0, 200));
        const { resolve } = current;
        current = null;
        resolve(decision);
        await running;
        void flushTelemetry();
        return send(200, state());
      }
    }
    send(404, { error: "not found" });
  } catch (error) {
    send(400, { error: error instanceof Error ? error.message : String(error) });
  }
});
server.listen(PORT, "127.0.0.1", () => console.log(`${queue.length} of ${total} cards for ${alias} at ${ORIGIN}`));

process.on("SIGINT", async () => {
  await flushTelemetry();
  await toolbox.close();
  process.exit(0);
});

function alreadyDecided(dir: string): Set<string> {
  if (!existsSync(dir)) return new Set();
  const runs = readdirSync(dir).map((file) => JSON.parse(readFileSync(join(dir, file), "utf8")) as RunRecord);
  return new Set(runs.filter((run) => run.outcome !== "technical_failure").map((run) => run.momentId!));
}

async function readJson(request: IncomingMessage): Promise<any> {
  let text = "";
  for await (const part of request) {
    text += part;
    if (text.length > 10_000) throw new Error("too long");
  }
  return JSON.parse(text);
}
