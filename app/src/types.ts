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

export type TaskSet = "pilot" | "pilot-2" | "main" | "reserved";

export interface Task {
  id: string;
  set: TaskSet;
  template: string;
  prompt: string;
  expected: Expected;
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
  result?: { text: string; isError: boolean };
}

export interface RunRecord {
  runId: string;
  protocolVersion: string;
  taskId: string;
  taskSet: string;
  occupant: "human" | "model";
  alias: string;
  model: string;
  attempt: number;
  settings: Record<string, unknown>;
  startedAt: string;
  endedAt: string;
  outcome: "answered" | "out_of_steps" | "technical_failure";
  failure?: string;
  finalText: string;
  verdict: Verdict | null;
  decidingMs: number;
  toolMs: number;
  usage: { inputTokens: number; outputTokens: number } | null;
  system: string;
  prompt: string;
  steps: StepRecord[];
}
