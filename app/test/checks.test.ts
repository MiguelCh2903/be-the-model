import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCall, decisionStumbled, targetOfNeed, targetOfTask } from "../src/checks.ts";
import type { Expected } from "../src/types.ts";

const call = (name: string, args: Record<string, unknown> = {}) => ({ id: "", name, arguments: args });
const answer = (data: unknown) => ({ text: `warning first\n${JSON.stringify(data)}`, isError: false });
const failed = (text: string) => ({ text, isError: true });
const arrival = (at: string): Expected => ({ kind: "arrival_weather", destination: { name: "A", lat: 1, lon: 1 }, arrival: at, toleranceMinutes: 10, toleranceC: 2 });

test("an error says whether the call or the service was at fault", () => {
  assert.equal(checkCall({}, call("geocode"), failed("Input validation error: query: expected string")), "rejected_call");
  assert.equal(checkCall({}, call("weather_forecast"), failed("Error: read ECONNRESET")), "service_failure");
});

test("today's weather is missing data when the task asks for another day", () => {
  const target = targetOfTask({ template: "reachable_warmest", expected: { kind: "reachable_warmest", date: "2026-12-31", reachable: [], tooFar: [], slackC: 1 } });
  const day = (time: string, value: number | null = 9) => answer({ daily: { time: [time], temperature_2m_max: [value] } });
  assert.equal(checkCall(target, call("weather_forecast"), day("2026-12-31")), "ok");
  assert.equal(checkCall(target, call("weather_forecast"), day("2026-12-24")), "missing_data");
  assert.equal(checkCall(target, call("weather_forecast"), day("2026-12-31", null)), "missing_data");
  assert.equal(checkCall(target, call("weather_forecast"), answer({ hourly: { time: ["2026-12-31T00:00"], temperature_2m: [3] } })), "ok", "the hours give the maximum");
});

test("a day's maximum does not say the temperature at an hour", () => {
  const target = targetOfTask({ template: "arrival_weather", expected: arrival("2026-12-30T15:15") });
  assert.equal(checkCall(target, call("weather_forecast"), answer({ daily: { time: ["2026-12-30"], temperature_2m_max: [9] } })), "missing_data");
  assert.equal(checkCall(target, call("weather_forecast"), answer({ hourly: { time: ["2026-12-30T15:00"], temperature_2m: [9] } })), "ok");
  assert.deepEqual(targetOfTask({ template: "arrival_weather", expected: arrival("2026-12-30T23:55") }).dates, ["2026-12-30", "2026-12-31"]);
});

test("another branch of the right chain is not the nearest one", () => {
  const target = targetOfTask({ template: "hospital_pharmacy", expected: { kind: "nearest_poi", accepted: [{ names: ["得一大药房"], metres: 753, minutes: 12, toleranceMinutes: 4 }] } });
  const near = (category: string, distance: string) => checkCall(target, call("find_nearby_pois", { category }), answer({ results: [{ name: "得一大药房", distance }] }));
  assert.equal(near("pharmacy", "753 m"), "ok");
  assert.equal(near("pharmacy", "1.8 km"), "missing_data");
  assert.equal(near("hospital", "2.4 km"), "unchecked", "the task file does not keep the hospital");
});

test("an empty list is missing data, and what code cannot judge is not blamed", () => {
  assert.equal(checkCall({}, call("geocoding"), answer({ generationtime_ms: 0.1 })), "missing_data");
  assert.equal(checkCall({}, call("geocode"), answer({ results: [{ lat: 1, lon: 1 }] })), "ok");
  assert.equal(checkCall({}, call("route"), answer({ duration: "5 h" })), "unchecked");
  assert.equal(checkCall({}, call("weather_forecast"), { text: "not json", isError: false }), "unchecked");
});

test("at a moment the target comes from what the decision needed", () => {
  const target = targetOfNeed({ kind: "nearest", osm: "node/1" });
  assert.equal(checkCall(target, call("find_nearby_pois"), answer({ results: [{ osm: "node/1" }] })), "ok");
  assert.equal(checkCall(target, call("find_nearby_pois"), answer({ results: [{ osm: "node/2" }] })), "missing_data");
});

test("a decision stumbles when any of its calls does, and one city at a time is fine", () => {
  const need = { kind: "task", template: "arrival_weather", expected: arrival("2026-12-30T15:15") } as const;
  const used = (name: string, data: unknown) => ({ call: call(name), result: answer(data) });
  const hours = used("weather_forecast", { hourly: { time: ["2026-12-30T15:00"], temperature_2m: [9] } });
  const maximum = used("weather_forecast", { daily: { time: ["2026-12-30"], temperature_2m_max: [9] } });
  assert.equal(decisionStumbled(need, [hours]), false);
  assert.equal(decisionStumbled(need, [maximum]), true, "the day's maximum does not give the hour");
  assert.equal(decisionStumbled(need, [hours, maximum]), true);
  assert.equal(decisionStumbled(need, [used("route", { duration: "5 h" })]), false, "what code cannot judge is not blamed");
  assert.equal(decisionStumbled(need, [{ call: call("route"), result: failed("Input validation error: waypoints") }]), true);
});
