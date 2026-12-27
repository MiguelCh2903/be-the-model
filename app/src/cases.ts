/**
 * The cases of protocol 1.4: how each answer is checked, and a run that leaves
 * the verdict in the trace. The loop, the verifier and the marks of protocol 1.0
 * are frozen, so everything new lives here and the loop does not know about it.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import * as Sentry from "@sentry/node";
import type { RunRecord, Seat, Task, ToolCall, ToolResult, Verdict } from "./types.ts";
import type { Toolbox } from "./tools.ts";
import { MAX_DECISIONS, runTask } from "./loop.ts";
import { parse } from "./moments.ts";
import { getJson, haversine, type Point } from "./truth.ts";
import { answerLine, plain, sameName, toClock, toNumber } from "./verify.ts";

export const CASES_PROTOCOL = "1.4";

/** Weather comes with the points two geocoders give for the place: either is a fair one. */
export type CaseExpected =
  | { kind: "nearest"; accepted: { names: string[]; metres: number }[] }
  | { kind: "rain" | "sunrise" | "sky"; date: string; points: Point[] }
  | { kind: "walk"; fewest: number; most: number }
  | { kind: "namesake" | "wind"; points: Point[] };

export interface CaseTask extends Omit<Task, "expected"> {
  /** The number the expert saw. */
  case: number;
  places: string[];
  expected: CaseExpected;
}

export const TOLERANCE = {
  /** The map and the geocoder disagree by about this much on where a square is. */
  metres: 60,
  rainMm: 1,
  rainShare: 0.15,
  minutes: 5,
  degreesC: 2,
  /** Half way between two points of the compass is 45. */
  compass: 50,
  samePlaceKm: 50,
} as const;

const DAILY = { rain: "precipitation_sum", sunrise: "sunrise", sky: "weather_code" } as const;
const CURRENT = { namesake: "temperature_2m", wind: "wind_direction_10m" } as const;

/** What the forecast says now, asked without the tools. Places on the map do not move: those come with the task. */
export async function readValues(expected: CaseExpected): Promise<number[]> {
  if (expected.kind === "nearest" || expected.kind === "walk") return [];
  const daily = "date" in expected ? DAILY[expected.kind] : undefined;
  const current = "date" in expected ? undefined : CURRENT[expected.kind];
  const params = new URLSearchParams({
    latitude: expected.points.map(({ lat }) => lat).join(","),
    longitude: expected.points.map(({ lon }) => lon).join(","),
    timezone: "auto",
    ...("date" in expected ? { daily: daily!, start_date: expected.date, end_date: expected.date } : { current: current! }),
  });
  const places: any[] = [await getJson(`https://api.open-meteo.com/v1/forecast?${params}`, { cache: false })].flat();
  const values = places.map((place) => {
    const value = daily ? place.daily[daily][0] : place.current[current!];
    return expected.kind === "sunrise" ? toClock(String(value).slice(11)) : value;
  });
  if (values.length !== expected.points.length || values.some((value) => typeof value !== "number")) throw new Error(`No forecast for ${JSON.stringify(expected)}`);
  return values;
}

export function verifyCase(expected: CaseExpected, values: number[], finalText: string): Verdict {
  const line = answerLine(finalText);
  if (line === null) return { correct: false, detail: "no RESPUESTA line", answerLine: null };
  const verdict = (correct: boolean, right: string): Verdict => ({ correct, detail: `"${line}" vs ${right}`, answerLine: line });
  const near = (given: number | null, tolerance: (value: number) => number) => given !== null && values.some((value) => Math.abs(given - value) <= tolerance(value));

  switch (expected.kind) {
    case "nearest": {
      const [name = "", distance = ""] = line.split(";");
      const metres = toMetres(distance);
      const right = expected.accepted.some((poi) => poi.names.some((known) => sameName(name, known)) && metres !== null && Math.abs(metres - poi.metres) <= TOLERANCE.metres);
      return verdict(right, expected.accepted.map((poi) => `${poi.names[0]} ${poi.metres} m`).join(" or "));
    }
    case "walk": {
      const count = toNumber(line);
      return verdict(count !== null && count >= expected.fewest && count <= expected.most, `${expected.fewest}..${expected.most} within 10 minutes`);
    }
    case "rain":
      return verdict(near(toNumber(line), (mm) => Math.max(TOLERANCE.rainMm, mm * TOLERANCE.rainShare)), `${values.join(" or ")} mm`);
    case "sunrise":
      return verdict(near(toClock(line), () => TOLERANCE.minutes), values.map(clock).join(" or "));
    case "namesake":
      return verdict(near(toNumber(line), () => TOLERANCE.degreesC), `${values.join(" or ")} °C`);
    case "wind": {
      const given = toCompass(line);
      // The number says where the wind comes from, and the question is where it pushes.
      const pushes = values.map((from) => (from + 180) % 360);
      return verdict(given !== null && pushes.some((push) => turn(given, push) <= TOLERANCE.compass), `${pushes.join(" or ")} degrees`);
    }
    case "sky": {
      const said = SKIES.filter((sky) => plain(line).split(" ").includes(sky));
      const right = [...new Set(values.flatMap(skiesOf))];
      return verdict(said.length === 1 && right.includes(said[0]!), `${right.join(" or ")} (code ${values.join(" or ")})`);
    }
  }
}

export const SKIES = ["despejado", "nublado", "niebla", "lluvia", "nieve", "tormenta"] as const;
type Sky = (typeof SKIES)[number];

/** The WMO table that Open-Meteo documents. "Partly cloudy" is a fair "clear" and a fair "cloudy". */
export function skiesOf(code: number): Sky[] {
  if (code <= 1) return ["despejado"];
  if (code === 2) return ["despejado", "nublado"];
  if (code === 3) return ["nublado"];
  if (code === 45 || code === 48) return ["niebla"];
  if (code >= 95) return ["tormenta"];
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return ["nieve"];
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return ["lluvia"];
  throw new Error(`Unknown weather code ${code}`);
}

const COMPASS: Record<string, number> = { norte: 0, noreste: 45, nordeste: 45, este: 90, sureste: 135, sudeste: 135, sur: 180, suroeste: 225, sudoeste: 225, oeste: 270, noroeste: 315 };

/** "Del sur hacia el norte" is north: what comes after the last "hacia" counts. */
export function toCompass(text: string): number | null {
  const words = plain(text).split("hacia").at(-1)!.split(" ");
  const found = [...new Set(words.filter((word) => Object.hasOwn(COMPASS, word)))];
  return found.length === 1 ? COMPASS[found[0]!]! : null;
}

export const turn = (a: number, b: number) => Math.min(Math.abs(a - b) % 360, 360 - (Math.abs(a - b) % 360));

const clock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

function toMetres(text: string): number | null {
  const number = toNumber(text);
  return number !== null && /\d\s*(km|kil)/i.test(text) ? number * 1000 : number;
}

/**
 * Whether a call that gave no error brought what the case needs. Nothing shows
 * these in a trace: the tool answered, and the answer is not the one. Where code
 * cannot tell from the call alone, it says nothing.
 */
export function quietCheck(expected: CaseExpected, { name, arguments: given }: ToolCall, result: ToolResult): "as_needed" | "quiet_miss" | undefined {
  if (result.isError) return undefined;
  const says = (fine: boolean) => (fine ? "as_needed" : "quiet_miss");
  if (expected.kind === "nearest" && name === "find_nearby_pois") {
    const found: any[] = parse(result.text)?.results ?? [];
    return says(found.some((poi) => expected.accepted.some(({ names, metres }) => Math.abs((toMetres(String(poi.distance)) ?? Infinity) - metres) <= TOLERANCE.metres && names.some((known) => sameName(String(poi.name), known)))));
  }
  if (name !== "weather_forecast") return undefined;
  const daily = [given.daily ?? []].flat().map(String);
  const localDay = typeof given.timezone === "string" && !/^(gmt|utc)$/i.test(given.timezone);
  if (expected.kind === "rain" && daily.some((field) => /^(rain|showers|precipitation)_sum$/.test(field))) return says(daily.includes("precipitation_sum") && localDay);
  if (expected.kind === "sunrise" && daily.includes("sunrise")) return says(localDay);
  if (expected.kind === "namesake") return says(haversine({ lat: Number(given.latitude), lon: Number(given.longitude) }, expected.points[0]!) <= TOLERANCE.samePlaceKm * 1000);
  return undefined;
}

/** One run of the frozen loop, with the verdict of the case in its spans and in its file. */
export async function runCase(options: { task: CaseTask; seat: Seat; toolbox: Toolbox; attempt: number; settings: Record<string, unknown>; resultsDir: string }): Promise<RunRecord> {
  const { task, seat, toolbox, attempt, settings, resultsDir } = options;
  // Before the model starts, so that asking never counts as time it spent deciding.
  const values = await readValues(task.expected);
  const labels = { "protocol.version": CASES_PROTOCOL, "task.case": task.case, "task.template": task.template };
  let decisions = 0;
  let errors = 0;
  /** A wrong answer that no error announced. Running out of turns is not one: there is no answer to believe. */
  const isSilent = (verdict: Verdict, answered: boolean) => answered && !verdict.correct && errors === 0;

  const run = await runTask({
    // Its verifier does not know these answers and leaves the verdict to this file.
    task: task as unknown as Task,
    attempt,
    settings,
    resultsDir,
    seat: {
      ...seat,
      async decide(context) {
        const span = Sentry.getActiveSpan();
        const agent = span && Sentry.getRootSpan(span);
        span?.setAttributes(labels);
        agent?.setAttributes(labels);
        const decision = await seat.decide(context);
        const answered = decision.toolCalls.length === 0;
        if (answered || ++decisions === MAX_DECISIONS) {
          const verdict = verifyCase(task.expected, values, answered ? decision.text : "");
          agent?.setAttributes({ "task.correct": verdict.correct, "task.silent_failure": isSilent(verdict, answered), "task.verdict": verdict.detail });
        }
        return decision;
      },
    },
    toolbox: {
      ...toolbox,
      async call(call) {
        const span = Sentry.getActiveSpan();
        span?.setAttributes(labels);
        const result = await toolbox.call(call);
        if (result.isError) errors++;
        const quiet = quietCheck(task.expected, call, result);
        if (quiet) span?.setAttribute("tool.quiet_check", quiet);
        return result;
      },
    },
  });

  const verdict = run.outcome === "technical_failure" ? null : verifyCase(task.expected, values, run.finalText);
  const record: RunRecord = {
    ...run,
    protocolVersion: CASES_PROTOCOL,
    verdict,
    case: task.case,
    truth: values,
    silentFailure: verdict !== null && isSilent(verdict, run.outcome === "answered"),
    steps: run.steps.map((step) => {
      const quiet = step.call && step.result ? quietCheck(task.expected, step.call, step.result) : undefined;
      return quiet ? { ...step, quietCheck: quiet } : step;
    }),
  };
  writeFileSync(join(resultsDir, task.set, seat.alias.replace(/[^\w.-]+/g, "-"), `${run.runId}.json`), `${JSON.stringify(record, null, 2)}\n`);
  return record;
}

