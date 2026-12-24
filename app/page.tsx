import Link from "next/link";
import { mcpConfig } from "@/lib/mcp/config";
import { isPublic } from "@/lib/mcp/core";
import { mcpTools } from "@/lib/mcp/tools";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md text-center">
        <h1 className="text-3xl font-bold mb-4">PROJECT_NAME</h1>
        <p className="text-gray-400">PROJECT_DESCRIPTION</p>
      </div>
      {/* Při stavbě vlastní patičky odkaz přesuň do ní. */}
      {isPublic(mcpConfig, mcpTools) && (
        <footer className="mt-12 text-sm text-gray-400">
          <Link href="/mcp" className="hover:text-white">Pro AI (MCP)</Link>
        </footer>
      )}
    </main>
  );
}
