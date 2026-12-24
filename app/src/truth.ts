import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { APP_DIR } from "./paths.ts";

/**
 * Correct answers, asked directly to the public services and never through the
 * tools under study. One request per second at most, and every answer is kept
 * on disk so that repeating the generator costs the services nothing.
 */
const CACHE = join(APP_DIR, ".local", "truth-cache");
const HEADERS = { "user-agent": "travel-task-checker/0.1", accept: "application/json" };
let nextSlot = 0;

export async function getJson(url: string, options: { body?: string; cache?: boolean; attempts?: number } = {}): Promise<any> {
  const file = join(CACHE, `${createHash("sha256").update(`${url} ${options.body ?? ""}`).digest("hex")}.json`);
  const useCache = options.cache ?? true;
  if (useCache && existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));

  for (let attempt = 1; ; attempt++) {
    const wait = nextSlot - Date.now();
    nextSlot = Math.max(Date.now(), nextSlot) + 1100;
    if (wait > 0) await sleep(wait);
    const response = await fetch(url, {
      headers: { ...HEADERS, ...(options.body ? { "content-type": "application/x-www-form-urlencoded" } : {}) },
      ...(options.body ? { method: "POST", body: options.body } : {}),
      signal: AbortSignal.timeout(25_000),
    }).catch((error: Error) => error);
    if (!(response instanceof Error) && response.ok) {
      const data = await response.json();
      if (useCache) {
        mkdirSync(CACHE, { recursive: true });
        writeFileSync(file, JSON.stringify(data));
      }
      return data;
    }
    const reason = response instanceof Error ? response.message : `HTTP ${response.status}`;
    if (attempt >= (options.attempts ?? 4)) throw new Error(`${new URL(url).host}: ${reason}`);
    await sleep(attempt * 5000);
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export interface Point {
  lat: number;
  lon: number;
}

export async function geocode(query: string): Promise<(Point & { category: string; type: string }) | null> {
  const params = new URLSearchParams({ q: query, format: "jsonv2", limit: "1", "accept-language": "en" });
  const [hit] = await getJson(`https://nominatim.openstreetmap.org/search?${params}`);
  return hit ? { lat: Number(hit.lat), lon: Number(hit.lon), category: hit.category, type: hit.type } : null;
}

/** Road legs through the points in order; null when there is no road. */
export async function drive(points: Point[], profile: "car" | "foot" = "car"): Promise<{ metres: number; seconds: number } | null> {
  const path = points.map((p) => `${p.lon},${p.lat}`).join(";");
  try {
    const data = await getJson(
      `https://routing.openstreetmap.de/routed-${profile}/route/v1/driving/${path}?overview=false&alternatives=false&steps=false`,
    );
    const route = data.routes?.[0];
    return route ? { metres: route.distance, seconds: route.duration } : null;
  } catch (error) {
    if (String(error).includes("HTTP 400")) return null;
    throw error;
  }
}

const place = (point: Point) => ({ latitude: String(point.lat), longitude: String(point.lon) });

export async function currentTemperature(point: Point): Promise<number> {
  const params = new URLSearchParams({ ...place(point), current: "temperature_2m" });
  const data = await getJson(`https://api.open-meteo.com/v1/forecast?${params}`, { cache: false });
  return data.current.temperature_2m;
}

/** Forecast for the hours around a local time: the one before and the one after. */
export async function temperaturesAround(point: Point, localTime: string): Promise<[number, number]> {
  const day = localTime.slice(0, 10);
  const params = new URLSearchParams({
    ...place(point),
    hourly: "temperature_2m",
    timezone: "auto",
    start_date: day,
    end_date: addDays(day, 1),
  });
  const data = await getJson(`https://api.open-meteo.com/v1/forecast?${params}`, { cache: false });
  const index = (data.hourly.time as string[]).indexOf(`${localTime.slice(0, 13)}:00`);
  const values = [data.hourly.temperature_2m[index], data.hourly.temperature_2m[index + 1]];
  if (values.some((value) => typeof value !== "number")) throw new Error(`No forecast for ${localTime}`);
  return values as [number, number];
}

export async function dailyMaximum(point: Point, date: string): Promise<number> {
  const params = new URLSearchParams({
    ...place(point),
    daily: "temperature_2m_max",
    timezone: "auto",
    start_date: date,
    end_date: date,
  });
  const data = await getJson(`https://api.open-meteo.com/v1/forecast?${params}`, { cache: false });
  return data.daily.temperature_2m_max[0];
}

/** Total millimetres between two past dates, both included. */
export async function rainfall(point: Point, from: string, to: string): Promise<number> {
  const params = new URLSearchParams({
    ...place(point),
    daily: "precipitation_sum",
    timezone: "auto",
    start_date: from,
    end_date: to,
  });
  const data = await getJson(`https://archive-api.open-meteo.com/v1/archive?${params}`);
  return (data.daily.precipitation_sum as number[]).reduce((total, day) => total + day, 0);
}

export async function utcOffsetSeconds(point: Point, date: string): Promise<number> {
  const params = new URLSearchParams({
    ...place(point),
    daily: "temperature_2m_max",
    timezone: "auto",
    start_date: date,
    end_date: date,
  });
  return (await getJson(`https://api.open-meteo.com/v1/forecast?${params}`)).utc_offset_seconds;
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

export interface Poi extends Point {
  names: string[];
  metres: number;
}

export async function poisNear(
  point: Point,
  radius: number,
  amenity: "hospital" | "pharmacy",
  include: "named" | "all" = "named",
): Promise<Poi[]> {
  const filter = include === "named" ? "[name]" : "";
  const query = `[out:json][timeout:40];nwr(around:${radius},${point.lat},${point.lon})[amenity=${amenity}]${filter};out center tags;`;
  const body = new URLSearchParams({ data: query }).toString();
  // The two mirrors osm-mcp uses; either may be down for a while.
  const data = await getJson("https://lz4.overpass-api.de/api/interpreter", { body, attempts: 1 }).catch(() =>
    getJson("https://z.overpass-api.de/api/interpreter", { body, attempts: 2 }),
  );
  return (data.elements as any[])
    .map((element) => {
      const at = { lat: element.lat ?? element.center.lat, lon: element.lon ?? element.center.lon };
      const names = Object.entries(element.tags as Record<string, string>)
        .filter(([key]) => /^(name|name:\w+|alt_name|official_name|short_name|int_name)$/.test(key))
        .flatMap(([, value]) => value.split(";").map((name) => name.trim()));
      return { ...at, names: [...new Set(names)], metres: haversine(point, at) };
    })
    .sort((a, b) => a.metres - b.metres);
}
export function haversine(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}
