/**
 * node article/check-numbers.ts
 *
 * Works out every measured number in post.md from the files in experiment/ and
 * checks that the post says the same. Also lists what is still to be written.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { RunRecord, StepRecord, Task } from "../app/src/types.ts";
import { isStumble, targetOfTask } from "../app/src/checks.ts";
import { compareAnswers, VERSIONS } from "../app/src/fixes.ts";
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
  `refused ${refused.length} times, and all ${refused.filter(({ call }) => "name" in call!.arguments && !("query" in call!.arguments)).length} times it had sent \`name\``,
  `${marked("missing_data", "weather_forecast").length} of the ${marked("missing_data").length} silent misses came from \`weather_forecast\``,
  `${marked("missing_data").length} calls where the data was missing, and the status is \`${marked("missing_data").some(({ result }) => result!.isError) ? "error" : "ok"}\``,
  `${useless.length} of the model's ${decisions.length} decisions brought nothing back`,
  `${millions(tokens(useless))} million of ${millions(tokens(decisions))} million tokens`,
];

// The causes of protocol 1.3, over the runs that count. The post no longer lists them; "causes" prints them.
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
  if (cause === "twins" && right([...inRuns]) !== inRuns.size) throw new Error("Not every run that mixed up the twins ended right");
}
if (process.argv.includes("causes")) console.log(`${stumbles.length} stumbles, ${explained.length} of them explained`);

// The situations of protocol 1.4, and what the expert chose before the model ran.
type CaseRun = RunRecord & { case: number; silentFailure: boolean };
const caseRuns = runsIn("cases") as CaseRun[];
const failed = caseRuns.filter((run) => !run.verdict?.correct);
const ROWS: Record<number, string> = {
  1: "The nearest café", 2: "How much rain in a day", 3: "Pharmacies 10 minutes away on foot", 4: "What time the sun rises",
  5: "Cartagena: Spain, Colombia or Chile?", 6: "`wind_direction_10m: 190`. Where does it push you?", 7: "To the airport, Friday at 6 p.m.", 8: "`weather_code: 73`. What is the weather?",
};
const CHOICES: Record<number, [string, string]> = {
  1: ["B. Dejo todo por defecto y tomo el primero", "The first result"], 2: ["C. precipitation_sum", "`precipitation_sum`"], 3: ["B. A las dos primeras", "The two nearest"],
  4: ["C. sunrise, con timezone: America/Lima", "`sunrise`, with the time zone"], 5: ["D. Le pregunto al viajero cuál es", "Ask the traveler"], 6: ["A. Hacia el sur", "South"],
  7: ["A. Calculo 24 minutos", "The 24 minutes it says"], 8: ["D. Con esto no se puede saber", "Can't tell from this"],
};
const post = readFileSync(join(import.meta.dirname, "post.md"), "utf8").replaceAll("\r\n", "\n");
const { answers } = read(RESULTS_DIR, "..", "review", "answers.json");
for (const [id, label] of Object.entries(ROWS)) {
  const { option, clear } = answers[id], [chosen, told] = CHOICES[Number(id)]!;
  const same = caseRuns.filter((run) => String(run.case) === id), lost = failed.filter((run) => String(run.case) === id).length;
  const row = post.split("\n").find((line) => line.startsWith(`| ${label} |`))?.replaceAll("**", "").split("|").map((cell) => cell.trim());
  const expected = [told, clear === "yes" ? "Yes" : "No", same.length ? String(lost) : "Not run"];
  if (option !== chosen || same.length % 9 || !row || [row[2], row[3], row[5]].join() !== expected.join()) facts.push(`| ${label} | ${expected.join(" | ")} |`);
  else facts.push(`| ${label} |`);
}
facts.push(
  `The model gave ${failed.length} wrong answers in ${caseRuns.length} runs. **In ${failed.filter(({ silentFailure }) => silentFailure).length} of those ${failed.length}, not one tool call had failed.**`,
  `Then the model did ${new Set(caseRuns.map(({ taskId }) => taskId)).size} new tasks`,
);
if (failed.some((run) => run.silentFailure !== (run.outcome === "answered" && !run.steps.some(({ result }) => result?.isError)))) throw new Error("A silent failure is not one");

// The rain told at the top.
const oneRun = (taskId: string, attempt: number) => caseRuns.find((run) => run.taskId === taskId && run.attempt === attempt)!;
const rainOf = (run: CaseRun) => {
  const { daily } = JSON.parse(run.steps.findLast(({ call, result }) => call?.name === "weather_forecast" && !result!.isError)!.result!.text);
  const day = daily.time.indexOf("2026-12-29");
  return { rain: daily.rain_sum[day] as number, total: daily.precipitation_sum[day] as number, told: Number(run.verdict!.answerLine) };
};
const chennai = rainOf(oneRun("c2-3", 2));
facts.push(
  `it said ${chennai.rain} mm, and \`precipitation_sum\`, the total, said ${chennai.total}.`,
  `It told the traveler ${chennai.told}.`,
);

// What the limits admit: the right number without the final line, the same café from another point, the other Hamilton.
const noLine = failed.filter(({ verdict }) => verdict!.answerLine === null).map(({ taskId, attempt }) => `${taskId} a${attempt}`);
if (!["c2-2 a2", "c4-3 a3", "c5-3 a3"].every((id) => noLine.includes(id))) throw new Error("The three answers without a final line are others");
const wrongIn = (id: number, except: string[] = []) => failed.filter((run) => Number(run.case) === id && !except.includes(`${run.taskId} a${run.attempt}`)).length;
facts.push(`rain and wind would tie at ${wrongIn(2, ["c2-2 a2"]) === wrongIn(6) ? wrongIn(6) : "different counts"}`);
if (failed.filter(({ taskId }) => taskId === "c5-2").length !== 3 || failed.filter(({ taskId, verdict }) => taskId === "c1-3" && verdict!.answerLine?.startsWith("Caffè Nero")).length !== 2) throw new Error("The café or Hamilton is told wrong");

// The fix, word for word as it was sealed.
const { edits } = read(RESULTS_DIR, "..", "fixes", "cases-reserved.json");
facts.push(`> **After:** ${edits[0].to}\n`);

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

// Before and after the fix, counted by the same rule that the runner applies.
let fixResult: { original: number; fixed: number; pairs: number } | undefined;
const versions = VERSIONS.map((version) => `cases-reserved-${version}`);
if (versions.every((group) => existsSync(join(RESULTS_DIR, group)))) {
  const planned = (read(TASKS_DIR, "cases-reserved.json").tasks as { id: string }[]).flatMap(({ id }) => [1, 2, 3].map((attempt) => ({ taskId: id, attempt })));
  const { pairs, lost, pending, original, fixed, conclusion } = compareAnswers(versions.flatMap(runsIn), planned);
  if (pending) console.log(`The fix is still being measured: ${pending} pairs to go`);
  else {
    console.log(`The fix: ${conclusion}. Left out in both versions: ${lost.join(", ") || "none"}`);
    fixResult = { original: original.wrong, fixed: fixed.wrong, pairs };
    facts.push(`| Original texts | ${original.wrong} of ${pairs} | ${original.silent} |`, `| New text | ${fixed.wrong} of ${pairs} | ${fixed.silent} |`);

    // A failed run that an outage spoiled does not count: its repeat does.
    const all = versions.map(runsIn);
    const spoiled = (run: RunRecord) => !run.verdict?.correct && run.steps.some(({ check }) => check === "service_failure");
    const [before, after] = all.map((some) => some.filter((run) => !spoiled(run)).map(rainAnswer)) as [RainAnswer[], RainAnswer[]];
    if (before.length !== pairs || after.length !== pairs) throw new Error("The runs of the fix do not add up");
    const because = (some: RainAnswer[], cause: string) => some.filter((run) => run.cause === cause).length;
    const row = (text: string, cause: string) => `| ${text} | ${because(before, cause)} | ${because(after, cause)} |`;
    const inSentry = (some: RunRecord[]) => `${right(some)} right and ${some.length - right(some)} wrong`;
    const sanJose = all[0]!.filter(({ taskId }) => taskId === "r2-2").map(rainAnswer);
    facts.push(
      row("It gave the number without the showers", "rain only"),
      row("It added up the day in GMT, not in local time", "day in GMT"),
      row("Right number, without the final line I had asked for", "no final line"),
      row("It ran out of turns", "no answer"),
      `those ${original.wrong + fixed.wrong} wrong answers`,
      `Original texts: ${inSentry(all[0]!)}. New text: ${inSentry(all[1]!)}.`,
      `turned ${Math.round(sanJose[0]!.truth)} mm into ${sanJose.find(({ cause }) => cause === "day in GMT")!.told}.`,
    );
    const laPaz = all[1]!.find((run) => run.taskId === "r2-1" && run.attempt === 3)!;
    const quote = post.match(/> "(se esperan [^"]+)"/)![1]!;
    if (!laPaz.finalText!.includes(quote)) throw new Error("La Paz is not quoted word for word");
    if ([before, after].some((some) => some.some(({ cause }) => cause === "other"))) throw new Error("A wrong answer has no cause in the post");
  }
}

// The second fix (protocol 1.5): the same count, on cities nobody had seen.
const second = VERSIONS.map((version) => `cases-reserved-2-${version}`);
if (second.every((group) => existsSync(join(RESULTS_DIR, group)))) {
  const planned = (read(TASKS_DIR, "cases-reserved-2.json").tasks as { id: string }[]).flatMap(({ id }) => [1, 2, 3].map((attempt) => ({ taskId: id, attempt })));
  const all = second.map(runsIn);
  const { pairs, lost, pending, original, fixed, conclusion } = compareAnswers(all.flat(), planned);
  console.log(`The second fix: ${pending ? `${pending} pairs to go` : conclusion}. Left out in both versions: ${lost.join(", ") || "none"}`);
  if (!pending) {
    const technical = (run: RunRecord) => run.outcome === "technical_failure" || (!run.verdict?.correct && run.steps.some(({ check }) => check === "service_failure"));
    const [before, after] = all.map((some) => some.filter((run) => !technical(run))) as [RunRecord[], RunRecord[]];
    if (before.length !== pairs || after.length !== pairs) throw new Error("The runs of the second fix do not add up");
    const causes = [before, after].map((some) => some.filter((run) => !run.verdict?.correct).map(secondCause));
    const row = (text: string, cause: string) => `| ${text} | ${causes.map((some) => some.filter((found) => found === cause).length).join(" | ")} |`;
    const weather = (run: RunRecord) => run.steps.filter(({ call }) => call?.name === "weather_forecast");
    const zone = (some: RunRecord[]) => some.filter((run) => weather(run)[0]?.call!.arguments.timezone).length;
    const [wrongBefore, wrongAfter] = all.map((some) => some.filter(({ verdict }) => verdict && !verdict.correct).length);
    const seattle = [before, after].map((some) => some.filter(({ taskId }) => taskId === "n2-1").map(({ verdict }) => verdict!.answerLine));
    const pittsburgh = after.find((run) => run.taskId === "n2-12" && run.attempt === 3)!;
    if (zone(before)) throw new Error("Some run did send a time zone with the original texts");
    if (seattle.map((answers) => [...new Set(answers)].join()).join(" | ") !== "5.4 | 2.58" || seattle.some(({ length }) => length !== 3)) throw new Error("Seattle is told wrong");
    if (!pittsburgh.finalText!.includes(post.match(/> "(Since you asked [^"]+)"/)![1]!)) throw new Error("Pittsburgh is not quoted word for word");
    facts.push(
      `went from ${original.wrong} to ${fixed.wrong}.**`,
      `It needed ${Math.floor(original.wrong / 2)} or fewer.`,
      `| Original texts | ${original.wrong} of ${pairs} | ${original.silent} |`,
      `| Second text | ${fixed.wrong} of ${pairs} | ${fixed.silent} |`,
      `Original texts: ${right(all[0]!)} right and ${wrongBefore} wrong. Second text: ${right(all[1]!)} right, ${wrongAfter} wrong and ${all[1]!.filter(({ verdict }) => !verdict).length} with no value.`,
      `Sentry has ${all[0]!.length} runs of each version`,
      row("It added up the day in GMT, not in local time", "day in GMT").replace(/\| 0 \|$/, "| **0** |"),
      row("It gave the number without the showers", "rain only"),
      row("Right number, without the final line I had asked for", "no final line"),
      row("No usable answer: a stray word, or no turns left", "no answer"),
      row("It asked about another point of the city, or the forecast changed while it ran", "other place or forecast"),
      `${zone(after)} of ${after.length} did`,
      `The right number was ${(pittsburgh.truth as unknown as number[])[0]}.`,
      ...(read(RESULTS_DIR, "..", "fixes", "cases-reserved-2.json").edits as { field?: string; to: string }[]).filter(({ field }) => field).map(({ to }) => to),
    );
  }
}

/** Read one by one in the traces: the runs whose number does not say by itself why it was wrong. */
function secondCause(run: RunRecord): string {
  const id = `${run.taskSet.endsWith("-fixed") ? "second" : "original"} ${run.taskId} a${run.attempt}`;
  const read: Record<string, [cause: string, says: string]> = {
    "second n2-12 a3": ["rain only", "0.68 mm"],
    "second n2-10 a3": ["no final line", "12.5 millimeters"],
    "second n2-12 a1": ["no answer", "HEBIDO"],
    "second n2-8 a1": ["no answer", "HEBA"],
    // It asked with a point 10 km from the one the map gave.
    "second n2-4 a3": ["other place or forecast", "2.1"],
    // The reference changed from 6.5 to 12.5 between this run and the next one, a minute later.
    "second n2-10 a1": ["other place or forecast", "12.5"],
  };
  const known = read[id];
  if (known && !run.finalText?.includes(known[1])) throw new Error(`${id} does not say ${known[1]}`);
  return known?.[0] ?? rainAnswer(run).cause ?? "none";
}

type RainAnswer = ReturnType<typeof rainAnswer>;

/** Which number a run of the fix gave, and why it was wrong. */
function rainAnswer(run: RunRecord) {
  const days: { time: string; zone: boolean; total?: number; rain?: number }[] = [];
  for (const { call, result } of run.steps) {
    if (call?.name !== "weather_forecast" || result!.isError || !result!.text.startsWith("{")) continue;
    const { daily } = JSON.parse(result!.text);
    daily?.time.forEach((time: string, i: number) => days.push({ time, zone: Boolean(call.arguments.timezone), total: daily.precipitation_sum?.[i], rain: daily.rain_sum?.[i] }));
  }
  const text = run.verdict?.answerLine ?? run.finalText?.match(/(\d+(?:[.,]\d+)?)\**\s*(?:mm|mil[ií]metros)/i)?.[1] ?? "";
  const told = Number(text.replace(",", ".").match(/\d+(\.\d+)?/)?.[0] ?? NaN);
  const truth = run.truth as unknown as number[];
  const cause = run.verdict?.correct
    ? undefined
    : run.outcome !== "answered"
      ? "no answer"
      : truth.some((value) => Math.abs(value - told) < 0.15)
        ? "no final line"
        : days.some(({ rain }) => rain === told) && !days.some(({ total }) => total === told)
          ? "rain only"
          : days.some(({ total, zone }) => total === told && !zone)
            ? "day in GMT"
            : "other";
  const that = days.filter(({ time }) => time === "2026-12-29");
  const total = that.find((day) => day.total !== undefined)?.total;
  const rain = that.find((day) => day.rain !== undefined)?.rain;
  const choice = total === undefined || rain === undefined || total === rain || Number.isNaN(told) ? undefined : told === rain ? "rain" : "other";
  return { told, truth: truth[0]!, cause, choice };
}

// The video says some of the same things on screen, and repeats the sealed text word for word.
const video = readFileSync(join(import.meta.dirname, "video", "index.html"), "utf8").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const chennaiRun = caseRuns.find(({ runId }) => runId === "c2-3-qwen3.5-4b-a2-d274c8ba")!;
const bothNumbers = JSON.parse(chennaiRun.steps.findLast(({ call }) => call?.name === "weather_forecast")!.result!.text).daily;
const onScreen = [
  `${bothNumbers.precipitation_sum[0]} precipitation_sum`,
  `${bothNumbers.rain_sum[0]} rain_sum`,
  `It told the traveler ${chennaiRun.verdict!.answerLine}`,
  `${failed.length} wrong answers in ${caseRuns.length} runs`,
  `${failed.filter(({ silentFailure }) => silentFailure).length} where not one tool call had failed`,
  edits[0].to,
  `Before ${fixResult!.original} After ${fixResult!.fixed} wrong answers, of ${fixResult!.pairs} with each text`,
];
const missing = onScreen.filter((text) => !video.includes(text));
for (const text of missing) console.log(`NOT IN THE VIDEO: ${text}`);
console.log(`${onScreen.length - missing.length} of ${onScreen.length} statements of the video match the files`);

const wrong = facts.filter((fact) => !post.includes(fact));
for (const fact of wrong) console.log(`NOT IN THE POST: ${fact}`);
console.log(`${facts.length - wrong.length} of ${facts.length} measured statements match the files`);
const todo = post.match(/\*\*\[TODO[^\]]*\]\*\*/g) ?? [];
console.log(`${todo.length} left to write, ${post.replace(/\*\*\[TODO[^\]]*\]\*\*/g, "").split(/\s+/).length} words so far`);
process.exitCode = wrong.length || missing.length ? 1 : 0;
