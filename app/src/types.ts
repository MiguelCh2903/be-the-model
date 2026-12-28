export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface ToolResult {
  text: string;
  isError: boolean;
  /** Set when the answer was asked for earlier and is being replayed. */
  recordedAt?: string;
}

/** What code can tell about a tool call on its own (checks.ts). */
export type ToolCheck =
  | "ok"
  /** The tool refused what was asked. */
  | "rejected_call"
  /** The service failed; nobody at the seat did. */
  | "service_failure"
  /** It answered without error, and what the task needs is not there. */
  | "missing_data"
  | "unchecked";

export type Message =
  | { role: "user"; text: string }
  | { role: "assistant"; text: string; reasoning?: string; toolCalls: ToolCall[] }
  | { role: "tool"; callId: string; name: string; text: string; isError: boolean };

/** Everything an occupant is given. The loop builds it; no seat may add to it. */
export interface Context {
  system: string;
  tools: ToolDefinition[];
  messages: Message[];
}

export interface Decision {
  text: string;
  reasoning?: string;
  toolCalls: ToolCall[];
  finishReason?: string;
  /** The option taken on a card; "other" for something else, "unreadable" when a model names none. */
  choice?: string;
  /** Only real, reported usage. Stays undefined for a person (ADR-0005). */
  usage?: { inputTokens: number; outputTokens: number };
}

export interface Seat {
  occupant: "human" | "model";
  /** p1, p2... for people; the model tag for models. Never a real name. */
  alias: string;
  /** Goes to gen_ai.request.model. */
  model: string;
  provider: string;
  /** At a moment: everything the model had, or the short card people see. */
  view?: "context" | "card";
  decide(context: Context): Promise<Decision>;
}

export interface Place {
  name: string;
  lat: number;
  lon: number;
}

export type Expected =
  | { kind: "weather_drive"; lat: number; lon: number; toleranceC: number; minutes: number; toleranceMinutes: number }
  | { kind: "closer"; answer: string; other: string; metres: number; otherMetres: number }
  | { kind: "nearest_poi"; accepted: { names: string[]; metres: number; minutes: number; toleranceMinutes: number }[] }
  | { kind: "best_order"; accepted: string[][]; minutes: number }
  /** arrival is local time at the destination: "2026-12-30T14:23". */
  | { kind: "arrival_weather"; destination: Place; arrival: string; toleranceMinutes: number; toleranceC: number }
  | { kind: "reachable_warmest"; date: string; reachable: Place[]; tooFar: Place[]; slackC: number }
  | { kind: "rainiest_drive"; answer: string; millimetres: Record<string, number>; minutes: number; toleranceMinutes: number };

export type DrawnSet = "pilot" | "pilot-2" | "main" | "reserved";
/** The suffix marks runs made with a tool left out, single decisions at frozen moments, or the two versions a fix is tried with. */
/** The tasks of protocol 1.4 (cases.ts), the ones kept for its fix, and those of the second fix (protocol 1.5). */
export type CaseSet = "cases" | "cases-reserved" | "cases-reserved-2";
export type TaskSet = DrawnSet | CaseSet | `${CaseSet}-original` | `${CaseSet}-fixed` | `${DrawnSet}-without-${string}` | `${DrawnSet}-moments` | `${DrawnSet}-original` | `${DrawnSet}-fixed`;

export interface Task {
  id: string;
  set: TaskSet;
  template: string;
  prompt: string;
  expected: Expected;
}

/** What the agent needed from the decision, so that code can tell whether it got it. */
export type Need =
  | { kind: "place"; lat: number; lon: number }
  | { kind: "nearest"; osm: string }
  | { kind: "forecast"; date: string; places: Place[] }
  /** Judged by what the task itself needs. The kinds above were written by hand, for the trial. */
  | { kind: "task"; template: string; expected: Expected };

export interface CardOption {
  id: string;
  label: string;
  calls: Pick<ToolCall, "name" | "arguments">[];
  /** Set when the option does not come from what the model did at this moment. */
  note?: string;
}

export interface Card {
  errand: string;
  facts: { title: string; lines: string[] }[];
  ask: string;
  options: CardOption[];
}

/** A real point of a model run, frozen just before it decided (ADR-0011). */
export interface Moment {
  id: string;
  set: DrawnSet;
  taskId: string;
  source: { run: string; decision: number };
  system: string;
  messages: Message[];
  need: Need;
  card: Card;
}

export interface Verdict {
  correct: boolean;
  /** Why, in terms of the numbers compared. */
  detail: string;
  answerLine: string | null;
}

export interface StepRecord {
  type: "decision" | "tool";
  startedAt: string;
  ms: number;
  decision?: Decision;
  call?: ToolCall;
  result?: ToolResult;
  /** Missing in runs from before protocol 0.6. */
  check?: ToolCheck;
  /** Only in protocol 1.4: an answer without an error that lacks what the case needs. */
  quietCheck?: "as_needed" | "quiet_miss";
}

export interface RunRecord {
  runId: string;
  protocolVersion: string;
  taskId: string;
  taskSet: string;
  /** Only in runs that start at a frozen moment and take one decision. */
  momentId?: string;
  view?: Seat["view"];
  /** null when no tool was used, because then there is no answer to check. */
  stumbled?: boolean | null;
  occupant: "human" | "model";
  alias: string;
  model: string;
  attempt: number;
  settings: Record<string, unknown>;
  startedAt: string;
  endedAt: string;
  outcome: "answered" | "out_of_steps" | "decided" | "technical_failure";
  failure?: string;
  finalText: string;
  verdict: Verdict | null;
  /** Only in protocol 1.4: the case, the values it was checked against, and a wrong answer that no error announced. */
  case?: number;
  truth?: number[];
  silentFailure?: boolean;
  decidingMs: number;
  toolMs: number;
  usage: { inputTokens: number; outputTokens: number } | null;
  system: string;
  prompt: string;
  steps: StepRecord[];
}
