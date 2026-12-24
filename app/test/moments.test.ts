import assert from "node:assert/strict";
import { test } from "node:test";
import { asCard, blamesTheCall, callKey, cardSeat, chooser, loadMoments, stumbled } from "../src/moments.ts";
import type { Need, Seat, ToolCall } from "../src/types.ts";

const used = (args: Record<string, unknown>, data: unknown, isError = false) => ({
  call: { id: "", name: "x", arguments: args },
  result: { text: typeof data === "string" ? data : `warning first\n${JSON.stringify(data)}`, isError },
});

test("a place counts when any result is close to it", () => {
  const need: Need = { kind: "place", lat: 31.2, lon: 121.33 };
  assert.equal(stumbled(need, [used({}, { results: [{ lat: 0, lon: 0 }, { lat: 31.21, lon: 121.34 }] })]), false);
  assert.equal(stumbled(need, [used({}, { results: [{ lat: 0, lon: 0 }] })]), true);
  assert.equal(stumbled(need, [used({}, { results: [] })]), true);
  assert.equal(stumbled(need, [used({}, { results: [{ latitude: 31.21, longitude: 121.34 }] })]), false, "geocoding spells the names out");
});

test("the nearest one has to be in the list", () => {
  const need: Need = { kind: "nearest", osm: "node/1" };
  assert.equal(stumbled(need, [used({}, { results: [{ osm: "node/2" }, { osm: "node/1" }] })]), false);
  assert.equal(stumbled(need, [used({}, { results: [{ osm: "node/2" }] })]), true);
});

test("a forecast needs the right day for every place, without errors", () => {
  const need: Need = { kind: "forecast", date: "2026-12-31", places: [{ name: "A", lat: 1, lon: 1 }, { name: "B", lat: 5, lon: 5 }] };
  const day = (time: string) => ({ daily: { time: [time], temperature_2m_max: [9] } });
  const at = (latitude: number) => ({ latitude, longitude: latitude });
  assert.equal(stumbled(need, [used(at(1), day("2026-12-31")), used(at(5), day("2026-12-31"))]), false);
  assert.equal(stumbled(need, [used(at(1), day("2026-12-31"))]), true, "one place is missing");
  assert.equal(stumbled(need, [used(at(1), day("2026-12-31")), used(at(5), day("2026-12-24"))]), true, "today's weather");
  assert.equal(stumbled(need, [used(at(1), day("2026-12-31")), used(at(5), "Error: same number of elements", true)]), true);
});

test("argument order does not make another call", () => {
  assert.equal(callKey({ name: "x", arguments: { a: 1, b: 2 } }), callKey({ name: "x", arguments: { b: 2, a: 1 } }));
  assert.notEqual(callKey({ name: "x", arguments: { a: 1 } }), callKey({ name: "x", arguments: { a: 2 } }));
});

test("frozen moments end where the model had to decide", () => {
  for (const moment of loadMoments("pilot-2")) {
    assert.equal(moment.messages[0]!.role, "user");
    assert.notEqual(moment.messages.at(-1)!.role, "assistant", moment.id);
    assert.ok(moment.card.options.length >= 2, moment.id);
  }
});

test("an overloaded server is nobody's mistake", () => {
  assert.ok(blamesTheCall("Error: Invalid request parameters: Parameter 'start_date' and 'end_date' must have the same number of elements"));
  assert.ok(blamesTheCall("Input validation error: Invalid arguments for tool geocode"));
  assert.ok(!blamesTheCall("osm-mcp: all Overpass endpoints failed (1. https://z.overpass-api.de: HTTP 504)"));
  assert.ok(!blamesTheCall("Error: read ECONNRESET"));
  assert.ok(!blamesTheCall("Open-Meteo rate limit reached. Please retry later."));
});

test("the model's card says what the page says and its letter becomes the button's calls", async () => {
  const moment = loadMoments("pilot-2").find(({ id }) => id === "q02-forecast")!;
  const options = [...moment.card.options].reverse();
  const card = asCard(moment, options);
  const text = card.messages[0]!.text;
  for (const words of [moment.card.errand, moment.card.ask, ...moment.card.facts.flatMap(({ lines }) => lines), ...options.map(({ label }) => label), "Haría otra cosa"]) {
    assert.ok(text.includes(words), words);
  }
  assert.ok(!text.includes("Added"), "the notes give the answer away");
  assert.deepEqual((chooser(options).inputSchema.properties as any).opcion.enum, ["A", "B", "C", "D", "E"]);
  const picks = (...toolCalls: ToolCall[]) =>
    cardSeat({ occupant: "model", alias: "m", model: "m", provider: "x", decide: async () => ({ text: "", toolCalls }) } satisfies Seat, options).decide({ system: "", tools: [], messages: [] });
  const elegir = (given: Record<string, unknown>) => ({ id: "1", name: "elegir", arguments: given });
  const picked = await picks(elegir({ opcion: "A" }));
  assert.equal(picked.choice, options[0]!.id);
  assert.deepEqual(picked.toolCalls.map(({ arguments: given }) => given), options[0]!.calls.map(({ arguments: given }) => given));
  const other = await picks(elegir({ opcion: "E", otra: "llamar al hotel" }));
  assert.equal(other.choice, "other");
  assert.match(other.text, /llamar al hotel/);
  assert.equal((await picks()).choice, "unreadable");
  assert.equal((await picks(elegir({ opcion: "Z" }))).choice, "unreadable");
});
