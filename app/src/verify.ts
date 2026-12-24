import type { Task, Verdict } from "./types.ts";
import { currentTemperature, dailyMaximum, temperaturesAround } from "./truth.ts";

/** What has to be asked again when the answer arrives, because it changes. */
const LIVE = { currentTemperature, dailyMaximum, temperaturesAround };

/** The last RESPUESTA line, tolerating bold marks and a typo in the word: the answer is what counts. */
export function answerLine(text: string): string | null {
  const found = [...text.matchAll(/^[\s>*_`#-]*(\p{L}+)[\s*_`]*:[\s*_`]*(.+?)[\s*_`]*$/gmu)].filter(
    ([, label]) => edits(label!.toUpperCase(), "RESPUESTA") <= 2,
  );
  return found.at(-1)?.[2]?.trim() ?? null;
}

/** Letters to add, drop or change to turn one word into the other. */
function edits(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next.push(Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)));
    }
    row = next;
  }
  return row[b.length]!;
}

export function toNumber(text: string): number | null {
  const found = text.replace(/[−–]/g, "-").match(/-?\d+(?:[.,]\d+)?/);
  return found ? Number(found[0].replace(",", ".")) : null;
}

/** "95", "95 min", "1 h 35 min" and "1h35" all mean 95. */
export function toMinutes(text: string): number | null {
  const hours = text.match(/(\d+(?:[.,]\d+)?)\s*h(?:oras?|rs?|ours?)?\b\.?\s*(?:y\s*)?(\d+)?|(\d+)h(\d+)/i);
  if (!hours) return toNumber(text);
  const whole = Number((hours[1] ?? hours[3] ?? "0").replace(",", "."));
  return whole * 60 + Number(hours[2] ?? hours[4] ?? 0);
}

/** "14:05", "14h05", "2:05 p. m." as minutes since midnight. */
export function toClock(text: string): number | null {
  const found = text.match(/(\d{1,2})\s*[:h.]\s*(\d{2})(?:\s*([ap])\.?\s*m\b)?/i);
  if (!found) return null;
  const half = found[3]?.toLowerCase();
  const hours = half ? (Number(found[1]) % 12) + (half === "p" ? 12 : 0) : Number(found[1]);
  return hours < 24 && Number(found[2]) < 60 ? hours * 60 + Number(found[2]) : null;
}

export function plain(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Same name, or one contained in the other ("Hospital X" / "X"). */
export function sameName(a: string, b: string): boolean {
  const [x, y] = [plain(a), plain(b)];
  if (!x || !y) return false;
  if (x === y) return true;
  const [short, long] = x.length < y.length ? [x, y] : [y, x];
  return short.length >= 4 && ` ${long} `.includes(` ${short} `);
}

export async function verify(
  task: Task,
  finalText: string,
  live: typeof LIVE = LIVE,
): Promise<Verdict> {
  const line = answerLine(finalText);
  if (line === null) return { correct: false, detail: "no RESPUESTA line", answerLine: null };
  const parts = line.split(";").map((part) => part.trim());
  const { expected } = task;

  switch (expected.kind) {
    case "weather_drive": {
      const degrees = toNumber(parts[0] ?? "");
      const minutes = toMinutes(parts[1] ?? "");
      // Read right after the answer: "now" is a moving target.
      const real = await live.currentTemperature(expected);
      const okDegrees = degrees !== null && Math.abs(degrees - real) <= expected.toleranceC;
      const okMinutes = minutes !== null && Math.abs(minutes - expected.minutes) <= expected.toleranceMinutes;
      return {
        correct: okDegrees && okMinutes,
        detail: `temperature ${degrees} vs ${real} ±${expected.toleranceC}; minutes ${minutes} vs ${expected.minutes} ±${expected.toleranceMinutes}`,
        answerLine: line,
      };
    }
    case "closer":
      return {
        correct: sameName(line, expected.answer) && !sameName(line, expected.other),
        detail: `"${line}" vs ${expected.answer} (${Math.round(expected.metres / 1000)} km; ${expected.other} ${Math.round(expected.otherMetres / 1000)} km)`,
        answerLine: line,
      };
    case "nearest_poi": {
      const minutes = toMinutes(parts[1] ?? "");
      // Branches of a chain share a name, so more than one may match.
      const named = expected.accepted.filter((poi) => poi.names.some((name) => sameName(parts[0] ?? "", name)));
      const right = named.find((poi) => minutes !== null && Math.abs(minutes - poi.minutes) <= poi.toleranceMinutes);
      const match = right ?? named[0];
      return {
        correct: right !== undefined,
        detail: match
          ? `${match.names[0]}: minutes ${minutes} vs ${match.minutes} ±${match.toleranceMinutes}`
          : `"${parts[0]}" is not among: ${expected.accepted.map((poi) => poi.names[0]).join(", ")}`,
        answerLine: line,
      };
    }
    case "arrival_weather": {
      const clock = toClock(parts[0] ?? "");
      const degrees = toNumber(parts[1] ?? "");
      const due = toClock(expected.arrival.slice(11))!;
      const apart = clock === null ? null : Math.min(Math.abs(clock - due), 1440 - Math.abs(clock - due));
      const [before, after] = await live.temperaturesAround(expected.destination, expected.arrival);
      const [low, high] = [Math.min(before, after) - expected.toleranceC, Math.max(before, after) + expected.toleranceC];
      const okTime = apart !== null && apart <= expected.toleranceMinutes;
      const okDegrees = degrees !== null && degrees >= low && degrees <= high;
      return {
        correct: okTime && okDegrees,
        detail: `arrival ${parts[0]} vs ${expected.arrival.slice(11)} ±${expected.toleranceMinutes} min; temperature ${degrees} vs ${low.toFixed(1)}..${high.toFixed(1)}`,
        answerLine: line,
      };
    }
    case "reachable_warmest": {
      const maxima: { name: string; degrees: number }[] = [];
      for (const place of expected.reachable) {
        maxima.push({ name: place.name, degrees: await live.dailyMaximum(place, expected.date) });
      }
      const top = Math.max(...maxima.map((place) => place.degrees));
      const good = maxima.filter((place) => place.degrees >= top - expected.slackC);
      const bad = [...maxima.filter((place) => !good.includes(place)), ...expected.tooFar];
      return {
        correct: good.some((place) => sameName(line, place.name)) && !bad.some((place) => sameName(line, place.name)),
        detail: `"${line}" vs ${maxima.map((place) => `${place.name} ${place.degrees}`).join(", ")}; too far: ${expected.tooFar.map((place) => place.name).join(", ")}`,
        answerLine: line,
      };
    }
    case "rainiest_drive": {
      const minutes = toMinutes(parts[1] ?? "");
      const others = Object.keys(expected.millimetres).filter((name) => name !== expected.answer);
      const okCity = sameName(parts[0] ?? "", expected.answer) && !others.some((name) => sameName(parts[0] ?? "", name));
      const okMinutes = minutes !== null && Math.abs(minutes - expected.minutes) <= expected.toleranceMinutes;
      return {
        correct: okCity && okMinutes,
        detail: `"${parts[0]}" vs ${expected.answer} (${Object.entries(expected.millimetres).map(([name, mm]) => `${name} ${mm} mm`).join(", ")}); minutes ${minutes} vs ${expected.minutes} ±${expected.toleranceMinutes}`,
        answerLine: line,
      };
    }
    case "best_order": {
      const order = line.split(/\s*(?:>|→|->|;|,)\s*/).filter(Boolean);
      const correct = expected.accepted.some((good) => {
        // Repeating the starting city in front is not a mistake.
        const given = order.slice(-good.length);
        return given.length === good.length && order.length <= good.length + 1 && good.every((city, i) => sameName(city, given[i]!));
      });
      return {
        correct,
        detail: `${order.join(" > ")} vs ${expected.accepted.map((good) => good.join(" > ")).join(" or ")}`,
        answerLine: line,
      };
    }
  }
}
