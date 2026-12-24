import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const APP_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");
export const ROOT_DIR = join(APP_DIR, "..");
export const TASKS_DIR = join(ROOT_DIR, "experiment", "tasks");
export const MOMENTS_DIR = join(ROOT_DIR, "experiment", "moments");
/** RESULTS_DIR lets a smoke test write somewhere that is not evidence. */
export const RESULTS_DIR = process.env.RESULTS_DIR ?? join(ROOT_DIR, "experiment", "results");
