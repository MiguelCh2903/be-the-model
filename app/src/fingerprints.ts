/**
 * node src/fingerprints.ts [write]
 *
 * SHA-256 of everything protocol 1.0 froze, with line endings normalized so
 * that a fresh clone gives the same values. "write" adds what did not exist
 * before, such as the cards, and never touches a value already written.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT_DIR } from "./paths.ts";

const FROZEN = [
  "experiment/protocol/protocol-1.0.md",
  "experiment/tasks/main.json",
  "experiment/tasks/reserved.json",
  "experiment/moments/main-cards.json",
  "experiment/moments/main.json",
  ...["loop", "checks", "moments", "verify", "truth", "tools", "telemetry", "seat-model", "generate-tasks", "run-moments", "cards-server"].map((name) => `app/src/${name}.ts`),
  "app/public/cards.html",
  "app/package-lock.json",
];
/** Written by hand after the model's run, so they are only frozen on request. */
const CARDS = FROZEN.filter((path) => path.startsWith("experiment/moments/"));

const file = join(ROOT_DIR, "experiment", "protocol", "fingerprints.json");
const saved: { protocol: string; how: string; files: Record<string, { sha256: string; frozenAt: string }> } = existsSync(file)
  ? JSON.parse(readFileSync(file, "utf8"))
  : { protocol: "1.0", how: "sha256 with LF line endings; check with: npm run fingerprints", files: {} };
const present = (path: string) => existsSync(join(ROOT_DIR, path));
const hash = (path: string) => createHash("sha256").update(readFileSync(join(ROOT_DIR, path), "utf8").replaceAll("\r\n", "\n")).digest("hex");

const changed = Object.entries(saved.files).filter(([path, { sha256 }]) => !present(path) || hash(path) !== sha256);
for (const [path] of changed) console.log(`CHANGED ${path}`);

const [action, what] = process.argv.slice(2);
if (action === "write" && !changed.length) {
  const added = FROZEN.filter((path) => !saved.files[path] && present(path) && (what === "cards" || !CARDS.includes(path)));
  for (const path of added) saved.files[path] = { sha256: hash(path), frozenAt: new Date().toISOString() };
  writeFileSync(file, `${JSON.stringify(saved, null, 2)}\n`);
  console.log(`frozen now: ${added.join(", ") || "nothing new"}`);
}
const pending = FROZEN.filter((path) => !saved.files[path]);
console.log(changed.length ? `${changed.length} frozen files changed` : `${Object.keys(saved.files).length} frozen files unchanged`);
if (pending.length) console.log(`not frozen yet: ${pending.join(", ")}`);
process.exitCode = changed.length ? 1 : 0;
