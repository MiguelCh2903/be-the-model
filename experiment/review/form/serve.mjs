/**
 * node experiment/review/form/serve.mjs   then open http://127.0.0.1:8793
 *
 * The expert's review of protocol 1.4. Only this computer can reach it. Every
 * answer is written to experiment/review/answers.json exactly as typed.
 * ANSWERS_FILE lets a test write somewhere else.
 */
import { createServer } from "node:http";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const file = process.env.ANSWERS_FILE ?? join(here, "..", "answers.json");
const port = Number(process.env.PORT ?? 8793);
const read = () => (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { occupant: "human", alias: "expert", answers: {} });

createServer(async (request, response) => {
  const send = (status, type, body) => response.writeHead(status, { "content-type": `${type}; charset=utf-8`, "cache-control": "no-store" }).end(body);
  try {
    // Another page open in the browser must not be able to write here.
    if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(request.headers.host)) return send(403, "text/plain", "Only from this computer");
    if (request.method === "GET" && request.url === "/") return send(200, "text/html", readFileSync(join(here, "index.html")));
    if (request.method === "GET" && request.url === "/answers") return send(200, "application/json", JSON.stringify(read()));
    if (request.method === "PUT" && request.url === "/answers") {
      if (request.headers["content-type"] !== "application/json") return send(415, "text/plain", "JSON only");
      let body = "";
      for await (const part of request.setEncoding("utf8")) if ((body += part).length > 50_000) return send(413, "text/plain", "Too long");
      const { id, option, clear, why } = JSON.parse(body);
      if (!/^[1-8]$/.test(id)) return send(400, "text/plain", "Unknown case");
      const all = read();
      const now = new Date().toISOString();
      all.answers[id] = { option, clear, why, firstSavedAt: all.answers[id]?.firstSavedAt ?? now, savedAt: now };
      writeFileSync(`${file}.tmp`, `${JSON.stringify(all, null, 2)}\n`);
      renameSync(`${file}.tmp`, file);
      return send(200, "application/json", "{}");
    }
    return send(404, "text/plain", "Not found");
  } catch (error) {
    return send(500, "text/plain", String(error));
  }
}).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}`));
