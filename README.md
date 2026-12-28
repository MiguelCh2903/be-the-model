# be-the-model

**When your agent fails, sit in its chair.** Read what the tool told it, choose what you would do, and only then decide whether the model is to blame.

This is the code and the evidence behind [this post](https://dev.to/miguelch2903/i-fixed-one-tool-description-wrong-answers-went-from-8-to-17-4566), an entry for the [Sentry Agent Tracing Challenge](https://dev.to/challenges/sentry-2026-12-02/) on DEV. [Versión en español](README.es.md).

## What is here

A travel assistant that runs on a local model, `qwen3.5:4b`, with 12 tools from two public MCP servers. Every model call and every tool call is traced in Sentry. Code works out the right answers on its own, so a trace also says whether the agent was right.

1. **The model does the tasks** and Sentry shows where it goes wrong, also when nothing turned red.
2. **One person sits in its chair:** eight situations where a tool can mislead. They choose, and say whether the text is clear, before knowing what the model did.
3. **One change** to the texts of one tool, chosen by a rule written before the runs.
4. **The model tries again** with the old and the new texts, on 12 tasks that nobody had opened.

**Result:** the change did not work. With the original texts, 8 wrong answers in 36 runs; with the new one, 17. A second change, written from those traces and tried on 12 other cities, went from 21 to 14. That is still short of the half that the rules asked for, but one of the two mistakes behind those answers was gone. The article shows why, from the traces.

## Check it yourself

You need [Node.js](https://nodejs.org/) 26. Run everything from `app/`:

```shell
npm ci --ignore-scripts
npm test                        # the checker and the counting rules
npm run fingerprints            # nothing frozen by the protocols has changed
node ../article/check-numbers.ts   # every figure in the article, worked out again from the raw runs
```

To run the agent you also need [Ollama](https://ollama.com/) with `qwen3.5:4b`:

```shell
npm run model -- qwen3.5:4b pilot-2 1
```

Without a key, nothing leaves your computer: the traces go to `app/.local/envelopes.ndjson`. To send them to Sentry, copy `.env.example` to `.env` and paste the DSN of your own project.

The answers will not be the same as mine. The weather and the maps are live, and some tasks ask about a day that has already gone by. The runs behind the article are all kept as they came out.

The tools use free public services. Please keep to one request per second.

## Where to look

| Folder | What it holds |
|---|---|
| [`article/`](article/post.md) | The article, and the program that checks its figures |
| [`experiment/protocol/`](experiment/protocol) | The rules, frozen before each run, and the SHA-256 of every frozen file |
| [`experiment/review/answers.json`](experiment/review/answers.json) | What the person chose in the eight situations, with the time |
| [`experiment/tasks/`](experiment/tasks) | The tasks, drawn with a seed |
| [`experiment/fixes/`](experiment/fixes) | The two changes that were tested |
| [`experiment/results/`](experiment/results) | One file per run, unedited |
| [`evidence/`](evidence) | Screenshots from Sentry |
| [`app/`](app) | The agent loop, the tracing, the checker and the measurements |
| [`docs/`](docs) | Plans and decisions, including the ideas that were dropped |

The code, the file names and the article are in English. The working documents are in Spanish.

## How it was made

One person made the decisions and the eight choices. An AI coding assistant, Claude Code, wrote the code, found the eight situations, worded both fixes and drafted the article. [Who said what](experiment/review/cases-review.md) is written down, in Spanish.

## License and credits

The code is under the [MIT license](LICENSE). The data in `experiment/` comes from others and keeps its own terms:

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, under the Open Database License (ODbL).
- Weather data by [Open-Meteo](https://open-meteo.com/), under CC BY 4.0.

The tools are [osm-mcp](https://github.com/ni-c/osm-mcp) and [open-meteo-mcp](https://github.com/cmer81/open-meteo-mcp), both MIT, used without changes.
