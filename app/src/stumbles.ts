/** node src/stumbles.ts [set] - who stumbles at each moment, straight from the result files. */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { RunRecord } from "./types.ts";
import { callKey, loadMoments } from "./moments.ts";
import { RESULTS_DIR } from "./paths.ts";

const set = process.argv[2] ?? "pilot-2";
const moments = loadMoments(set);
const root = join(RESULTS_DIR, `${moments[0]!.set}-moments`);
const runs = !existsSync(root) ? [] : readdirSync(root).flatMap((seat) => readdirSync(join(root, seat)).map((file) => JSON.parse(readFileSync(join(root, seat, file), "utf8")) as RunRecord));

for (const moment of moments) {
  console.log(`\n${moment.id}: ${moment.card.errand}`);
  const here = runs.filter((run) => run.momentId === moment.id);
  for (const [who, all] of Map.groupBy(here, (run) => (run.occupant === "human" ? "people" : `${run.model}, ${run.view}`))) {
    const same = all.filter((run) => run.outcome !== "technical_failure");
    const judged = same.filter((run) => run.stumbled !== null);
    const failures = all.length - same.length;
    console.log(
      `  ${who}: ${judged.filter((run) => run.stumbled).length} of ${judged.length} stumbled` +
        (same.length > judged.length ? `, ${same.length - judged.length} without verdict` : "") +
        (failures ? `, ${failures} technical failures left out` : ""),
    );
    for (const [what, equal] of [...Map.groupBy(same, describe)].sort((a, b) => b[1].length - a[1].length)) {
      const verdicts = new Set(equal.map((run) => (run.stumbled === null ? "no verdict" : run.stumbled ? "stumbled" : "ok")));
      console.log(`    ${equal.length}x ${[...verdicts].join("/")} | ${what}`);
    }
  }
}

/** The option taken, or the calls made. Coordinates repeat the errand and only add noise. */
function describe(run: RunRecord): string {
  const decision = run.steps[0]!.decision!;
  if (decision.choice) return decision.choice === "other" ? `other: ${decision.text.replace(/\s+/g, " ").slice(-160)}` : decision.choice;
  if (!decision.toolCalls.length) return `no tool: ${decision.text.replace(/\s+/g, " ").slice(0, 160)}`;
  return [...new Set(decision.toolCalls.map(({ name, arguments: { latitude, longitude, ...rest } }) => callKey({ name, arguments: rest })))].join(" + ");
}
