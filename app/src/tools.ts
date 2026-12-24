import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import type { Task, ToolCall, ToolDefinition, ToolResult } from "./types.ts";

const require = createRequire(import.meta.url);

/** The rows open-meteo-mcp's own README files under "Core" (ADR-0004). */
const OPEN_METEO_CORE = [
  "weather_forecast",
  "weather_archive",
  "air_quality",
  "marine_weather",
  "geocoding",
  "elevation",
];

interface ServerSpec {
  packageName: string;
  env: Record<string, string>;
  allow?: string[];
}

const SERVERS: ServerSpec[] = [
  // "essential" is the server's own preset, applied by the server itself.
  { packageName: "osm-mcp", env: { OSM_ALLOW_TOOLS: "essential" } },
  { packageName: "open-meteo-mcp-server", env: {}, allow: OPEN_METEO_CORE },
];

/**
 * OMIT_TOOLS=geocoding leaves a tool out, for whoever sits down: the setting
 * belongs to the toolbox, so a person and the model keep getting the same tools.
 */
export const OMITTED_TOOLS = (process.env.OMIT_TOOLS ?? "").split(",").map((name) => name.trim()).filter(Boolean);

/** Runs with fewer tools get their own group, so they never mix with the full set. */
export function inToolGroup(task: Task): Task {
  return OMITTED_TOOLS.length ? { ...task, set: `${task.set}-without-${OMITTED_TOOLS.join("-")}` as Task["set"] } : task;
}

export interface Toolbox {
  definitions: ToolDefinition[];
  call(call: ToolCall): Promise<ToolResult>;
  close(): Promise<void>;
}

export async function openToolbox(): Promise<Toolbox> {
  // open-meteo-mcp loads a .env from its working directory. Starting the
  // servers in an empty folder keeps our own .env (the Sentry DSN) out of reach.
  const cwd = mkdtempSync(join(tmpdir(), "seat-tools-"));
  const clients: Client[] = [];
  const owner = new Map<string, Client>();
  const definitions: ToolDefinition[] = [];
  const omitted = new Set<string>();

  for (const spec of SERVERS) {
    const manifest = require.resolve(`${spec.packageName}/package.json`);
    const client = new Client({ name: "travel-assistant", version: "0.1.0" });
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [join(dirname(manifest), "dist", "index.js")],
        env: spec.env,
        cwd,
        stderr: "ignore",
      }),
    );
    clients.push(client);
    const { tools } = await client.listTools();
    for (const tool of tools) {
      if (spec.allow && !spec.allow.includes(tool.name)) continue;
      if (OMITTED_TOOLS.includes(tool.name)) {
        omitted.add(tool.name);
        continue;
      }
      if (owner.has(tool.name)) throw new Error(`Two servers offer a tool named ${tool.name}`);
      owner.set(tool.name, client);
      definitions.push({
        name: tool.name,
        description: tool.description ?? "",
        inputSchema: tool.inputSchema as Record<string, unknown>,
      });
    }
  }

  // A misspelled name would silently repeat the unchanged condition.
  const unknown = OMITTED_TOOLS.filter((name) => !omitted.has(name));
  if (unknown.length) {
    await Promise.all(clients.map((client) => client.close()));
    throw new Error(`OMIT_TOOLS names tools that do not exist: ${unknown.join(", ")}`);
  }

  return {
    definitions,
    async call(call) {
      const client = owner.get(call.name);
      if (!client) return { text: `Error: there is no tool named "${call.name}"`, isError: true };
      try {
        const result = await client.callTool({ name: call.name, arguments: call.arguments });
        const content = (result.content ?? []) as { type: string; text?: string }[];
        const text = content.map((part) => part.text ?? `[${part.type}]`).join("\n");
        return { text, isError: result.isError === true };
      } catch (error) {
        // Rejected arguments arrive as protocol errors. The occupant sees the
        // message as it came: hiding it would be help, rewording it a trap.
        return { text: `Error: ${error instanceof Error ? error.message : String(error)}`, isError: true };
      }
    },
    async close() {
      await Promise.all(clients.map((client) => client.close()));
    },
  };
}
