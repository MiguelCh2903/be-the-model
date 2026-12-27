import assert from "node:assert/strict";
import { test } from "node:test";
import { compare, compareAnswers, fixedToolbox, isTechnical, taskFor, type Fix } from "../src/fixes.ts";
import type { RunRecord, Task, ToolCheck } from "../src/types.ts";

const toolbox = () => ({
  definitions: [
    { name: "weather", description: "Weather. One day.", inputSchema: { type: "object", properties: { start: { type: "string", description: "A date." }, bare: { type: "string" } } } },
    { name: "map", description: "A map.", inputSchema: { type: "object" } },
  ],
  call: async () => ({ text: "", isError: false }),
  close: async () => {},
});
const fix = (change: Partial<Fix>): Fix => ({ why: "people stumbled too", tool: "weather", ...change });
const description = (tool: { inputSchema: Record<string, any> }, field: string) => tool.inputSchema.properties[field].description;

test("a fix changes the texts it names and nothing else", () => {
  const before = toolbox();
  const { definitions } = fixedToolbox(before, fix({ edits: [
    { tool: "weather", from: "One day.", to: "Costs $& a day." },
    { tool: "weather", field: "start", from: "A date.", to: "A date, with an end." },
    { tool: "weather", field: "bare", from: "", to: "New." },
  ] }));
  assert.equal(definitions[0]!.description, "Weather. Costs $& a day.");
  assert.equal(description(definitions[0]!, "start"), "A date, with an end.");
  assert.equal(description(definitions[0]!, "bare"), "New.");
  assert.deepEqual(definitions[1], before.definitions[1]);
  assert.deepEqual(before.definitions, toolbox().definitions, "the original version keeps its texts");
});

test("a fix that would not change what the model reads is refused", () => {
  const refused = (change: Partial<Fix>, why: RegExp) => assert.throws(() => fixedToolbox(toolbox(), fix(change)), why);
  refused({ edits: [{ tool: "weather", from: "Two days.", to: "x" }] }, /must appear once/);
  refused({ edits: [{ tool: "weather", field: "start", from: "", to: "x" }] }, /must appear once/);
  refused({ edits: [{ tool: "weather", field: "end", from: "", to: "x" }] }, /There is no weather\.end/);
  refused({ edits: [{ tool: "map", from: "A map.", to: "A map." }] }, /changes nothing/);
  refused({}, /one change at a time/);
  refused({ instruction: "Look twice.", edits: [{ tool: "map", from: "A map.", to: "Maps." }] }, /one change at a time/);
  refused({ tool: "wether", instruction: "Look twice." }, /no tool named wether/);
});

test("an instruction reaches only the fixed version", () => {
  const task = { id: "r01", set: "reserved", template: "", prompt: "Go.", expected: {} } as unknown as Task;
  const change = fix({ instruction: "Look twice." });
  assert.deepEqual([taskFor(task, "original", change), taskFor(task, "fixed", change)].map(({ set, prompt }) => [set, prompt]), [
    ["reserved-original", "Go."],
    ["reserved-fixed", "Go.\n\nLook twice."],
  ]);
});

const run = (taskId: string, version: string, check: ToolCheck, correct = true, tool = "weather") =>
  ({ taskId, attempt: 1, taskSet: `reserved-${version}`, outcome: "answered", verdict: { correct }, steps: [{ type: "tool", call: { name: tool }, check }] }) as unknown as RunRecord;
const plan = (count: number) => Array.from({ length: count }, (_, i) => ({ taskId: `r${i}`, attempt: 1 }));
/** How many of ten runs stumble, and how many are right, with each version. */
const ten = (original: [number, number], fixed: [number, number]) =>
  compare(plan(10).flatMap(({ taskId }, i) => [
    run(taskId, "original", i < original[0] ? "missing_data" : "ok", i < original[1]),
    run(taskId, "fixed", i < fixed[0] ? "rejected_call" : "ok", i < fixed[1]),
  ]), { tool: "weather" }, plan(10)).conclusion;

test("the fix worked if stumbles halve and right answers drop by two at most", () => {
  assert.equal(ten([6, 9], [3, 7]), "worked");
  assert.equal(ten([6, 9], [4, 9]), "did not work");
  assert.equal(ten([6, 9], [0, 6]), "did not work");
  assert.equal(ten([5, 9], [3, 9]), "did not work", "three is more than half of five");
  assert.equal(ten([4, 9], [2, 9]), "worked");
  assert.equal(ten([3, 9], [0, 9]), "cannot conclude");
});

test("only stumbles with the fixed tool count, once per run", () => {
  const other = run("r0", "original", "missing_data", true, "map");
  const twice = run("r1", "original", "missing_data");
  twice.steps.push(twice.steps[0]!);
  const { original } = compare([other, run("r0", "fixed", "ok"), twice, run("r1", "fixed", "ok")], { tool: "weather" }, plan(2));
  assert.equal(original.stumbled, 1);
});

test("a service that was down is not blamed on the decision", () => {
  assert.equal(isTechnical(run("r0", "fixed", "service_failure", false)), true);
  assert.equal(isTechnical(run("r0", "fixed", "service_failure", true)), false);
  assert.equal(isTechnical(run("r0", "fixed", "missing_data", false)), false);
});

test("a technical failure is repeated once, and then neither version counts", () => {
  const down = () => run("r0", "fixed", "service_failure", false);
  const [good, mate] = [run("r1", "original", "ok"), run("r1", "fixed", "ok")];
  const original = run("r0", "original", "missing_data");
  assert.deepEqual([compare([original, down(), good, mate], { tool: "weather" }, plan(2))].map(({ pending, conclusion }) => [pending, conclusion]), [[1, "unfinished"]]);
  assert.equal(compare([original, down(), run("r0", "fixed", "ok"), good, mate], { tool: "weather" }, plan(2)).pairs, 2);
  const twice = compare([original, down(), down(), good, mate], { tool: "weather" }, plan(2));
  assert.deepEqual([twice.pairs, twice.lost, twice.pending, twice.original.stumbled], [1, ["r0 a1"], 0, 0]);
});

test("the fix of protocol 1.4 worked if wrong answers halve", () => {
  const answers = (original: number, fixed: number) =>
    compareAnswers(plan(10).flatMap(({ taskId }, i) => [run(taskId, "original", "ok", i >= original), run(taskId, "fixed", "ok", i >= fixed)]), plan(10)).conclusion;
  assert.equal(answers(8, 4), "worked");
  assert.equal(answers(8, 5), "did not work");
  assert.equal(answers(3, 0), "cannot conclude");
  assert.equal(compareAnswers([run("r0", "original", "ok", false)], plan(1)).conclusion, "unfinished");
});
