/** Do the third-party servers start and answer on this computer? */
import { openToolbox } from "./tools.ts";

const toolbox = await openToolbox();
console.log(`${toolbox.definitions.length} tools: ${toolbox.definitions.map((tool) => tool.name).join(", ")}`);
console.log(`Definitions take ${JSON.stringify(toolbox.definitions).length} characters`);
for (const call of [
  { id: "1", name: "geocode", arguments: { query: "Lima, Peru", limit: 1 } },
  { id: "2", name: "weather_forecast", arguments: { latitude: -12.05, longitude: -77.04, current: ["temperature_2m"] } },
  { id: "3", name: "route", arguments: { waypoints: ["Lima, Peru", "Ica, Peru"], profile: "car" } },
  { id: "4", name: "route", arguments: { waypoints: ["Lima, Peru"], profile: "plane" } },
  { id: "5", name: "no_such_tool", arguments: {} },
]) {
  const { text, isError } = await toolbox.call(call);
  console.log(`\n${call.name} ${JSON.stringify(call.arguments)}\n${isError ? "ERROR" : "ok"}: ${text.slice(0, 500)}`);
}
await toolbox.close();
