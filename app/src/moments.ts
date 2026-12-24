import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { CardOption, Moment, Need, Seat, ToolCall, ToolDefinition, ToolResult } from "./types.ts";
import type { Toolbox } from "./tools.ts";
import { haversine } from "./truth.ts";
import { MOMENTS_DIR } from "./paths.ts";

export function loadMoments(set: string): Moment[] {
  return JSON.parse(readFileSync(join(MOMENTS_DIR, `${set}.json`), "utf8")).moments;
}

/**
 * Every decision at a moment gets the same answer to the same call. The first
 * one is asked for real and kept: "7 days of forecast" means other dates
 * tomorrow, and a map service that is down would look like somebody's mistake.
 */
export function recorded(toolbox: Toolbox, set: string): Toolbox {
  const file = join(MOMENTS_DIR, `${set}-answers.json`);
  const answers: Record<string, ToolResult> = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  return {
    ...toolbox,
    async call(call) {
      const key = callKey(call);
      const known = answers[key];
      if (known) return known;
      const answer = { ...(await toolbox.call(call)), recordedAt: new Date().toISOString() };
      if (answer.isError && !blamesTheCall(answer.text)) throw new Error(`${call.name} did not answer: ${answer.text.slice(0, 200)}`);
      answers[key] = answer;
      writeFileSync(file, `${JSON.stringify(answers, null, 2)}\n`);
      return answer;
    },
  };
}

/**
 * Errors about what was asked are part of the decision. Anything else, such as
 * an overloaded server, is nobody's mistake: it stops the run and is not kept.
 */
export function blamesTheCall(text: string): boolean {
  return /Input validation error|Invalid request parameters|Invalid parameter value|there is no tool named|no location found|provide either|Response too large/.test(text);
}

/** The order in which arguments were written does not make another call. */
export function callKey({ name, arguments: given }: Pick<ToolCall, "name" | "arguments">): string {
  return `${name} ${JSON.stringify(Object.fromEntries(Object.entries(given).sort(([a], [b]) => (a < b ? -1 : 1))))}`;
}

export function shuffle<T>(items: T[]): T[] {
  const left = [...items];
  return items.map(() => left.splice(Math.floor(Math.random() * left.length), 1)[0]!);
}

const letter = (index: number) => String.fromCharCode(65 + index);

/** The card as text: what the page shows, word for word, for an occupant that reads text. */
export function asCard(moment: Moment, options: CardOption[]): Moment {
  const { errand, facts, ask } = moment.card;
  const text = [
    errand,
    ...facts.map(({ title, lines }) => [`${title}:`, ...lines.map((line) => `- ${line}`)].join("\n")),
    [ask, ...[...options.map(({ label }) => label), "Haría otra cosa"].map((label, i) => `${letter(i)}) ${label}`)].join("\n"),
    "Responde con la herramienta elegir.",
  ].join("\n\n");
  return { ...moment, system: "Vas a tomar una decisión corta de un asistente de viaje. Elige lo que harías de verdad.", messages: [{ role: "user", text }] };
}

/**
 * The model answers the card as it answers everything else, with a tool call.
 * Asked for a written letter it reasoned for minutes, and the card would have
 * changed how it answers and not only what it is told.
 */
export function chooser(options: CardOption[]): ToolDefinition {
  return {
    name: "elegir",
    description: "Elige una de las opciones.",
    inputSchema: {
      type: "object",
      properties: {
        opcion: { type: "string", enum: [...options, null].map((_, i) => letter(i)) },
        otra: { type: "string", description: "Solo si harías otra cosa: qué harías." },
      },
      required: ["opcion"],
    },
  };
}

/** Turns the option a model picks into the same calls a person's button makes. */
export function cardSeat(seat: Seat, options: CardOption[]): Seat {
  return {
    ...seat,
    view: "card",
    async decide(context) {
      const decision = await seat.decide(context);
      const { opcion = "", otra = "" } = decision.toolCalls[0]?.arguments ?? {};
      const index = [...options, null].findIndex((_, i) => letter(i) === opcion);
      const option = options[index];
      return {
        ...decision,
        text: [decision.text, `elegir ${opcion}`, otra].filter(Boolean).join("\n"),
        choice: option?.id ?? (index === options.length ? "other" : "unreadable"),
        toolCalls: (option?.calls ?? []).map((call, i) => ({ id: `call_${i + 1}`, ...call })),
      };
    },
  };
}

/** Whether a decision left the agent without what it needed, tool error or not. */
export function stumbled(need: Exclude<Need, { kind: "task" }>, used: { call: ToolCall; result: ToolResult }[]): boolean {
  const answers = used.filter(({ result }) => !result.isError).map(({ call, result }) => ({ call, data: parse(result.text) }));
  const listed = answers.flatMap(({ data }) => (Array.isArray(data?.results) ? data.results : []));
  switch (need.kind) {
    case "place":
      // osm-mcp says lat and lon; open-meteo-mcp, latitude and longitude.
      return !listed.some((found) => haversine(need, { lat: found.lat ?? found.latitude, lon: found.lon ?? found.longitude }) < 5000);
    case "nearest":
      return !listed.some((found) => found.osm === need.osm);
    case "forecast":
      return !need.places.every((place) =>
        answers.some(({ call, data }) => {
          const asked = { lat: Number(call.arguments.latitude), lon: Number(call.arguments.longitude) };
          return haversine(place, asked) < 20_000 && temperatureFor(data, need.date, "day");
        }),
      );
  }
}

/** Whether a forecast has the temperature of a date. Its hours also give the day's maximum; the maximum does not give an hour. */
export function temperatureFor(data: any, date: string, per: "day" | "hour"): boolean {
  const known = (block: any, variable: string) =>
    (block?.time ?? []).some((time: unknown, i: number) => String(time).startsWith(date) && typeof block[variable]?.[i] === "number");
  return known(data?.hourly, "temperature_2m") || (per === "day" && known(data?.daily, "temperature_2m_max"));
}

/** osm-mcp writes a warning before the JSON. */
export function parse(text: string): any {
  try {
    return JSON.parse(text.slice(text.indexOf("{")));
  } catch {
    return null;
  }
}
