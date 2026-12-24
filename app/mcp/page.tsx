import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { McpPage, type McpUi } from "@/components/mcp/McpPage";
import { mcpConfig } from "@/lib/mcp/config";
import { isPublic } from "@/lib/mcp/core";
import { mcpStrings } from "@/lib/mcp/strings";
import { mcpTools } from "@/lib/mcp/tools";
import Link from "next/link";

const t = mcpStrings[mcpConfig.lang];
const title = t.title(mcpConfig.name);
const description = t.metaDescription(mcpConfig.name);

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/mcp" },
  openGraph: { type: "website", title, description, url: "/mcp" },
};

// Vzhled podle designu projektu: uprav třídy, ne společné komponenty.
const ui: McpUi = {
  wrap: "",
  h1: "text-3xl font-bold",
  lead: "mt-4 text-lg text-gray-300",
  h2: "mt-12 text-xl font-bold",
  h3: "font-bold",
  text: "text-gray-300 leading-relaxed",
  muted: "text-gray-400",
  card: "rounded-lg border border-gray-700 p-4",
  code: "rounded-lg border border-gray-700 bg-gray-950 p-3 font-mono",
  button: "inline-flex min-h-11 items-center justify-center rounded-lg border border-amber-400 px-4 text-sm font-semibold text-amber-400 hover:bg-gray-800 disabled:opacity-60",
  link: "text-amber-400 underline",
  input: "min-h-11 rounded-lg border border-gray-500 bg-gray-950 px-3 text-white",
};

export default function Page() {
  if (!isPublic(mcpConfig, mcpTools)) notFound();
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <p className="mb-8 text-sm"><Link href="/" className={ui.link}>← {mcpConfig.name}</Link></p>
      <McpPage config={mcpConfig} tools={mcpTools} ui={ui} />
    </main>
  );
}
