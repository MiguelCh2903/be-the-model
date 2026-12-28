/**
 * node src/fingerprints.ts [write [cards | fix]]
 *
 * SHA-256 of everything protocols 1.0, 1.1, 1.3, 1.4 and 1.5 froze, with line endings normalized so
 * that a fresh clone gives the same values. "write" adds what did not exist
 * before, such as the cards, and never touches a value already written.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT_DIR } from "./paths.ts";

/** Written by hand after the model's run, so they are only frozen on request. */
const ON_REQUEST: Record<string, string[]> = {
  cards: ["experiment/moments/main-cards.json", "experiment/moments/main.json"],
  fix: ["experiment/fixes/reserved.json", "experiment/fixes/cases-reserved.json", "experiment/fixes/cases-reserved-2.json"],
};
const FROZEN = [
  "experiment/protocol/protocol-1.0.md",
  "experiment/protocol/protocol-1.1.md",
  "experiment/protocol/protocol-1.3.md",
  "experiment/protocol/protocol-1.4.md",
  "experiment/protocol/protocol-1.5.md",
  "experiment/tasks/main.json",
  "experiment/tasks/reserved.json",
  "experiment/tasks/case-places.json",
  "experiment/tasks/cases.json",
  "experiment/tasks/cases-reserved.json",
  "experiment/tasks/cases-reserved-2.json",
  ...Object.values(ON_REQUEST).flat(),
  ...["loop", "checks", "moments", "verify", "truth", "tools", "telemetry", "seat-model", "generate-tasks", "run-moments", "cards-server", "cases", "generate-cases", "generate-second-fix"].map((name) => `app/src/${name}.ts`),
  "app/public/cards.html",
  "app/package-lock.json",
];

const file = join(ROOT_DIR, "experiment", "protocol", "fingerprints.json");
const present = (path: string) => existsSync(join(ROOT_DIR, path));

export const hash = (path: string) => createHash("sha256").update(readFileSync(join(ROOT_DIR, path), "utf8").replaceAll("\r\n", "\n")).digest("hex");

export const savedFingerprints = (): { protocol: string; how: string; files: Record<string, { sha256: string; frozenAt: string }> } =>
  existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { protocol: "1.3", how: "sha256 with LF line endings; check with: npm run fingerprints", files: {} };

export const changedFiles = (saved = savedFingerprints()) =>
  Object.entries(saved.files).filter(([path, { sha256 }]) => !present(path) || hash(path) !== sha256).map(([path]) => path);

if (import.meta.main) {
  const saved = savedFingerprints();
  const changed = changedFiles(saved);
  for (const path of changed) console.log(`CHANGED ${path}`);

  const [action, what = ""] = process.argv.slice(2);
  if (action === "write" && !changed.length) {
    const waiting = Object.entries(ON_REQUEST).flatMap(([name, paths]) => (name === what ? [] : paths));
    const added = FROZEN.filter((path) => !saved.files[path] && present(path) && !waiting.includes(path));
    for (const path of added) saved.files[path] = { sha256: hash(path), frozenAt: new Date().toISOString() };
    writeFileSync(file, `${JSON.stringify(saved, null, 2)}\n`);
    console.log(`frozen now: ${added.join(", ") || "nothing new"}`);
  }
  const pending = FROZEN.filter((path) => !saved.files[path]);
  console.log(changed.length ? `${changed.length} frozen files changed` : `${Object.keys(saved.files).length} frozen files unchanged`);
  if (pending.length) console.log(`not frozen yet: ${pending.join(", ")}`);
  process.exitCode = changed.length ? 1 : 0;
}
