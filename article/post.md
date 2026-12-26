---
title: "My Agent Failed. I Put People in Its Chair to Find Out Whose Fault It Was."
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

So whose fault is it, the model's or the tool's? Think of an exam. If one student misses a question, look at the student. If the whole class misses it, look at the question. My model was that one student. **I needed the rest of the class, so I put people in its chair.**

## What I Built

A travel assistant that answers with real map and weather data, and a chair where either a model or a person can sit.

- **The model:** `qwen3.5:4b`, open weights, running in Ollama on a laptop with an 8 GB GPU.
- **The harness:** a small Node.js loop. It builds the context, asks for a decision, runs the tool and repeats. It never knows who is deciding.
- **The tools:** 12 tools from two public MCP servers, [osm-mcp](https://github.com/ni-c/osm-mcp) and [open-meteo-mcp](https://github.com/cmer81/open-meteo-mcp). I did not write or change them, so I could not plant a failure.

Sentry finds the moment where the agent stumbled. People then make that same decision, with the same information and without knowing what the model did. Who stumbles tells you where to start:

| Who stumbles? | What to look at first |
|---|---|
| Both | The tool |
| Only the model | The agent's instructions, or the model |
| Only the people | My card: it is probably confusing |
| Nobody | Nothing to fix there |

This is a clue, not a proof. The proof is whether the fix works on new tasks.

It is for anyone who builds agents and has to decide what to fix before paying for a bigger model.

## Demo

**[TODO video: under two minutes, someone plays a card, then both traces side by side]**

## Code

**[TODO link, if the repository goes public]**

## How I Traced My Agent with Sentry

I used `@sentry/node` 11 and created the spans by hand, inside the loop. With the automatic integrations, the model would have had HTTP spans that a person never has. This way both traces have the same shape:

```text
invoke_agent Travel Assistant
├── chat qwen3.5:4b   |   chat human
├── execute_tool weather_forecast
└── ...
```

Tokens go on each `chat` span. For a person they stay empty, because a person has none.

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

Grouped by `gen_ai.conversation.id` and `decision.number`, it gives the exact run and the exact decision to freeze and hand to a person.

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

### Whose fault was it?

I froze eight moments: five where the model stumbled in at least half of 20 repeats, and three where it did not. A rule written before the runs chose them, not me.

Each one became a short card like the one at the top. The model answered the cards too, because the options are hints it never had. People are compared with the model that saw the same card. Code decides who stumbled: the tool refused the call, or the answer lacked what was needed.

| What was needed | Model, full context | Model, card | People, card | Options that fail |
|---|---|---|---|---|
| Temperature in Ufa on arrival | 20 of 20 | 7 of 12 | **[TODO]** | 4 of 5 |
| Temperature in Amsterdam on arrival | 19 of 20 | 15 of 15 | **[TODO]** | 4 of 5 |
| Coordinates of Boston's airport | 20 of 20 | 9 of 19 | **[TODO]** | 2 of 3 |
| Coordinates of four cities in Mexico | 15 of 20 | 18 of 19 | **[TODO]** | 2 of 3 |
| Coordinates of four cities in Turkey | 15 of 20 | 7 of 16 | **[TODO]** | 2 of 3 |
| *Control:* four cities in China | 4 of 20 | 0 of 20 | **[TODO]** | 1 of 4 |
| *Control:* two cities in Russia | 3 of 20 | 1 of 20 | **[TODO]** | 1 of 4 |
| *Control:* nearest pharmacy | 0 of 20 | 0 of 13 | **[TODO]** | 0 of 2 |

*Times each one stumbled. On the card you could also write something else; those answers have no verdict and are not counted (26 of the model's 160).*

**[TODO people: how many took part, what they did, and what the table above says for each moment]**

### How I fixed it

**[TODO: the diagnosis, the one change, and its exact text before and after]**

I wrote down what "it worked" means before choosing a fix. The model does 12 tasks that nobody has opened, 3 times with the original texts and 3 times with the new ones. It worked if the runs that stumble with that tool drop to half or less, and right answers do not drop by more than two.

**[TODO result, also if it did not work]**

## Traces and Screenshots

**Every tool call of the main runs, by my mark and by Sentry's own status.** Look at the fourth row: 89 calls where the data was missing, and the status is `ok`.

![Sentry table of 751 tool calls grouped by tool.check and span.status. The missing_data row shows status ok and 89 calls.](../evidence/2026-12-25-tool-calls-by-check-and-status.png)

**The decision you made at the top, in the run where it happened.** The agent needed December 30. The selected call came back with 25 hours, from December 24 to December 25, and no error. The agent then asked for the weather 12 more times, was refused every time, and used up its 15 turns without an answer.

![Sentry trace of one run. A long column of weather_forecast calls on the left; on the right, the output of the first one, with hours from December 24 and 25.](../evidence/2026-12-25-silent-miss-ufa.png)

**[TODO 3: the same moment, a person's trace next to the model's]**

**[TODO 4: before and after the fix, grouped by `task.set`]**

## Bonus

**Wasted tokens.** 150 of the model's 517 decisions brought nothing back: every call they made was refused or came back without the data. Those decisions used 1.85 million of 6.45 million tokens, mostly from reading the same context again.

**A broken promise that looks fine.** In one run the agent asked for the nearest pharmacy with `limit: 1`. The tool describes its results as sorted by distance. It returned a pharmacy 2.0 km away, with status ok, and the agent answered with a 38-minute walk. There was a pharmacy 225 m away. The server downloads four times as many places as you ask for, not in order of distance, and sorts only those. With a limit of 1, "nearest" means the nearest of four.

**Conversations.** Each run is one conversation. Its id and the decision number are all I need to find the exact point to freeze.

## What this does not prove

- The sample is small. **[TODO number]** people can point at a problem, not measure it.
- The card gives hints. That is why the model answered it too.
- At those moments the tools answer from a recording, so everyone gets the same reply. The span says so.
- Four of the eight cards ask almost the same thing, so people may learn from one to the next.
- `tool.check` needs tasks with a known answer. It is for testing an agent, not for watching it in production.

If you want to know *which step* of a trace misled your agent, read [Lineup](https://dev.to/golazo/my-agents-traces-were-all-green-so-i-put-every-step-in-a-police-lineup-1j6n), also in this challenge. I was after a different question: would anyone else have done better?

**[TODO closing line, only if the results support it: "If people stumble in the same spot, don't swap the model. Fix the tool."]**

---

*Map data © OpenStreetMap contributors. Weather data by Open-Meteo. I built this with an AI coding assistant, Claude Code, which also drafted this post; I made the decisions and reviewed the text.*
