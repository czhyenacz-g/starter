# MCP server projektu

Každý veřejný projekt má server, přes který z něj můžou číst AI asistenti (Claude, ChatGPT, Cursor). Jen čtení, bez přihlášení.

| Adresa | Co to je | Soubor |
|---|---|---|
| `/api/mcp` | samotný server (Streamable HTTP) | `app/api/mcp/route.ts` |
| `/mcp` | dokumentace pro lidi | `app/mcp/page.tsx` |
| `/llms.txt`, `/mcp.json` | strojově čitelné informace | `app/llms.txt`, `app/mcp.json` |
| `server.json` v repozitáři | podklad pro MCP Registry | generuje `scripts/mcp-server-json.ts` |

`lib/mcp/core.ts` a `components/mcp/` jsou ve všech projektech stejné. Projektové texty patří do `lib/mcp/config.ts`, nástroje do `lib/mcp/tools.ts`, vzhled do `app/mcp/page.tsx`.

## Nový projekt

1. Vyplň `app/config/project.ts` a `lib/mcp/config.ts`. Jen to, co web opravdu umí.
2. Soukromý nebo interní projekt nastav na `visibility: "private"`. Server, dokumentace, metadata, sitemap i odkaz v patičce pak zůstanou vypnuté.
3. Přidej nástroje, pokud má web data, která jde prohledat. Volej funkce, které už web používá. Každý nástroj má omezený vstup i počet výsledků.
4. Spusť `node scripts/mcp-server-json.ts`, `npm test` a `npm run build`.
5. Odkaz „Pro AI (MCP)“ patří do patičky.

Pojistka: dokud konfigurace obsahuje `PROJECT_…`, `TODO` nebo je jinak neúplná, vracejí všechny adresy 404.

## Co přes MCP nikdy nevydávat

Osobní údaje, neveřejné záznamy, administraci, účty, proměnné prostředí, interní reporty. Žádné SQL ani příkazy od uživatele a žádné stahování zadaných adres. Žádné zápisy.

## Měření

Do logu se píše řádek `{"log":"mcp",…}` s názvem nástroje, výsledkem, dobou a názvem klienta. Obsah dotazů se neukládá. Vercel Analytics dostává událost jen od skutečných klientů, vlastní testy posílají hlavičku `x-mcp-source: test`, `monitor` nebo `web-demo`.

## Kontrola po nasazení

- `/mcp`, `/mcp.json` a `/llms.txt` vracejí 200 a správnou doménu.
- Oficiální klient získá seznam nástrojů a zavolá každý z nich. Samotné otevření `/api/mcp` v prohlížeči jako test nestačí.
- Doména za ochranou WEDOS může blokovat klienty s `User-Agent: node`. Vyzkoušej to a případně nastav výjimku pro `/api/mcp`.
- Projekt přidej do společné kontroly: `python3 /srv/projects/.mcp-rollout/scripts/add-server.py <id> <url> <složka>`.

## Registrace do katalogů

`server.json` musí mít stabilní `registryName`, po registraci se nemění. Při změně nástrojů zvyš `version`. Stav žádostí veď v jednom dokumentu, odeslaná žádost není zveřejnění.
