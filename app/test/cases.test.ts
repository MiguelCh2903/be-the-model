import assert from "node:assert/strict";
import { test } from "node:test";
import { quietCheck, skiesOf, toCompass, turn, verifyCase, type CaseExpected } from "../src/cases.ts";

const points = [{ lat: 0, lon: 0 }, { lat: 0.1, lon: 0 }];
const date = "2026-12-29";
const right = (expected: CaseExpected, values: number[], answer: string) => verifyCase(expected, values, `Listo.\nRESPUESTA: ${answer}`).correct;

test("the nearest place needs its name and its distance", () => {
  const cafe: CaseExpected = { kind: "nearest", accepted: [{ names: ["Café Real", "Royal Café"], metres: 52 }] };
  assert.ok(right(cafe, [], "Royal Café; 60 m"));
  assert.ok(right(cafe, [], "**Café Real**; 0.1 km"));
  assert.ok(!right(cafe, [], "Café Real; 280"));
  assert.ok(!right(cafe, [], "Vianvi; 52"));
  assert.ok(!right(cafe, [], "Café Real"));
});

test("rain may come from either point, and the partial figure is wrong", () => {
  const rain: CaseExpected = { kind: "rain", date, points };
  assert.ok(right(rain, [40.9, 34.4], "34,4 mm"));
  assert.ok(right(rain, [40.9, 34.4], "38"));
  assert.ok(!right(rain, [40.9, 34.4], "4.3"));
  assert.ok(right(rain, [2.1], "3"));
});

test("a sunrise in GMT is not the local one", () => {
  const sun: CaseExpected = { kind: "sunrise", date, points };
  assert.ok(right(sun, [324, 325], "[05:24]"));
  assert.ok(right(sun, [324], "5:26 a. m."));
  assert.ok(!right(sun, [324], "10:24"));
});

test("walks, temperatures and an answer without its line", () => {
  assert.ok(right({ kind: "walk", fewest: 1, most: 2 }, [], "2 farmacias"));
  assert.ok(!right({ kind: "walk", fewest: 1, most: 2 }, [], "3"));
  assert.ok(right({ kind: "namesake", points }, [31.3], "30 °C"));
  assert.ok(!right({ kind: "namesake", points }, [31.3], "14"));
  assert.equal(verifyCase({ kind: "walk", fewest: 1, most: 1 }, [], "Una farmacia.").detail, "no RESPUESTA line");
});

test("the wind pushes away from where it comes", () => {
  const wind: CaseExpected = { kind: "wind", points };
  assert.ok(right(wind, [190], "norte"));
  assert.ok(!right(wind, [190], "sur"));
  assert.ok(right(wind, [190], "sopla del sur, hacia el norte"));
  assert.ok(!right(wind, [190], "norte o sur"));
  assert.ok(right(wind, [225], "noreste"));
  assert.equal(toCompass("Suroeste."), 225);
  assert.equal(turn(350, 10), 20);
});

test("weather codes follow the table of the WMO", () => {
  assert.deepEqual([0, 2, 3, 45, 61, 73, 81, 86, 95].map((code) => skiesOf(code).join("/")), ["despejado", "despejado/nublado", "nublado", "niebla", "lluvia", "nieve", "lluvia", "nieve", "tormenta"]);
  assert.throws(() => skiesOf(50), /Unknown/);
  assert.ok(right({ kind: "sky", date, points }, [73, 71], "Nieve"));
  assert.ok(!right({ kind: "sky", date, points }, [73], "lluvia o nieve"));
});

test("a call that brings something else is marked although it gave no error", () => {
  const call = (name: string, given: Record<string, unknown>) => ({ id: "1", name, arguments: given });
  const text = (data: unknown) => ({ text: JSON.stringify(data), isError: false });
  const rain: CaseExpected = { kind: "rain", date, points };
  const asked = (given: Record<string, unknown>) => quietCheck(rain, call("weather_forecast", given), text({}));
  assert.equal(asked({ daily: ["rain_sum"], timezone: "auto" }), "quiet_miss");
  assert.equal(asked({ daily: ["precipitation_sum"] }), "quiet_miss");
  assert.equal(asked({ daily: ["precipitation_sum"], timezone: "auto" }), "as_needed");
  assert.equal(asked({ daily: ["temperature_2m_max"] }), undefined);
  assert.equal(quietCheck(rain, call("weather_forecast", { daily: ["rain_sum"] }), { text: "Error", isError: true }), undefined);
  const cafe: CaseExpected = { kind: "nearest", accepted: [{ names: ["Real"], metres: 52 }] };
  const found = (distance: string) => quietCheck(cafe, call("find_nearby_pois", {}), text({ results: [{ name: "Real", distance }] }));
  assert.equal(found("48 m"), "as_needed");
  assert.equal(found("1.2 km"), "quiet_miss");
  const far = (latitude: number) => quietCheck({ kind: "namesake", points }, call("weather_forecast", { latitude, longitude: 0 }), text({}));
  assert.deepEqual([far(0.2), far(40)], ["as_needed", "quiet_miss"]);
});
