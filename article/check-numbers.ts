/**
 * node article/check-numbers.ts
 *
 * Works out every measured number in post.md from the files in experiment/ and
 * checks that the post says the same. Also lists what is still to be written.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { RunRecord, StepRecord, Task } from "../app/src/types.ts";
import { isStumble, targetOfTask } from "../app/src/checks.ts";
import { RESULTS_DIR, TASKS_DIR } from "../app/src/paths.ts";

const read = (...path: string[]) => JSON.parse(readFileSync(join(...path), "utf8"));
const runsIn = (group: string): RunRecord[] => {
  const dir = join(RESULTS_DIR, group, "qwen3.5-4b");
  return readdirSync(dir).map((file) => read(dir, file));
};
const median = (values: number[]) => {
  const sorted = values.toSorted((a, b) => a - b);
  const half = sorted.length / 2;
  return sorted.length % 2 ? sorted[Math.floor(half)]! : (sorted[half - 1]! + sorted[half]!) / 2;
};
const thousands = (value: number) => Math.round(value).toLocaleString("en-US");
const millions = (value: number) => (value / 1e6).toFixed(2);

const runs = runsIn("main");
// An outage spoiled four runs; the repeat of each one is what counts for right answers.
const counted = [...Map.groupBy(runs, ({ taskId, attempt }) => `${taskId} ${attempt}`).values()].map((same) => same.toSorted((a, b) => (a.startedAt < b.startedAt ? 1 : -1))[0]!);
const right = (some: RunRecord[]) => some.filter((run) => run.verdict?.correct).length;
const stumbledRuns = counted.filter((run) => run.steps.some(({ check }) => isStumble(check)));

const calls = runs.flatMap((run) => run.steps.filter((step) => step.type === "tool"));
const marked = (check: string, tool?: string) => calls.filter((step) => step.check === check && (!tool || step.call!.name === tool));
const refused = marked("rejected_call", "geocode");
const decisions = runs.flatMap((run) => run.steps.flatMap((step, i) => (step.type === "decision" ? [{ step, brought: callsAfter(run.steps, i) }] : [])));
const useless = decisions.filter(({ brought }) => brought.length && brought.every(({ check }) => isStumble(check)));
const tokens = (some: typeof decisions) => some.reduce((sum, { step }) => sum + step.decision!.usage!.inputTokens + step.decision!.usage!.outputTokens, 0);

function callsAfter(steps: StepRecord[], decision: number): StepRecord[] {
  const next = steps.findIndex((step, i) => i > decision && step.type === "decision");
  return steps.slice(decision + 1, next < 0 ? undefined : next);
}

/** Every measured statement, as the post writes it. */
const facts: string[] = [
  `kept all ${runs.length}.`,
  `| Median run | ${Math.round(median(runs.map((run) => (Date.parse(run.endedAt) - Date.parse(run.startedAt)) / 1000)))} s |`,
  `| Model decisions per run, median | ${median(runs.map((run) => run.steps.filter(({ type }) => type === "decision").length))} |`,
  `| Median decision | ${(median(decisions.map(({ step }) => step.ms)) / 1000).toFixed(1)} s |`,
  `| Tokens per run, median | ${thousands(median(runs.map((run) => run.usage!.inputTokens)))} in, ${thousands(median(runs.map((run) => run.usage!.outputTokens)))} out |`,
  `| Right answers | ${right(counted)} of ${counted.length}, counting the repeats |`,
  `**${stumbledRuns.length} of those ${counted.length} runs stumbled at least once, and ${right(stumbledRuns)} of them still ended with the right answer.**`,
  `Sentry has ${calls.length} tool calls from the ${runs.length} runs:`,
  `| \`ok\` | ${marked("ok").length} | No |`,
  `| \`rejected_call\` | ${marked("rejected_call").length} | Yes |`,
  `| \`unchecked\`: code cannot judge it | ${marked("unchecked").length} | No |`,
  `| **\`missing_data\`** | **${marked("missing_data").length}** | **No** |`,
  `| \`service_failure\` | ${marked("service_failure").length} | Yes |`,
  `refused ${refused.length} times, and all ${refused.filter(({ call }) => "name" in call!.arguments && !("query" in call!.arguments)).length} times it had sent \`name\``,
  `${marked("missing_data", "weather_forecast").length} of the ${marked("missing_data").length} silent misses came from \`weather_forecast\``,
  `${marked("missing_data").length} calls where the data was missing, and the status is \`${marked("missing_data").some(({ result }) => result!.isError) ? "error" : "ok"}\``,
  `${useless.length} of the model's ${decisions.length} decisions brought nothing back`,
  `${millions(tokens(useless))} million of ${millions(tokens(decisions))} million tokens`,
];

// The causes the expert reviews (protocol 1.3), over the runs that count.
const tasks = Object.fromEntries((read(TASKS_DIR, "main.json").tasks as Task[]).map((task) => [task.id, task]));
const CAUSES = {
  twins: "Filled in one tool with the other's field",
  reach: "Asked for days or hours that did not reach the date",
  data: "Did not say which data to return, or asked by day and needed an hour",
  pairs: "Gave a start without an end, or mixed dates with days or hours",
  text: "Searched for a text that finds nothing",
  format: "Put a time in a date field",
  radius: "Searched too close, or past the limit",
};
function causeOf(run: RunRecord, { call, check, result }: StepRecord): keyof typeof CAUSES | undefined {
  const { name } = call!, { text } = result!;
  if (name === "find_nearby_pois") return "radius";
  if (name === "geocode" || name === "geocoding") return check === "rejected_call" ? "twins" : "text";
  if (name !== "weather_forecast") return undefined;
  if (check === "rejected_call") return /same number of elements|mutually exclusive/.test(text) ? "pairs" : /YYYY-MM-DD/.test(text) ? "format" : undefined;
  const given = JSON.parse(text), wanted = targetOfTask(tasks[run.taskId]!).per === "hour" ? given.hourly : given.daily;
  return wanted?.time?.length ? "reach" : "data";
}
const stumbles = counted.flatMap((run) => run.steps.filter(({ check }) => isStumble(check)).map((step) => ({ run, tool: step.call!.name, cause: causeOf(run, step) })));
const explained = stumbles.filter(({ cause }) => cause);
for (const [cause, label] of Object.entries(CAUSES)) {
  const found = stumbles.filter((stumble) => stumble.cause === cause);
  const inRuns = new Set(found.map(({ run }) => run));
  if (process.argv.includes("causes")) console.log(`${cause}: ${found.length} stumbles, ${inRuns.size} runs, ${inRuns.size - right([...inRuns])} of them wrong`);
  facts.push(`| ${label} | ${[...new Set(found.map(({ tool }) => `\`${tool}\``))].sort().join(", ")} | ${found.length} | ${inRuns.size} |`);
}
const wrongRuns = counted.filter((run) => !run.verdict?.correct);
const withWeather = wrongRuns.filter((run) => stumbles.some((stumble) => stumble.run === run && stumble.tool === "weather_forecast"));
facts.push(`${stumbles.length} stumbles`, `explain ${explained.length} of them`, `${withWeather.length} of the ${wrongRuns.length} runs that ended wrong`);

// The decision at the top: m09, repeated with everything the model had seen.
const repeats = runsIn("main-moments").filter((run) => run.momentId === "m09-3-a1" && run.view === "context" && run.stumbled !== null);
facts.push(`repeat this decision ${repeats.length} times`, `It got it wrong ${repeats.filter((run) => run.stumbled).length} times.`);

// The pharmacy that was not the nearest: m03, attempt 4.
const pharmacy = runs.find((run) => run.taskId === "m03" && run.attempt === 4)!;
const search = pharmacy.steps.findLast(({ call }) => call?.name === "find_nearby_pois")!;
const { expected } = (read(TASKS_DIR, "main.json").tasks as Task[]).find(({ id }) => id === "m03")!;
if (expected.kind !== "nearest_poi") throw new Error("m03 is not about the nearest pharmacy");
facts.push(
  `with \`limit: ${search.call!.arguments.limit}\``,
  `a pharmacy ${search.result!.text.match(/"distance": "([^"]+)"/)![1]} away, with status ok`,
  `a ${pharmacy.verdict!.answerLine!.match(/(\d+)$/)![1]}-minute walk`,
  `a pharmacy ${Math.round(Math.min(...expected.accepted.map(({ metres }) => metres)))} m away`,
);

// The trace in the second screenshot: m09, attempt 1.
const ufa = runs.find((run) => run.taskId === "m09" && run.attempt === 1)!;
const [first, ...later] = ufa.steps.filter(({ call }) => call?.name === "weather_forecast");
const hours: string[] = JSON.parse(first!.result!.text).hourly.time;
const december = (time: string) => `December ${Number(time.slice(8, 10))}`;
if (first!.check !== "missing_data" || later.some(({ check }) => check !== "rejected_call") || ufa.outcome !== "out_of_steps") throw new Error("m09 a1 is not the run the post tells");
facts.push(
  `came back with ${hours.length} hours, from ${december(hours[0]!)} to ${december(hours.at(-1)!)}, and no error`,
  `asked for the weather ${later.length} more times, was refused every time, and used up its ${ufa.steps.filter(({ type }) => type === "decision").length} turns without an answer`,
);

const post = readFileSync(join(import.meta.dirname, "post.md"), "utf8").replaceAll("\r\n", "\n");
const wrong = facts.filter((fact) => !post.includes(fact));
for (const fact of wrong) console.log(`NOT IN THE POST: ${fact}`);
console.log(`${facts.length - wrong.length} of ${facts.length} measured statements match the files`);
const todo = post.match(/\*\*\[TODO[^\]]*\]\*\*/g) ?? [];
console.log(`${todo.length} left to write, ${post.replace(/\*\*\[TODO[^\]]*\]\*\*/g, "").split(/\s+/).length} words so far`);
process.exitCode = wrong.length ? 1 : 0;
