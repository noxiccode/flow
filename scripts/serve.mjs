import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const allowed = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/styles.css", ["styles.css", "text/css; charset=utf-8"]],
  ["/app.mjs", ["app.mjs", "text/javascript; charset=utf-8"]],
  ["/tasks.mjs", ["tasks.mjs", "text/javascript; charset=utf-8"]],
  ["/favicon.svg", ["favicon.svg", "image/svg+xml"]]
]);
const port = Number(process.env.PORT || 4173);
createServer(async (req, res) => {
  const route = allowed.get(new URL(req.url, "http://localhost").pathname);
  if (!route || !["GET", "HEAD"].includes(req.method)) {
    res.writeHead(404); res.end("Not found"); return;
  }
  try {
    const body = await readFile(resolve(root, route[0]));
    res.writeHead(200, { "Content-Type": route[1], "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff" });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch {
    res.writeHead(500); res.end("Unable to read resource");
  }
}).listen(port, "127.0.0.1", () => console.log("FLOW: http://127.0.0.1:" + port));
