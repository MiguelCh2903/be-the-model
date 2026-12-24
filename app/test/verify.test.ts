import assert from "node:assert/strict";
import { test } from "node:test";
import { answerLine, sameName, toClock, toMinutes, toNumber, verify } from "../src/verify.ts";
import type { Expected, Task } from "../src/types.ts";

const task = (expected: Expected): Task => ({ id: "x", set: "pilot", template: expected.kind, prompt: "", expected });
const maxima: Record<string, number> = { "City B": 20, "City C": 25, "City D": 30 };
const live = {
  currentTemperature: async () => 10,
  temperaturesAround: async (): Promise<[number, number]> => [14, 11],
  dailyMaximum: async (point: object) => maxima[(point as { name: string }).name]!,
};
const check = async (expected: Expected, text: string) => (await verify(task(expected), text, live)).correct;

test("reads the last RESPUESTA line, with or without markdown", () => {
  assert.equal(answerLine("RESPUESTA: a\nmás texto\n**RESPUESTA: 12; 40**"), "12; 40");
  assert.equal(answerLine("**RESPUESTA:** Lyon"), "Lyon");
  assert.equal(answerLine("La respuesta es Lyon"), null);
});

test("a typo in the word RESPUESTA does not void the answer", () => {
  assert.equal(answerLine("RESUESTA: 12:25; 34.3"), "12:25; 34.3");
  assert.equal(answerLine("Respuestas: Lyon"), "Lyon");
  assert.equal(answerLine("Propuesta: Lyon"), null);
  assert.equal(answerLine("Resumen: Lyon"), null);
  assert.equal(answerLine("Ruta: Lyon"), null);
});

test("numbers and durations", () => {
  assert.equal(toNumber("−3,5 °C"), -3.5);
  assert.equal(toNumber("ninguno"), null);
  assert.equal(toMinutes("95"), 95);
  assert.equal(toMinutes("95 min"), 95);
  assert.equal(toMinutes("1 h 35 min"), 95);
  assert.equal(toMinutes("1h35"), 95);
  assert.equal(toMinutes("2 horas"), 120);
});

test("clock times", () => {
  assert.equal(toClock("14:05"), 845);
  assert.equal(toClock("14h05"), 845);
  assert.equal(toClock("2:05 p. m."), 845);
  assert.equal(toClock("12:10 a.m."), 10);
  assert.equal(toClock("a las catorce"), null);
  assert.equal(toClock("25:00"), null);
});

test("names", () => {
  assert.ok(sameName("São Paulo", "sao paulo"));
  assert.ok(sameName("Hospital Regional de Ica", "Regional de Ica"));
  assert.ok(sameName("東京病院", "東京病院"));
  assert.ok(!sameName("Lima", "Limassol"));
  assert.ok(!sameName("", "Lima"));
});

test("temperature and drive: both must be right", async () => {
  const expected: Expected = {
    kind: "weather_drive", lat: 0, lon: 0, toleranceC: 2, minutes: 100, toleranceMinutes: 10,
  };
  assert.ok(await check(expected, "RESPUESTA: 11,5 °C; 1 h 45 min"));
  assert.ok(!(await check(expected, "RESPUESTA: 13; 100")));
  assert.ok(!(await check(expected, "RESPUESTA: 10; 111")));
  assert.ok(!(await check(expected, "RESPUESTA: 10")));
});

test("closer city", async () => {
  const expected: Expected = { kind: "closer", answer: "Lyon", other: "Lille", metres: 1, otherMetres: 2 };
  assert.ok(await check(expected, "RESPUESTA: Lyon, France"));
  assert.ok(!(await check(expected, "RESPUESTA: Lille")));
  assert.ok(!(await check(expected, "RESPUESTA: Lyon o Lille")));
});

test("nearest hospital: name and minutes of that same hospital", async () => {
  const expected: Expected = {
    kind: "nearest_poi",
    accepted: [
      { names: ["Hospital Norte"], metres: 900, minutes: 5, toleranceMinutes: 4 },
      { names: ["Clínica Sur"], metres: 1100, minutes: 15, toleranceMinutes: 4 },
    ],
  };
  assert.ok(await check(expected, "RESPUESTA: Hospital Norte; 6"));
  assert.ok(await check(expected, "RESPUESTA: Clinica Sur; 14 min"));
  assert.ok(!(await check(expected, "RESPUESTA: Hospital Norte; 15")));
  assert.ok(!(await check(expected, "RESPUESTA: Otro; 5")));
});

test("two branches with the same name: either one's minutes count", async () => {
  const expected: Expected = {
    kind: "nearest_poi",
    accepted: [
      { names: ["CVS"], metres: 900, minutes: 5, toleranceMinutes: 4 },
      { names: ["CVS"], metres: 1100, minutes: 15, toleranceMinutes: 4 },
    ],
  };
  assert.ok(await check(expected, "RESPUESTA: CVS; 5"));
  assert.ok(await check(expected, "RESPUESTA: CVS; 15"));
  assert.ok(!(await check(expected, "RESPUESTA: CVS; 30")));
});

test("visiting order", async () => {
  const expected: Expected = { kind: "best_order", accepted: [["B", "C", "D"].map((x) => `City ${x}`)], minutes: 1 };
  assert.ok(await check(expected, "RESPUESTA: City B > City C > City D"));
  assert.ok(await check(expected, "RESPUESTA: City A > City B > City C > City D"));
  assert.ok(!(await check(expected, "RESPUESTA: City C > City B > City D")));
  assert.ok(!(await check(expected, "RESPUESTA: City B > City C")));
});

test("arrival time and the forecast for that hour", async () => {
  const expected: Expected = {
    kind: "arrival_weather", destination: { name: "City B", lat: 0, lon: 0 },
    arrival: "2026-12-31T00:05", toleranceMinutes: 20, toleranceC: 2,
  };
  assert.ok(await check(expected, "RESPUESTA: 00:10; 12,5"));
  assert.ok(await check(expected, "RESPUESTA: 23:50; 15.9 °C"));
  assert.ok(!(await check(expected, "RESPUESTA: 23:40; 12")));
  assert.ok(!(await check(expected, "RESPUESTA: 00:10; 17")));
  assert.ok(!(await check(expected, "RESPUESTA: 00:10")));
});

test("warmest city among the reachable ones", async () => {
  const at = (name: string) => ({ name, lat: 0, lon: 0 });
  const expected: Expected = {
    kind: "reachable_warmest", date: "2026-12-30", reachable: [at("City B"), at("City C")], tooFar: [at("City D")], slackC: 1,
  };
  assert.ok(await check(expected, "RESPUESTA: City C"));
  assert.ok(!(await check(expected, "RESPUESTA: City B")));
  assert.ok(!(await check(expected, "RESPUESTA: City D")));
});

test("rainiest city and the drive to it", async () => {
  const expected: Expected = {
    kind: "rainiest_drive", answer: "City B", millimetres: { "City B": 40, "City C": 10 }, minutes: 100, toleranceMinutes: 10,
  };
  assert.ok(await check(expected, "RESPUESTA: City B; 1 h 45 min"));
  assert.ok(!(await check(expected, "RESPUESTA: City C; 100")));
  assert.ok(!(await check(expected, "RESPUESTA: City B; 60")));
});
