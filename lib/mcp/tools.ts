import type { McpTool } from "./core.ts";

// get_project_info a get_important_links přidává core.ts samo. Sem patří jen nástroje nad daty a logikou, které web už má.
// Když žádné nejsou, nech pole prázdné. Vzor (importuj z "zod" a z ./core.ts):
//
// defineTool({
//   name: "search_articles",
//   title: "Hledání článků",
//   description: "Searches published articles by keyword. Returns title, date and URL. Up to 10 results.",
//   about: "Najde vydané články podle slova.",
//   input: z.object({ query: z.string().trim().min(2).max(80).describe("Hledané slovo") }),
//   example: { query: "praha" },
//   run: ({ query }) => ({ articles: searchArticles(query).slice(0, 10) }),
// }),
export const mcpTools: McpTool[] = [];
