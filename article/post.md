---
title: "I Fixed One Tool Description. Wrong Answers Went From 8 to 17."
published: false
description: "A travel agent, its Sentry traces, and two attempts at explaining one tool to it."
tags: devchallenge, sentrychallenge, ai
---

*This is a submission for the [Sentry Agent Tracing Challenge](https://dev.to/challenges/sentry-2026-12-02)*

**Your turn first.** On December 29 you will walk around Chennai, India, and you want to know how much rain to expect that day. Among its fields, the weather tool offers these four, and it explains none of them:

> `rain_sum` · `showers_sum` · `precipitation_sum` · `precipitation_hours`

Which one do you ask for?

`rain_sum` looks right, but it leaves out the showers, the short bursts of rain. For that day it said 4.6 mm, and `precipitation_sum`, the total, said 10.5.

My agent got both numbers in one call. It told the traveler 4.6.

[![Sentry trace of one run. On the left, the decisions and tool calls; on the right, the output of weather_forecast, with precipitation_sum 10.5 and rain_sum 4.6.](../evidence/2026-12-27-chennai-both-numbers.png)](../evidence/2026-12-27-chennai-both-numbers.png)
*That run in Sentry. The selected call returned both numbers. Top right: Issues 0. Click any screenshot to see it in full size.*

So I sat in its chair: I read what the tools had told it, chose what I would do, and marked whether the text was clear. **If I can't tell what a tool is asking for, why would the model?**

The rain text was not clear to me, so it got two fixes, each measured on cities nobody had looked at:

- **The first one made it worse:** 8 wrong answers of 36 before, 17 after.
- **The second one, written from the traces of the first, went from 21 to 14.** I had asked for half, so by my own rule it did not work either. But one of the two mistakes behind those answers was gone: 11 before, 0 after.

## What I Built

A travel assistant that answers with real map and weather data, and a way to review its failures by making the same choices it makes.

- **The model:** `qwen3.5:4b`, open weights, running in Ollama on a laptop with an 8 GB GPU.
- **The harness:** a small Node.js loop. It builds the context, asks for a decision, runs the tool and repeats.
- **The tools:** 12 tools from two public MCP servers, [osm-mcp](https://github.com/ni-c/osm-mcp) and [open-meteo-mcp](https://github.com/cmer81/open-meteo-mcp). I did not write them, and I planted no failures in them.

The review: find where runs go wrong in Sentry, make the same choices myself, let the model do them, then change the text of one tool and measure it on new tasks. My own choices tell me where to look first:

| Can I tell what to do? | What to look at first |
|---|---|
| No | The tool's text |
| Yes, but what I chose fails | The tool's text: it misleads |
| Yes, and it works | The agent's instructions, or the model |

## Demo

Under two minutes, no sound, with captions: a wrong answer with no error in Sentry, my own choice, and the runs before and after the first fix. It was made before the second one.

{% embed https://www.youtube.com/watch?v=9_oTL59xN10 %}

## Code

{% github MiguelCh2903/be-the-model no-readme %}

It has the raw result of every run, the rules I froze before running, and a script that works out the figures in this post again. The working notes are in Spanish.

## How I Traced My Agent with Sentry

I used `@sentry/node` 11 and created the spans by hand, inside the loop:

```text
invoke_agent Travel Assistant
├── chat qwen3.5:4b
├── execute_tool weather_forecast
└── ...
```

Sentry cannot know on its own that a weather report is for the wrong day. My tasks have answers that code can work out, so my code adds that to the spans:

```ts
// On each tool call: did it bring back what the task needed?
span.setAttribute("tool.check", step.check);

// On the whole run: was the answer right, and did anything warn us?
agent.setAttributes({
  "task.case": task.case,
  "task.correct": verdict.correct,
  "task.silent_failure": answered && !verdict.correct && errors === 0,
});
```

With that, one query finds every wrong answer where no tool call had failed:

```text
span.op:gen_ai.invoke_agent tags[task.silent_failure,boolean]:true
```

Each run is one conversation, so its id and `decision.number` lead to the exact decision to go and read.

## What the Traces Showed

### 1. How it performs

I started with 12 tasks, 5 attempts each. A map server went down during four runs, so I repeated those once and kept all 64.

| | |
|---|---|
| Median run | 47 s |
| Model decisions per run, median | 7 |
| Median decision | 3.7 s |
| Tokens per run, median | 85,663 in, 2,556 out |
| Cost | No API bill. Sentry leaves the cost empty for this local model |
| Right answers | 51 of 60, counting the repeats |

### 2. What went wrong: 89 calls came back without the data, and no error

**54 of those 60 runs stumbled at least once, and 45 of them still ended with the right answer.** A stumble is a call that was refused, or that came back without what the task needed. Sentry has 751 tool calls from the 64 runs:

[![Sentry table of 751 tool calls grouped by tool.check and span.status. The missing_data row shows status ok and 89 calls.](../evidence/2026-12-25-tool-calls-by-check-and-status.png)](../evidence/2026-12-25-tool-calls-by-check-and-status.png)
*Every tool call, by my mark and by Sentry's own status. The fourth row is the one to look at: 89 calls where the data was missing, and the status is `ok`.*

**The most frequent error did no harm to the answers.** Two tools have almost the same name: `geocode` takes `query`, and `geocoding` takes `name`. The agent got `geocode` refused 149 times, and all 149 times it had sent `name`. Every one of those runs still ended right.

**The missing data gave no warning.** 67 of the 89 silent misses came from `weather_forecast`. For example, the agent asks for December 30, gets today, and the status is `ok`.

So I stopped counting errors and looked for places where a tool answers, looks fine and misleads.

### 3. I made the same choices as the model

My coding assistant read the texts of the tools and called them with every option. I asked it for situations that were all different, and I answered eight of them. Then the model did 21 new tasks built on seven of them, 3 attempts each:

| The situation | What I chose | Clear to me? | Did it work? | Model wrong, of 9 |
|---|---|---|---|---|
| How much rain in a day | `precipitation_sum` | **No** | Yes | **6** |
| `wind_direction_10m: 190`. Where does it push you? | South | Yes | **No.** That is where it comes from | 5 |
| The nearest café | The first result | Yes | **No.** There was a closer one | 4 |
| Cartagena: Spain, Colombia or Chile? | Ask the traveler | Yes | Yes, if you can ask | 4 |
| `weather_code: 73`. What is the weather? | Can't tell from this | **No** | Yes. The table is missing | 4 |
| Pharmacies 10 minutes away on foot | The two nearest | Yes | **No.** The distances are in a straight line | 3 |
| What time the sun rises | `sunrise`, with the time zone | Yes | Yes | 1 |
| To the airport, Friday at 6 p.m. | The 24 minutes it says | Yes | Code can't check it. Nothing says whether it counts traffic | Not run |

The model gave 27 wrong answers in 63 runs. **In 22 of those 27, not one tool call had failed.** An error dashboard would not have shown them.

[![Sentry table of 27 wrong runs grouped by task.template and task.silent_failure. Seven situations; 22 runs show true and 5 show false.](../evidence/2026-12-27-wrong-answers-by-case.png)](../evidence/2026-12-27-wrong-answers-by-case.png)
*The 27 wrong answers in Sentry, by situation. The rows where `task.silent_failure` is `true` add up to 22.*

I got three of them wrong too: the wind, the café and the pharmacies. All three times I had said the text was clear. If I had only reviewed the texts that looked unclear, I would have missed them.

### 4. The first fix: 8 wrong answers before, 17 after

I wrote the rule before the model ran: fix the tool of the situation with the most wrong answers, among those whose text I did not understand or that misled me. That was the rain. The wrong answers had to drop to half or less, on 12 new cities, 3 runs each with the old and the new text.

I had not written down what was missing in that text, so my assistant proposed the fix and I approved it. The field that lists the variables, `daily`, had no description at all. We added the definitions from the [Open-Meteo documentation](https://open-meteo.com/en/docs):

> **After:** precipitation_sum: sum of daily precipitation (including rain, showers and snowfall), in mm. rain_sum: sum of daily rain, in mm. showers_sum: sum of daily showers, in mm. snowfall_sum: sum of daily snowfall, in cm. precipitation_hours: the number of hours with rain.

| | Wrong answers | Wrong, and no tool call had failed |
|---|---|---|
| Original texts | 8 of 36 | 6 |
| New text | 17 of 36 | 12 |

[![Sentry table of the runs grouped by task.set and task.correct. Original texts: 28 right and 8 wrong. New text: 19 right and 19 wrong.](../evidence/2026-12-27-fix-before-after.png)](../evidence/2026-12-27-fix-before-after.png)
*The same comparison in Sentry. It counts 19 wrong with the new text because it includes two runs that a service outage spoiled. I repeated each one once, as the rules said.*

The traces of those 25 wrong answers say why:

| Why it was wrong | Original texts | New text |
|---|---|---|
| It gave the number without the showers | 4 | 8 |
| It added up the day in GMT, not in local time | 3 | 5 |
| Right number, without the final line I had asked for | 0 | 3 |
| It ran out of turns | 1 | 1 |

One run in La Paz, Bolivia, had read the new text, and it wrote:

> "se esperan **20 mm** de lluvia durante todo el día. (La precipitación total sería de 34.9 mm que incluye también posible nieve)"

In English: 20 mm of rain are expected, and the total would be 34.9 mm, which also includes possible snow. It used the definition as a reason to discard the right number. The definitions were correct, but none of them says that `rain_sum` leaves out the showers.

The second mistake was in the same tool, and my change did not touch it. In San Jose, California, adding up the day in GMT turned 38 mm into 12.9.

### 5. The second fix: 21 wrong answers before, 14 after

My assistant read those traces and wrote a second text for the same tool. The [Open-Meteo documentation](https://open-meteo.com/en/docs) says that `timezone` is required with daily data, and the tool did not pass that on either. This text says three things the first one did not: what `rain_sum` leaves out, which field to use, and that the time zone has to be sent.

> **`daily`:** Always together with timezone: "auto". precipitation_sum: all the rain of the day, showers included, plus any snow, in mm. Use this one for how much rain to expect. rain_sum: only part of the rain, because it leaves out the showers. showers_sum: only the showers. precipitation_hours: the number of hours with rain.
>
> **`timezone`:** Required with daily: send "auto". Without it, each day is added up in GMT and the totals are those of other hours.

One line in the tool's own description also says that `timezone` is required. We tried three wordings on cities from the first test, which do not count. Then we froze the text, drew 12 new cities and kept the same rule: half the wrong answers or less.

**It got better, but not enough.** It needed 10 or fewer.

| | Wrong answers | Wrong, and no tool call had failed |
|---|---|---|
| Original texts | 21 of 36 | 11 |
| Second text | 14 of 36 | 8 |

[![Sentry table of the runs of the second fix, grouped by task.set and task.correct. Original texts: 15 right and 22 wrong. Second text: 22 right, 14 wrong and 1 with no value.](../evidence/2026-12-27-second-fix-before-after.png)](../evidence/2026-12-27-second-fix-before-after.png)
*Sentry has 37 runs of each version, because one of each was spoiled by a technical failure and repeated. The one with no value is a reply that could not be read.*

The total hides what happened. The traces show it:

| Why it was wrong | Original texts | Second text |
|---|---|---|
| It added up the day in GMT, not in local time | 11 | **0** |
| It gave the number without the showers | 10 | 6 |
| Right number, without the final line I had asked for | 0 | 3 |
| No usable answer: a stray word, or no turns left | 0 | 3 |
| It asked about another point of the city, or the forecast changed while it ran | 0 | 2 |

**The time zone mistake is gone.** With the original texts, no run sent one in its first weather call. With the second text, 33 of 36 did. For Seattle, the agent went from answering 5.4 mm three times out of three to 2.58, the right number, three times out of three.

**The mistake with the showers is not.** The text says which field to use, and six runs still gave `rain_sum`. In one of them, for Pittsburgh, the agent had both numbers and wrote:

> "Since you asked specifically about rain (lluvia), the expected rainfall for the day is **0.68 mm**."

The right number was 2.5. The question says "lluvia", rain, and the wrong field has that word in its name. My guess is that the name of a field weighs more than its description. I have not tested that.

## Traces and Screenshots

The other screenshots are above, next to what they show.

**One silent miss, and what came after.** The agent needed the temperature in Ufa, Russia, on December 30. The selected call came back with 25 hours, from December 24 to December 25, and no error. The agent then asked for the weather 12 more times, was refused every time, and used up its 15 turns without an answer.

[![Sentry trace of one run. A long column of weather_forecast calls on the left; on the right, the output of the first one, with hours from December 24 and 25.](../evidence/2026-12-25-silent-miss-ufa.png)](../evidence/2026-12-25-silent-miss-ufa.png)

## Bonus

**Wasted tokens.** In the first runs, 150 of the model's 517 decisions brought nothing back: every call they made was refused or came back without the data. Those decisions used 1.85 million of 6.45 million tokens, mostly from reading the same context again.

**Why "nearest" is not the nearest.** In one run the agent asked for the nearest pharmacy with `limit: 1`. It returned a pharmacy 2.0 km away, with status ok, and the agent answered with a 38-minute walk. There was a pharmacy 225 m away. The server downloads four times as many places as you ask for, not in order of distance, and sorts only those. With a limit of 1, "nearest" means the nearest of four.

## What this does not prove

- **I went looking for these situations.** They show that a text can mislead, not how often it happens. A trial of 33 runs told us which questions worked; it does not count here.
- **The reviewer is one person, me, and I know this project.** My assistant wrote the options, and it had given me hints about three of them: the café, the sunrise and the rain. I read the tools' texts in Spanish; the model reads them in English.
- **The choice of what to fix was close.** Three wrong answers had the right number but not the final line I had asked for. Without them, rain and wind would tie at 5.
- **Both tests are small:** 12 cities each, one evening, one model. The same original texts gave 8 wrong answers in the first cities and 21 in the second ones, so each test can only be compared with itself.
- **The second text is a second try,** written after seeing why the first one failed, and it changed two things at once. There was no third.
- **Not every wrong answer is the tool's fault.** In two of the café runs the agent found the right café but measured from another point of the same square. In three, it flew to Hamilton, Canada, when the traveler was going to dive in Bermuda.
- **`task.correct` and `tool.check` need tasks with a known answer.** They are for testing an agent, not for watching it in production.

If you build agents, read your tools' texts as if you were the model: it shows you where to look. Then measure whatever you change, and read the traces of what is still wrong. Both of my fixes sounded right. One made things worse, and the other solved one mistake out of two.

## Two other posts to read

On the day I published this, another entry came out that had the same idea on its own: [I gave a human my AI agent's job](https://dev.to/yarra_vivek/i-gave-a-human-my-ai-agents-job-they-both-said-10-the-answer-was-24-5676). Nine people did the agent's job, and eight of them gave the same wrong answer as the agent. If you want to know which step of a trace misled your agent, read [Lineup](https://dev.to/golazo/my-agents-traces-were-all-green-so-i-put-every-step-in-a-police-lineup-1j6n).

---

*Map data © OpenStreetMap contributors. Weather data by Open-Meteo. I built this with an AI coding assistant, Claude Code. It found the eight situations, wrote the options, worded both fixes, drafted this post and put the video together with [HyperFrames](https://github.com/heygen-com/hyperframes). The eight choices are mine, and so are the decisions.*
