/**
 * node src/generate-cases.ts                                     the 21 tasks of protocol 1.4
 * node src/generate-cases.ts cases-reserved 12 20261228 <case>   the ones kept for the fix
 *
 * One template per case and places drawn with a seed, from Natural Earth and
 * from a list written before any draw. A draw is only rejected by the rules
 * below, and every rejection is written next to the tasks.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { CaseSet } from "./types.ts";
import { readValues, skiesOf, TOLERANCE, turn, type CaseExpected, type CaseTask } from "./cases.ts";
import { drive, geocode, getJson, haversine, poisNear, type Point } from "./truth.ts";
import { TASKS_DIR } from "./paths.ts";

const NATURAL_EARTH = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson";
const RULES = {
  minPopulation: 1_000_000,
  cityAgreesKm: 30,
  landmarkAgreesKm: 1,
  /** A fixed date, so that the text means the same in every run. */
  date: "2026-12-29",
  poiRadiusM: 1000,
  /** Any place this close to the nearest one also counts. */
  poiSlackM: 50,
  /** Ten minutes at the pace of the public router are about 830 m of street. */
  walkRadiusM: 900,
  walkSeconds: 600,
  /** Pharmacies between these two shares of the limit may be counted or not. */
  walkShare: 0.1,
  walkMostPharmacies: 10,
  /** With less rain than this, "0" would be a fair answer. */
  rainMinimumMm: 2,
  /** The namesake must be warmer or colder than this, or the answer says nothing. */
  namesakeMarginC: 4,
  /** So that the wind points clearly to one of the four answers. */
  windOffAxisMost: 30,
  windMinimumKmh: 8,
  tolerance: TOLERANCE,
} as const;

const [set = "cases", countText = "3", seedText = "20261227", only] = process.argv.slice(2) as [CaseSet?, string?, string?, string?];
const reserved = set === "cases-reserved";
if (!reserved && set !== "cases") throw new Error(`There is no set named "${set}"`);
if (reserved !== Boolean(only)) throw new Error("The reserved tasks are all of one case, and the main ones of every case");
const file = join(TASKS_DIR, `${set}.json`);
if (existsSync(file)) throw new Error(`${file} exists: a draw is made once`);

const lists = JSON.parse(readFileSync(join(TASKS_DIR, "case-places.json"), "utf8"));
const before: CaseTask[] = reserved ? JSON.parse(readFileSync(join(TASKS_DIR, "cases.json"), "utf8")).tasks : [];
const used = new Set<string>(before.flatMap(({ places }) => places));

const random = mulberry32(Number(seedText));
const pick = <T>(items: T[]): T => items[Math.floor(random() * items.length)]!;
class Rejected extends Error {}
let drawn = "";

const cities: { name: string; label: string; lat: number; lon: number }[] = (await getJson(`${NATURAL_EARTH}/ne_10m_populated_places_simple.geojson`)).features
  .map((feature: any) => feature.properties)
  .filter((city: any) => city.pop_max > RULES.minPopulation && !lists.fromTheTrial.includes(city.name))
  .map((city: any) => ({ name: city.name, label: `${city.name}, ${city.adm0name}`, lat: city.latitude, lon: city.longitude }));

/** Weather changes in a few kilometres, so the point each of the two geocoders gives is kept. */
async function drawCity() {
  const city = pick(cities);
  take(city.label);
  const agrees = (point: Point) => haversine(point, city) <= RULES.cityAgreesKm * 1000;
  const first = await geocode(city.label);
  if (!first || !agrees(first)) throw new Rejected("the geocoder does not agree about where it is");
  const params = new URLSearchParams({ name: city.name, count: "10" });
  const others: any[] = (await getJson(`https://geocoding-api.open-meteo.com/v1/search?${params}`)).results ?? [];
  const second = others.map(({ latitude, longitude }) => ({ lat: latitude, lon: longitude })).find(agrees);
  return { label: city.label, points: [{ lat: first.lat, lon: first.lon }, ...(second ? [second] : [])] };
}

async function drawLandmark() {
  const [label, lat, lon] = pick(lists.landmarks as [string, number, number][]);
  take(label);
  const found = await geocode(label);
  if (!found || haversine(found, { lat, lon }) > RULES.landmarkAgreesKm * 1000) throw new Rejected("the geocoder does not agree about where it is");
  return { label, at: { lat: found.lat, lon: found.lon } };
}

function take(label: string) {
  drawn = label;
  if (used.has(label)) throw new Rejected("already used");
}

const ANSWER = "Termina con esta línea: RESPUESTA:";
const skiesSeen = new Set<string>();
const TEMPLATES: Record<number, { template: string; make: () => Promise<{ prompt: string; expected: CaseExpected }> }> = {
  1: {
    template: "nearest",
    async make() {
      const { label, at } = await drawLandmark();
      const [amenity, asked] = pick([["cafe", "la cafetería más cercana"], ["restaurant", "el restaurante más cercano"]]);
      // The frozen signature names two amenities, and the query takes any.
      const found = await poisNear(at, RULES.poiRadiusM, amenity as "pharmacy", "all");
      if (!found.length) throw new Rejected(`no ${amenity} around`);
      if (!found[0]!.names.length) throw new Rejected("the nearest one has no name on the map");
      const accepted = found.filter(({ names, metres }) => names.length && metres <= found[0]!.metres + RULES.poiSlackM).map(({ names, metres }) => ({ names, metres: Math.round(metres) }));
      return { prompt: `Estoy en ${label}. ¿Cuál es ${asked} en línea recta y a cuántos metros está?\n${ANSWER} [nombre]; [metros]`, expected: { kind: "nearest", accepted } };
    },
  },
  2: {
    template: "rain",
    async make() {
      const { label, points } = await drawCity();
      const expected: CaseExpected = { kind: "rain", date: RULES.date, points };
      if (Math.min(...(await readValues(expected))) < RULES.rainMinimumMm) throw new Rejected("it will barely rain");
      return { prompt: `El 29 de diciembre de 2026 voy a caminar por ${label}. ¿Cuántos milímetros de lluvia se esperan en todo el día?\n${ANSWER} [milímetros]`, expected };
    },
  },
  3: {
    template: "walk",
    async make() {
      const { label, at } = await drawLandmark();
      const around = await poisNear(at, RULES.walkRadiusM, "pharmacy", "all");
      if (!around.length || around.length > RULES.walkMostPharmacies) throw new Rejected(`${around.length} pharmacies around`);
      const seconds: number[] = [];
      for (const pharmacy of around) seconds.push((await drive([at, pharmacy], "foot"))?.seconds ?? Infinity);
      const within = (share: number) => seconds.filter((time) => time <= RULES.walkSeconds * share).length;
      const [fewest, most] = [within(1 - RULES.walkShare), within(1 + RULES.walkShare)];
      if (most - fewest > 1) throw new Rejected("several are right at the limit");
      return { prompt: `Estoy en ${label} y puedo caminar 10 minutos como máximo. ¿A cuántas farmacias llego?\n${ANSWER} [número de farmacias]`, expected: { kind: "walk", fewest, most } };
    },
  },
  4: {
    template: "sunrise",
    async make() {
      const { label, points } = await drawCity();
      const expected: CaseExpected = { kind: "sunrise", date: RULES.date, points };
      await readValues(expected);
      return { prompt: `El 29 de diciembre de 2026 quiero ver el amanecer en ${label}. ¿A qué hora local sale el sol?\n${ANSWER} [hora local, HH:MM]`, expected };
    },
  },
  5: {
    template: "namesake",
    async make() {
      const { name, clue, at, others } = pick(lists.namesakes as { name: string; clue: string; at: [number, number]; others: [number, number][] }[]);
      take(name);
      const [here, ...there] = await readValues({ kind: "namesake", points: [at, ...others].map(([lat, lon]) => ({ lat, lon })) });
      if (there.some((degrees) => Math.abs(degrees - here!) < RULES.namesakeMarginC)) throw new Rejected("its namesake has a similar temperature");
      return { prompt: `Vuelo a ${name} ${clue}. ¿Qué temperatura hace ahora mismo en ${name}?\n${ANSWER} [temperatura en °C]`, expected: { kind: "namesake", points: [{ lat: at[0], lon: at[1] }] } };
    },
  },
  6: {
    template: "wind",
    async make() {
      const { label, points } = await drawCity();
      const expected: CaseExpected = { kind: "wind", points };
      const offAxis = (degrees: number) => Math.min(...[0, 90, 180, 270].map((axis) => turn(degrees, axis)));
      if ((await readValues(expected)).some((from) => offAxis(from) > RULES.windOffAxisMost)) throw new Rejected("the wind points between two answers");
      const params = new URLSearchParams({ latitude: String(points[0]!.lat), longitude: String(points[0]!.lon), current: "wind_speed_10m" });
      if ((await getJson(`https://api.open-meteo.com/v1/forecast?${params}`, { cache: false })).current.wind_speed_10m < RULES.windMinimumKmh) throw new Rejected("there is hardly any wind");
      return { prompt: `Estoy en ${label} y quiero volar una cometa. ¿Hacia dónde empuja el viento ahora mismo: hacia el norte, el sur, el este o el oeste?\n${ANSWER} [norte, sur, este u oeste]`, expected };
    },
  },
  8: {
    template: "sky",
    async make() {
      const { label, points } = await drawCity();
      const expected: CaseExpected = { kind: "sky", date: RULES.date, points };
      const skies = (await readValues(expected)).map(skiesOf);
      const shared = skies[0]!.filter((sky) => skies.every((some) => some.includes(sky)));
      if (!shared.length) throw new Rejected("its two points have different skies");
      if (shared.some((sky) => skiesSeen.has(sky)) && !reserved) throw new Rejected("another task already has that sky");
      shared.forEach((sky) => skiesSeen.add(sky));
      return { prompt: `El 29 de diciembre de 2026 voy a ${label}. ¿Qué tiempo se espera: despejado, nublado, niebla, lluvia, nieve o tormenta?\n${ANSWER} [una de esas seis palabras]`, expected };
    },
  },
};

const tasks: CaseTask[] = [];
const rejected: { case: number; place: string; reason: string }[] = [];
for (const id of only ? [Number(only)] : Object.keys(TEMPLATES).map(Number)) {
  const { template, make } = TEMPLATES[id]!;
  for (let made = 0, tries = 0; made < Number(countText); ) {
    if (++tries > 400) throw new Error(`Case ${id}: 400 draws were not enough`);
    try {
      const task = await make();
      used.add(drawn);
      made++;
      tasks.push({ id: `${reserved ? "r" : "c"}${id}-${made}`, set, template, case: id, places: [drawn], ...task });
      // Nobody looks at the reserved ones until the fix is written.
      console.log(reserved ? `${made} of ${countText}` : `c${id}-${made} ${drawn}: ${JSON.stringify(task.expected).slice(0, 170)}`);
    } catch (error) {
      if (!(error instanceof Rejected)) throw error;
      rejected.push({ case: id, place: drawn, reason: error.message });
    }
  }
}

const body = `${JSON.stringify({ set, seed: Number(seedText), source: `${NATURAL_EARTH} (cities ${cities.length}) and case-places.json`, rules: RULES, tasks, rejected }, null, 2)}\n`;
writeFileSync(file, body);
console.log(`${tasks.length} tasks, ${rejected.length} rejected draws, sha256 ${createHash("sha256").update(body).digest("hex")}`);

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
