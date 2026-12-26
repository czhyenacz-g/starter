// Kontrola MCP před registrací: npm run mcp:check [-- https://domena.cz]   (bez adresy se bere produkce z konfigurace)
// Skutečný MCP klient projde seznam nástrojů i každý z nich. Neveřejný nebo nedokončený projekt skončí kódem 2 a nikam se neregistruje.
import { readFileSync } from "node:fs";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { mcpConfig } from "../lib/mcp/config.ts";
import { allTools, configProblems, isPublic, serverJson } from "../lib/mcp/core.ts";
import { mcpTools } from "../lib/mcp/tools.ts";

if (!isPublic(mcpConfig, mcpTools)) {
  console.log(mcpConfig.visibility === "public" ? `Konfigurace není hotová: ${configProblems(mcpConfig, mcpTools).join(", ")}` : "Neveřejný projekt. MCP je vypnuté a nikam se neregistruje.");
  process.exit(2);
}
const base = (process.argv[2] ?? mcpConfig.url).replace(/\/$/, ""), headers = { "x-mcp-source": "test" }, failed: string[] = [];
async function step(name: string, run: () => Promise<void>) {
  try { await run(); console.log(`✓ ${name}`); } catch (error) { failed.push(name); console.log(`✗ ${name}: ${error instanceof Error ? error.message.slice(0, 200) : "chyba"}`); }
}
const must = (ok: unknown, message: string) => { if (!ok) throw new Error(message); };

await step("server.json odpovídá konfiguraci", async () => must(JSON.stringify(JSON.parse(readFileSync(new URL("../server.json", import.meta.url), "utf8"))) === JSON.stringify(serverJson(mcpConfig)), "spusťte npm run mcp:server-json"));
for (const path of ["/mcp", "/mcp.json", "/llms.txt"]) await step(path, async () => {
  const response = await fetch(base + path, { headers }), text = await response.text();
  must(response.status === 200, `HTTP ${response.status}`);
  must(text.includes(`${mcpConfig.url}/api/mcp`), "chybí adresa serveru");
});
await step("MCP klient", async () => {
  const client = new Client({ name: "mcp-check", version: "1.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(`${base}/api/mcp`), { requestInit: { headers } }));
  try {
    const names = (await client.listTools()).tools.map((tool) => tool.name), expected = allTools(mcpConfig, mcpTools);
    must(names.length === expected.length && expected.every((tool) => names.includes(tool.name)), `server nabízí jiné nástroje: ${names.join(", ")}`);
    for (const tool of expected) must(!(await client.callTool({ name: tool.name, arguments: (tool.example ?? {}) as Record<string, unknown> })).isError, `nástroj ${tool.name} vrátil chybu`);
  } finally { await client.close(); }
});
console.log(failed.length ? "\nNeregistrovat, nejdřív opravit." : base === mcpConfig.url ? `\nPřipraveno k registraci: ${mcpConfig.registryName} ${mcpConfig.version}` : "\nMístní kontrola prošla. Před registrací ji zopakujte proti produkci.");
process.exit(failed.length ? 1 : 0);
