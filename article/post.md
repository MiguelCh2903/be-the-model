---
title: "My Agent Failed. I Sat in Its Chair to Find Out Why."
published: false
tags: devchallenge, sentrychallenge, ai
---

*This is a submission for the [Sentry Agent Tracing Challenge](https://dev.to/challenges/sentry-2026-12-02)*

**Your turn first.** It is December 24. On December 30 you leave Samara, Russia, at 09:00 and drive 6 h 26 min to Ufa. You need the temperature in Ufa when you arrive. The weather tool has these fields:

> **forecast_days**, 1 to 16: "Days to forecast, starting today."
> **forecast_hours**: "Hours to forecast; alternative to `forecast_days`."
> **start_date**, **end_date**: "Date in YYYY-MM-DD format."
> **start_hour**, **end_hour**: "Timestamp YYYY-MM-DDTHH:MM; hourly-precision alternative to start_date/end_date."

What do you ask for?

- **A.** 30 hours of forecast
- **B.** Start on the 30th at the hour you arrive, and 24 hours of forecast
- **C.** 1 day of forecast
- **D.** The temperature now, and the maximum and minimum of each day
- **E.** Start on the 30th, end on the 30th

Only **E** works. A, C and D come back without any error and without the temperature you need. B fails with a message about `end_date`, a field you never touched.

I had my agent repeat this decision 20 times, with no options to pick from. It got it wrong 20 times.

Before paying for a bigger model, I sat in its chair. I read what the tool had told it, as if I were the one filling in the fields. I work with AI agents, and I did not understand them either.

**If I can't tell what a tool is asking for, why would the model?**

## What I Built

A travel assistant that answers with real map and weather data, and a way to review its failures from its own seat.

- **The model:** `qwen3.5:4b`, open weights, running in Ollama on a laptop with an 8 GB GPU.
- **The harness:** a small Node.js loop. It builds the context, asks for a decision, runs the tool and repeats.
- **The tools:** 12 tools from two public MCP servers, [osm-mcp](https://github.com/ni-c/osm-mcp) and [open-meteo-mcp](https://github.com/cmer81/open-meteo-mcp). I did not write or change them, so I could not plant a failure.

Four steps:

1. **Sentry finds the stumbles,** and I group them by cause.
2. **I sit in the chair.** For each cause I read what was needed and what the tool explains, and say whether it is clear and why.
3. **One change** to the texts of one tool, taken from those comments.
4. **The model tries again,** with the old texts and the new ones, on tasks nobody has opened.

| Can I tell what to put? | What to look at first |
|---|---|
| No | The tool's text |
| Yes, but what I would put fails | The tool's text: it misleads |
| Yes, and it works | The agent's instructions, or the model |

My opinion is a clue, not a proof. The proof is step 4.

It is for anyone who builds agents and has to decide what to fix before paying for a bigger model.

## Demo

**[TODO video: under two minutes. A stumble in Sentry, the text the model had read, my comment, and before and after the fix]**

## Code

**[TODO link, if the repository goes public]**

## How I Traced My Agent with Sentry

I used `@sentry/node` 11 and created the spans by hand, inside the loop:

```text
invoke_agent Travel Assistant
├── chat qwen3.5:4b
├── execute_tool weather_forecast
└── ...
```

Then I added one attribute that did most of the work. My tasks have answers that code can calculate, so code can also tell whether a tool brought back what the task needed:

```ts
step.check = checkCall(target, call, output);
span.setAttribute("tool.check", step.check);
// Missing data is not marked as an error: the tool did not give one.
```

It is `rejected_call`, `missing_data`, `service_failure`, `ok` or `unchecked`. **The mark is mine.** Sentry cannot know on its own that a weather report is for the wrong day. But once the mark is on the span, one query finds every stumble:

```text
span.op:gen_ai.execute_tool tool.check:[rejected_call,missing_data]
```

Grouped by `gen_ai.conversation.id` and `decision.number`, it gives the exact run and the exact decision to go and read.

## What the Traces Showed

### How it performs

12 tasks, 5 attempts each. A map server went down during four runs, so I repeated those once and kept all 64.

| | |
|---|---|
| Median run | 47 s |
| Model decisions per run, median | 7 |
| Median decision | 3.7 s |
| Tokens per run, median | 85,663 in, 2,556 out |
| Cost | No API bill. Sentry leaves the cost empty for this local model |
| Right answers | 51 of 60, counting the repeats |

### What went wrong

51 of 60 looks fine. The traces said otherwise: **54 of those 60 runs stumbled at least once, and 45 of them still ended with the right answer.** The final score was hiding the trouble.

Sentry has 751 tool calls from the 64 runs:

| `tool.check` | Calls | Shown as an error? |
|---|---|---|
| `ok` | 243 | No |
| `rejected_call` | 186 | Yes |
| `unchecked`: code cannot judge it | 182 | No |
| **`missing_data`** | **89** | **No** |
| `service_failure` | 51 | Yes |

Two things stood out.

**Two tools with almost the same name.** One server offers `geocode`, which takes `query`. The other offers `geocoding`, which takes `name`. The agent got `geocode` refused 149 times, and all 149 times it had sent `name`.

**Weather for the wrong day.** 67 of the 89 silent misses came from `weather_forecast`. The agent asks for December 30, gets today, and nothing turns red.

### Sitting in the chair

The 60 runs that count had 271 stumbles. Seven causes explain 264 of them:

| What went wrong | Tool | Stumbles | Runs |
|---|---|---|---|
| Filled in one tool with the other's field | `geocode` | 149 | 28 |
| Asked for days or hours that did not reach the date | `weather_forecast` | 36 | 20 |
| Did not say which data to return, or asked by day and needed an hour | `weather_forecast` | 31 | 11 |
| Gave a start without an end, or mixed dates with days or hours | `weather_forecast` | 21 | 11 |
| Searched for a text that finds nothing | `geocode`, `geocoding` | 12 | 9 |
| Put a time in a date field | `weather_forecast` | 8 | 1 |
| Searched too close, or past the limit | `find_nearby_pois` | 7 | 5 |

I reviewed all seven.

**[TODO review: one or two lines per cause, from `experiment/review/expert-review.md`, once I approve the wording]**

The biggest number was not the biggest problem. All 28 runs that mixed up the twin tools recovered and ended right. The weather tool stumbled in 8 of the 9 runs that ended wrong, so that is the one I fixed.

### How I fixed it

**[TODO: the one change, and its exact text before and after, next to the comment it comes from]**

I wrote down what "it worked" means before choosing a fix. The model does 12 tasks that nobody has opened, 3 times with the original texts and 3 times with the new ones. It worked if the runs that stumble with that tool drop to half or less, and right answers do not drop by more than two.

**[TODO result, also if it did not work]**

## Traces and Screenshots

**Every tool call of the main runs, by my mark and by Sentry's own status.** Look at the fourth row: 89 calls where the data was missing, and the status is `ok`.

![Sentry table of 751 tool calls grouped by tool.check and span.status. The missing_data row shows status ok and 89 calls.](../evidence/2026-12-25-tool-calls-by-check-and-status.png)

**The decision you made at the top, in the run where it happened.** The agent needed December 30. The selected call came back with 25 hours, from December 24 to December 25, and no error. The agent then asked for the weather 12 more times, was refused every time, and used up its 15 turns without an answer.

![Sentry trace of one run. A long column of weather_forecast calls on the left; on the right, the output of the first one, with hours from December 24 and 25.](../evidence/2026-12-25-silent-miss-ufa.png)

**[TODO 3: before and after the fix, grouped by `task.set`]**

## Bonus

**Wasted tokens.** 150 of the model's 517 decisions brought nothing back: every call they made was refused or came back without the data. Those decisions used 1.85 million of 6.45 million tokens, mostly from reading the same context again.

**A broken promise that looks fine.** In one run the agent asked for the nearest pharmacy with `limit: 1`. The tool describes its results as sorted by distance. It returned a pharmacy 2.0 km away, with status ok, and the agent answered with a 38-minute walk. There was a pharmacy 225 m away. The server downloads four times as many places as you ask for, not in order of distance, and sorts only those. With a limit of 1, "nearest" means the nearest of four.

**Conversations.** Each run is one conversation. Its id and the decision number are all I need to find the exact point to read.

## What this does not prove

- **The reviewer is one person, and it is me.** I know this project and had seen some of the model's failures. I cannot say that other people would stumble in the same places.
- **I gave three of the seven comments before writing the rules of the review,** while trying earlier versions of this idea.
- **I read the tools' texts in Spanish.** The model reads them in English.
- **I had planned something bigger:** several people answering cards about the model's decisions. The model answered those cards, but the cards were hard to understand, so I dropped them before anyone took part.
- `tool.check` needs tasks with a known answer. It is for testing an agent, not for watching it in production.

If you want to know *which step* of a trace misled your agent, read [Lineup](https://dev.to/golazo/my-agents-traces-were-all-green-so-i-put-every-step-in-a-police-lineup-1j6n), also in this challenge. I was after a different question: was the tool clear enough to be used?

**[TODO closing line, only if the fix works: "Before you swap the model, sit in its chair."]**

---

*Map data © OpenStreetMap contributors. Weather data by Open-Meteo. I built this with an AI coding assistant, Claude Code, which also drafted this post; I made the decisions and reviewed the text. The review comments are mine, made in Spanish; the assistant tidied and translated them.*
