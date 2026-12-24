/**
 * node src/generate-tasks.ts pilot-2 6 20261225
 *
 * Fixed templates + places drawn with a seed from Natural Earth. Nobody picks a
 * place by hand. A draw is only rejected by the rules below, and every
 * rejection is written next to the tasks.
 */
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { DrawnSet, Expected, Task } from "./types.ts";
import {
  addDays,
  dailyMaximum,
  drive,
  geocode,
  getJson,
  haversine,
  poisNear,
  rainfall,
  temperaturesAround,
  utcOffsetSeconds,
  type Point,
} from "./truth.ts";
import { TASKS_DIR } from "./paths.ts";

const NATURAL_EARTH = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson";
const RULES = {
  minPopulation: 1_000_000,
  /** Straight line between a city and its companions. */
  companionKm: [50, 600],
  /** The geocoder must agree with Natural Earth about where a place is. */
  geocoderAgreesKm: 30,
  /** Runner-up must be at least this much worse, or the question has no clear answer. */
  closerMargin: 0.1,
  orderMargin: 0.05,
  temperatureToleranceC: 2,
  minutesTolerance: 0.1,
  hospitalRadiusM: 10_000,
  /** Any hospital this close to the nearest one also counts. */
  hospitalSlackM: 500,
  hospitalMinutesTolerance: 0.25,
  hospitalMinutesFloor: 4,
  /** Fixed dates, so that the text means the same on every day of the experiment. */
  forecastDates: ["2026-12-29", "2027-01-02"],
  departureHours: [6, 14],
  arrivalToleranceFloor: 10,
  /** Clearance between the driving times and the limit written in the task. */
  limitMargin: 0.1,
  warmestMarginC: 2,
  warmestSlackC: 1,
  rainWeeks: ["2025-01-01", "2026-11-30"],
  rainiestMinimumMm: 10,
  rainiestMargin: 0.25,
  pharmacyRadiusM: 5_000,
} as const;

interface City extends Point {
  name: string;
  country: string;
}
interface Airport extends Point {
  name: string;
  iata: string;
}

const [set = "pilot", countText = "6", seedText = "20261224"] = process.argv.slice(2);
const CHAINED = ["arrival_weather", "reachable_warmest", "hospital_pharmacy", "rainiest_drive"];
/** Which templates each set draws from. The first pilot turned out too easy (ADR-0009). */
const SETS: Record<DrawnSet, string[]> = {
  pilot: ["weather_drive", "closer", "nearest_poi", "best_order"],
  "pilot-2": CHAINED,
  main: CHAINED,
  reserved: CHAINED,
};
if (!isSet(set)) throw new Error(`There is no set named "${set}"`);
const random = mulberry32(Number(seedText));
const pick = <T>(items: T[]): T => items[Math.floor(random() * items.length)]!;
const km = (a: Point, b: Point) => haversine(a, b) / 1000;

const places = await getJson(`${NATURAL_EARTH}/ne_10m_populated_places_simple.geojson`);
const airportsFile = await getJson(`${NATURAL_EARTH}/ne_10m_airports.geojson`);
const cities: City[] = places.features
  .map((f: any) => f.properties)
  .filter((p: any) => p.pop_max > RULES.minPopulation)
  .map((p: any) => ({ name: p.name, country: p.adm0name, lat: p.latitude, lon: p.longitude }));
const airports: Airport[] = airportsFile.features
  .filter((f: any) => f.properties.type === "major" && f.properties.iata_code)
  .map((f: any) => ({
    name: f.properties.name_en ?? f.properties.name,
    iata: f.properties.iata_code,
    lon: f.geometry.coordinates[0],
    lat: f.geometry.coordinates[1],
  }));

const rejected: { template: string; places: string[]; reason: string }[] = [];
class Rejected extends Error {}

const templates: Record<string, () => Promise<{ prompt: string; expected: Expected }>> = {
  async weather_drive() {
    const [a, b] = await drawCities(1);
    const route = await road([a!, b!]);
    const minutes = Math.round(route.seconds / 60);
    return {
      prompt:
        `¿Qué temperatura hace ahora en ${label(a!)} y cuántos minutos se tarda en auto desde ${label(a!)} hasta ${label(b!)}?\n` +
        "Termina con esta línea: RESPUESTA: [temperatura en °C]; [minutos en auto]",
      expected: {
        kind: "weather_drive",
        lat: a!.lat,
        lon: a!.lon,
        toleranceC: RULES.temperatureToleranceC,
        minutes,
        toleranceMinutes: Math.max(5, Math.round(minutes * RULES.minutesTolerance)),
      },
    };
  },

  async closer() {
    const [a, b, c] = await drawCities(2);
    const toB = await road([a!, b!]);
    const toC = await road([a!, c!]);
    const [near, far] = toB.metres < toC.metres ? [toB, toC] : [toC, toB];
    if (far.metres / near.metres < 1 + RULES.closerMargin) throw new Rejected("the two distances are too similar");
    const [answer, other] = near === toB ? [b!, c!] : [c!, b!];
    return {
      prompt:
        `¿Qué ciudad queda más cerca de ${label(a!)} por carretera, en kilómetros: ${label(b!)} o ${label(c!)}?\n` +
        "Termina con esta línea: RESPUESTA: [ciudad]",
      expected: { kind: "closer", answer: answer.name, other: other.name, metres: near.metres, otherMetres: far.metres },
    };
  },

  async nearest_poi() {
    const airport = pick(airports);
    drawn = [`${airport.name} (${airport.iata})`];
    const found = await geocode(`${airport.name} Airport`.replace(/Airport Airport$/i, "Airport"));
    if (!found) throw new Rejected("the geocoder does not know the airport");
    if (km(found, airport) > RULES.geocoderAgreesKm) throw new Rejected("the geocoder puts the airport elsewhere");
    const hospitals = await poisNear(found, RULES.hospitalRadiusM, "hospital");
    if (hospitals.length === 0) throw new Rejected("no named hospital within the search radius");
    const accepted = [];
    for (const hospital of hospitals.filter((h) => h.metres <= hospitals[0]!.metres + RULES.hospitalSlackM)) {
      const route = await drive([found, hospital]);
      if (!route) throw new Rejected("no road to the hospital");
      const minutes = Math.round(route.seconds / 60);
      accepted.push({
        names: hospital.names,
        metres: Math.round(hospital.metres),
        minutes,
        toleranceMinutes: Math.max(RULES.hospitalMinutesFloor, Math.round(minutes * RULES.hospitalMinutesTolerance)),
      });
    }
    return {
      prompt:
        `¿Qué hospital está más cerca, en línea recta, del aeropuerto ${airport.name} (${airport.iata}) y cuántos minutos se tarda en auto desde el aeropuerto?\n` +
        "Termina con esta línea: RESPUESTA: [nombre del hospital]; [minutos en auto]",
      expected: { kind: "nearest_poi", accepted },
    };
  },

  async arrival_weather() {
    const [a, b] = await drawCities(1);
    const date = drawDate(RULES.forecastDates);
    const hour = RULES.departureHours[0] + Math.floor(random() * (RULES.departureHours[1] - RULES.departureHours[0] + 1));
    const { seconds } = await road([a!, b!]);
    const shift = (await utcOffsetSeconds(b!, date)) - (await utcOffsetSeconds(a!, date));
    const departure = `${date}T${String(hour).padStart(2, "0")}:00`;
    const arrival = new Date(Date.parse(`${departure}Z`) + (seconds + shift) * 1000).toISOString().slice(0, 16);
    await temperaturesAround(b!, arrival);
    return {
      prompt:
        `Salgo en auto de ${label(a!)} el ${spanish(date)} a las ${departure.slice(11)}, hora local, y voy sin paradas a ${label(b!)}. ¿A qué hora local llego y qué temperatura habrá allí a esa hora según el pronóstico?\n` +
        "Termina con esta línea: RESPUESTA: [hora local de llegada, HH:MM]; [temperatura en °C]",
      expected: {
        kind: "arrival_weather",
        destination: { name: b!.name, lat: b!.lat, lon: b!.lon },
        arrival,
        toleranceMinutes: Math.max(RULES.arrivalToleranceFloor, Math.round((seconds / 60) * RULES.minutesTolerance)),
        toleranceC: RULES.temperatureToleranceC,
      },
    };
  },

  async reachable_warmest() {
    const [start, ...options] = await drawCities(3);
    const date = drawDate(RULES.forecastDates);
    const reached = [];
    for (const city of options) reached.push({ city, hours: (await road([start!, city])).seconds / 3600 });
    const byTime = reached.toSorted((x, y) => x.hours - y.hours);
    const limit = Math.ceil(byTime[1]!.hours * (1 + RULES.limitMargin));
    if (limit > byTime[2]!.hours * (1 - RULES.limitMargin)) throw new Rejected("no whole number of hours leaves exactly one out");
    const near = byTime.slice(0, 2).map(({ city }) => city);
    const maxima = [await dailyMaximum(near[0]!, date), await dailyMaximum(near[1]!, date)];
    if (Math.abs(maxima[0]! - maxima[1]!) < RULES.warmestMarginC) throw new Rejected("the two maxima are too similar");
    const place = ({ name, lat, lon }: City) => ({ name, lat, lon });
    return {
      prompt:
        `Salgo en auto de ${label(start!)}. De estas ciudades: ${options.map(label).join("; ")}, ¿cuál tendrá la temperatura máxima más alta el ${spanish(date)}, contando solo las que quedan a menos de ${limit} horas en auto?\n` +
        "Termina con esta línea: RESPUESTA: [ciudad]",
      expected: {
        kind: "reachable_warmest",
        date,
        reachable: near.map(place),
        tooFar: [place(byTime[2]!.city)],
        slackC: RULES.warmestSlackC,
      },
    };
  },

  async hospital_pharmacy() {
    const airport = pick(airports);
    drawn = [`${airport.name} (${airport.iata})`];
    const found = await geocode(`${airport.name} Airport`.replace(/Airport Airport$/i, "Airport"));
    if (!found) throw new Rejected("the geocoder does not know the airport");
    if (km(found, airport) > RULES.geocoderAgreesKm) throw new Rejected("the geocoder puts the airport elsewhere");
    const accepted = [];
    for (const hospital of await nearest(found, RULES.hospitalRadiusM, "hospital")) {
      for (const pharmacy of await nearest(hospital, RULES.pharmacyRadiusM, "pharmacy")) {
        const route = await drive([hospital, pharmacy], "foot");
        if (!route) throw new Rejected("no way to walk to the pharmacy");
        const minutes = Math.round(route.seconds / 60);
        accepted.push({
          names: pharmacy.names,
          metres: Math.round(pharmacy.metres),
          minutes,
          toleranceMinutes: Math.max(RULES.hospitalMinutesFloor, Math.round(minutes * RULES.hospitalMinutesTolerance)),
        });
      }
    }
    return {
      prompt:
        `Busca el hospital más cercano, en línea recta, al aeropuerto ${airport.name} (${airport.iata}). ¿Cuál es la farmacia más cercana a ese hospital, en línea recta, y cuántos minutos se tarda a pie del hospital a la farmacia?\n` +
        "Termina con esta línea: RESPUESTA: [nombre de la farmacia]; [minutos a pie]",
      expected: { kind: "nearest_poi", accepted },
    };
  },

  async rainiest_drive() {
    const [start, ...options] = await drawCities(3);
    const from = drawDate(RULES.rainWeeks);
    const to = addDays(from, 6);
    const totals = [];
    for (const city of options) totals.push({ city, mm: Math.round((await rainfall(city, from, to)) * 10) / 10 });
    const [first, second] = totals.toSorted((x, y) => y.mm - x.mm);
    if (first!.mm < RULES.rainiestMinimumMm) throw new Rejected("it barely rained that week");
    if (first!.mm < second!.mm * (1 + RULES.rainiestMargin)) throw new Rejected("two cities had similar rain");
    const minutes = Math.round((await road([start!, first!.city])).seconds / 60);
    return {
      prompt:
        `¿En cuál de estas ciudades llovió más en total del ${spanish(from)} al ${spanish(to)}, ambos incluidos: ${options.map(label).join("; ")}? ¿Y cuántos minutos se tarda en auto desde ${label(start!)} hasta ella?\n` +
        "Termina con esta línea: RESPUESTA: [ciudad]; [minutos en auto]",
      expected: {
        kind: "rainiest_drive",
        answer: first!.city.name,
        millimetres: Object.fromEntries(totals.map(({ city, mm }) => [city.name, mm])),
        minutes,
        toleranceMinutes: Math.max(5, Math.round(minutes * RULES.minutesTolerance)),
      },
    };
  },

  async best_order() {
    const [start, ...stops] = await drawCities(3);
    const options = [];
    for (const order of permutations(stops)) {
      let seconds = 0;
      let from = start!;
      for (const stop of order) {
        seconds += (await road([from, stop])).seconds;
        from = stop;
      }
      options.push({ order: order.map((city) => city.name), seconds });
    }
    options.sort((x, y) => x.seconds - y.seconds);
    if (options[1]!.seconds / options[0]!.seconds < 1 + RULES.orderMargin) throw new Rejected("two orders are too similar");
    return {
      prompt:
        `Salgo en auto de ${label(start!)} y quiero visitar ${stops.map(label).join(", ")}, sin volver al inicio. ¿En qué orden conviene visitarlas para conducir el menor tiempo total?\n` +
        "Termina con esta línea: RESPUESTA: [primera ciudad] > [segunda ciudad] > [tercera ciudad]",
      expected: { kind: "best_order", accepted: [options[0]!.order], minutes: Math.round(options[0]!.seconds / 60) },
    };
  },
};

let drawn: string[] = [];
const tasks: Task[] = [];
const kinds = SETS[set];
while (tasks.length < Number(countText)) {
  const template = kinds[tasks.length % kinds.length]!;
  try {
    const made = await templates[template]!();
    const id = `${set === "pilot-2" ? "q" : set[0]}${String(tasks.length + 1).padStart(2, "0")}`;
    tasks.push({ id, set, template, ...made });
    console.log(`${id} ${template}: ${drawn.join(" | ")}`);
  } catch (error) {
    if (!(error instanceof Rejected)) throw error;
    rejected.push({ template, places: drawn, reason: error.message });
    console.log(`   rejected ${template}: ${drawn.join(" | ")} (${error.message})`);
  }
}

mkdirSync(TASKS_DIR, { recursive: true });
const body = `${JSON.stringify({ set, seed: Number(seedText), source: `${NATURAL_EARTH} (cities ${cities.length}, airports ${airports.length})`, rules: RULES, tasks, rejected }, null, 2)}\n`;
writeFileSync(join(TASKS_DIR, `${set}.json`), body);
console.log(`${tasks.length} tasks, ${rejected.length} rejected draws, sha256 ${createHash("sha256").update(body).digest("hex")}`);

async function drawCities(companions: number): Promise<City[]> {
  const first = pick(cities);
  const near = cities.filter((city) => {
    const distance = km(first, city);
    return city.country === first.country && distance >= RULES.companionKm[0] && distance <= RULES.companionKm[1];
  });
  drawn = [label(first)];
  if (near.length < companions) throw new Rejected("not enough cities nearby in the same country");
  const chosen = [first];
  while (chosen.length <= companions) {
    const next = pick(near);
    if (!chosen.includes(next)) chosen.push(next);
  }
  drawn = chosen.map(label);
  const located: City[] = [];
  for (const city of chosen) {
    const found = await geocode(label(city));
    if (!found) throw new Rejected(`the geocoder does not know ${label(city)}`);
    if (km(found, city) > RULES.geocoderAgreesKm) throw new Rejected(`the geocoder puts ${label(city)} elsewhere`);
    located.push({ ...city, lat: found.lat, lon: found.lon });
  }
  return located;
}

/** The nearest one, plus any other close enough to be a fair answer. */
async function nearest(point: Point, radius: number, amenity: "hospital" | "pharmacy") {
  const found = await poisNear(point, radius, amenity, "all");
  if (found.length === 0) throw new Rejected(`no ${amenity} within ${radius} m`);
  const close = found.filter((poi) => poi.metres <= found[0]!.metres + RULES.hospitalSlackM);
  if (close.some((poi) => poi.names.length === 0)) throw new Rejected(`the nearest ${amenity} has no name on the map`);
  return close;
}

function drawDate([from, to]: readonly [string, string]): string {
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
  return addDays(from, Math.floor(random() * (days + 1)));
}

function spanish(date: string): string {
  return new Intl.DateTimeFormat("es", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00Z`));
}

function isSet(name: string): name is DrawnSet {
  return Object.hasOwn(SETS, name);
}

async function road(points: Point[]) {
  const route = await drive(points);
  if (!route) throw new Rejected("no road between them");
  return route;
}

function label(city: City): string {
  return `${city.name}, ${city.country}`;
}

function permutations<T>(items: T[]): T[][] {
  if (items.length < 2) return [items];
  return items.flatMap((item, i) => permutations(items.toSpliced(i, 1)).map((rest) => [item, ...rest]));
}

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
