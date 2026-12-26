import { projectConfig } from "../../app/config/project.ts";
import type { McpConfig } from "./core.ts";

// Jediný zdroj pravdy pro MCP server, /mcp, /llms.txt, /mcp.json a server.json. Postup: docs/mcp.md.
// Dokud tu zůstane PROJECT_… nebo TODO, vrací všechny tyto adresy 404 a testy nového projektu neprojdou.
export const mcpConfig: McpConfig = {
  id: projectConfig.slug,
  // Soukromý nebo interní projekt: "private". Modul zůstane připravený, ale nic se nezveřejní.
  visibility: "public",
  registryName: `com.darbujan/${projectConfig.slug.toLowerCase().replaceAll("_", "-")}`,
  name: projectConfig.name,
  url: `https://${projectConfig.domain}`,
  lang: "cs",
  country: "CZ",
  description: "PROJECT_DESCRIPTION",
  descriptionEn: "TODO: stejný popis anglicky",
  shortEn: "TODO: anglicky, nejvýš 100 znaků",
  problem: "TODO: jaký problém web řeší (z PRODUCT_ANALYSIS.md)",
  lead: "TODO: co člověk získá, když si server připojí",
  audience: ["TODO: pro koho web je"],
  topics: ["TODO: téma"],
  capabilities: ["TODO: co už dnes opravdu umí"],
  categories: ["TODO: category in English"],
  keywords: ["TODO: keyword in English"],
  links: [{ title: "Úvodní stránka", description: "TODO: co na ní návštěvník najde", url: "/" }],
  examples: ["TODO: dotaz, který jde zodpovědět dostupnými nástroji"],
  examplesEn: ["TODO: the same question in English"],
  dataNote: "TODO: odkud data jsou, jak jsou čerstvá a co v nich chybí",
  dataNoteEn: "TODO: the same in English",
  version: "1.0.0",
};
