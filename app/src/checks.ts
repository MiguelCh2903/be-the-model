import type { Need, Task, ToolCall, ToolCheck, ToolResult } from "./types.ts";
import { blamesTheCall, parse, stumbled, temperatureFor } from "./moments.ts";
import { sameName } from "./verify.ts";

/** What code already knows about the data a task needs, taken from its computed answer. */
export interface Target {
  /** Any of these dates will do: an arrival close to midnight has two. */
  dates?: string[];
  per?: "day" | "hour";
  /** Only searches of this category look for the answer. */
  category?: string;
  isAnswer?: (found: any) => boolean;
}

/** The computed answer and the map disagree by this much about where a place is. */
const SAME_PLACE_M = 200;

export function targetOfTask({ template, expected }: Pick<Task, "template" | "expected">): Target {
  switch (expected.kind) {
    case "arrival_weather": {
      const arrival = Date.parse(`${expected.arrival}Z`);
      const margin = expected.toleranceMinutes * 60_000;
      const day = (time: number) => new Date(time).toISOString().slice(0, 10);
      return { dates: [...new Set([day(arrival - margin), day(arrival + margin)])], per: "hour" };
    }
    case "reachable_warmest":
      return { dates: [expected.date], per: "day" };
    case "nearest_poi":
      return {
        category: template === "hospital_pharmacy" ? "pharmacy" : "hospital",
        // The name is not enough: a chain has several branches and only one is the nearest.
        isAnswer: ({ name, distance }) =>
          expected.accepted.some(
            ({ names, metres }) => Math.abs(toMetres(distance) - metres) <= SAME_PLACE_M && names.some((known) => sameName(String(name), known)),
          ),
      };
    default:
      return {};
  }
}

export function targetOfNeed(need: Need): Target {
  switch (need.kind) {
    case "forecast":
      return { dates: [need.date], per: "day" };
    case "nearest":
      return { isAnswer: ({ osm }) => osm === need.osm };
    case "place":
      return {};
    case "task":
      return targetOfTask(need);
  }
}

/**
 * What code can say about one tool call. "missing_data" is the case no error
 * shows: the tool answered, and the answer lacks what the task needs. It is a
 * lead to look into, not a verdict, and when code cannot tell it says so.
 */
export function checkCall(target: Target, { name, arguments: given }: ToolCall, result: ToolResult): ToolCheck {
  if (result.isError) return blamesTheCall(result.text) ? "rejected_call" : "service_failure";
  const data = parse(result.text);
  if (!data) return "unchecked";
  const found: any[] = Array.isArray(data.results) ? data.results : [];
  switch (name) {
    case "geocode":
    case "geocoding":
      return found.length ? "ok" : "missing_data";
    case "find_nearby_pois":
      if (!target.isAnswer || (target.category && given.category !== target.category)) return found.length ? "unchecked" : "missing_data";
      return found.some(target.isAnswer) ? "ok" : "missing_data";
    case "weather_forecast":
      if (!target.dates) return "unchecked";
      return target.dates.some((date) => temperatureFor(data, date, target.per!)) ? "ok" : "missing_data";
    default:
      return "unchecked";
  }
}

export const isStumble = (check: ToolCheck | undefined) => check === "rejected_call" || check === "missing_data";

/**
 * Whether a single decision stumbled: any of its calls did. Asking for one city
 * at a time is not a stumble, and neither is a call that code cannot judge:
 * leaving those out would make 3 refusals in 20 routes look like 3 in 3.
 */
export function decisionStumbled(need: Need, used: { call: ToolCall; result: ToolResult }[]): boolean {
  if (need.kind !== "task") return stumbled(need, used);
  return used.some(({ call, result }) => isStumble(checkCall(targetOfNeed(need), call, result)));
}

/** osm-mcp writes "893 m" or "1.8 km". */
function toMetres(distance: unknown): number {
  const [, number, unit] = String(distance).match(/^([\d.]+)\s*(m|km)$/) ?? [];
  return number ? Number(number) * (unit === "km" ? 1000 : 1) : NaN;
}
