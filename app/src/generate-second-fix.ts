/**
 * node src/generate-second-fix.ts [count: 12] [seed: 20261229]
 *
 * New rain tasks for the second fix (protocol 1.5). The template and the rules
 * are those of case 2 in generate-cases.ts, which is frozen and only knows the
 * sets of protocol 1.4. Cities of earlier draws are left out. The rain is
 * looked up first, so that the public geocoder is only asked about rainy cities.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readValues, TOLERANCE, type CaseExpected, type CaseTask } from "./cases.ts";
import { geocode, getJson, haversine, type Point } from "./truth.ts";
import { savedFingerprints } from "./fingerprints.ts";
import { TASKS_DIR } from "./paths.ts";

const SET = "cases-reserved-2";
const NATURAL_EARTH = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson";
const RULES = { minPopulation: 1_000_000, cityAgreesKm: 30, date: "2026-12-29", rainMinimumMm: 2, tolerance: TOLERANCE } as const;

const [countText = "12", seedText = "20261229"] = process.argv.slice(2);
const file = join(TASKS_DIR, `${SET}.json`);
if (existsSync(file)) throw new Error(`${file} exists: a draw is made once`);
if (!savedFingerprints().files[`experiment/fixes/${SET}.json`]) throw new Error("Freeze the fix before drawing the tasks that test it");

const read = (name: string) => JSON.parse(readFileSync(join(TASKS_DIR, `${name}.json`), "utf8"));
const used = new Set<string>(["cases", "cases-reserved"].flatMap((name) => read(name).tasks as CaseTask[]).flatMap(({ places }) => places));
const { fromTheTrial } = read("case-places") as { fromTheTrial: string[] };

type City = Point & { name: string; label: string };
const cities: City[] = (await getJson(`${NATURAL_EARTH}/ne_10m_populated_places_simple.geojson`)).features
  .map((feature: any) => feature.properties)
  .filter((city: any) => city.pop_max > RULES.minPopulation && !fromTheTrial.includes(city.name))
  .map((city: any) => ({ name: city.name, label: `${city.name}, ${city.adm0name}`, lat: city.latitude, lon: city.longitude }));
const drawn = shuffle(cities, Number(seedText)).filter(({ label }) => !used.has(label));

const rain = (points: Point[]) => readValues({ kind: "rain", date: RULES.date, points });
const tasks: CaseTask[] = [];
const rejected: { place: string; reason: string }[] = [];
for (let from = 0; tasks.length < Number(countText) && from < drawn.length; from += 40) {
  const some = drawn.slice(from, from + 40);
  const falls = await rain(some);
  for (const [i, city] of some.entries()) {
    if (tasks.length === Number(countText)) break;
    const reason = falls[i]! < RULES.rainMinimumMm ? "it will barely rain" : await take(city);
    if (reason) rejected.push({ place: city.label, reason });
    else console.log(`${tasks.length} of ${countText}`);
  }
}
if (tasks.length < Number(countText)) throw new Error("Not enough rainy cities");
writeFileSync(file, `${JSON.stringify({ set: SET, seed: Number(seedText), source: `${NATURAL_EARTH} (cities ${cities.length})`, rules: RULES, tasks, rejected }, null, 2)}\n`);
console.log(`${tasks.length} tasks, ${rejected.length} rejected draws`);

/** Adds the task, or says why not. Nobody looks at the cities until they have been run. */
async function take(city: City): Promise<string | undefined> {
  const agrees = (point: Point) => haversine(point, city) <= RULES.cityAgreesKm * 1000;
  const first = await geocode(city.label);
  if (!first || !agrees(first)) return "the geocoder does not agree about where it is";
  const params = new URLSearchParams({ name: city.name, count: "10" });
  const others: any[] = (await getJson(`https://geocoding-api.open-meteo.com/v1/search?${params}`)).results ?? [];
  const second = others.map(({ latitude, longitude }) => ({ lat: latitude, lon: longitude })).find(agrees);
  const points = [{ lat: first.lat, lon: first.lon }, ...(second ? [second] : [])];
  if (Math.min(...(await rain(points))) < RULES.rainMinimumMm) return "it will barely rain";
  const expected: CaseExpected = { kind: "rain", date: RULES.date, points };
  const prompt = `El 29 de diciembre de 2026 voy a caminar por ${city.label}. ¿Cuántos milímetros de lluvia se esperan en todo el día?\nTermina con esta línea: RESPUESTA: [milímetros]`;
  tasks.push({ id: `n2-${tasks.length + 1}`, set: SET, template: "rain", case: 2, places: [city.label], prompt, expected });
}

function shuffle<T>(items: T[], seed: number): T[] {
  let a = seed >>> 0;
  const random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const mixed = [...items];
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [mixed[i], mixed[j]] = [mixed[j]!, mixed[i]!];
  }
  return mixed;
}
