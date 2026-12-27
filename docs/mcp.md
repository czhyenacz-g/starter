# MCP server projektu

Každý veřejný projekt má server, přes který z něj můžou číst AI asistenti (Claude, ChatGPT, Cursor). Ve výchozím stavu jen čtení, bez přihlášení. Nástroj, který něco mění, musí mít `writes: true`. Když k tomu chce klíč, má i `needsKey: true` a oprávnění si ověří sám z hlavičky `Authorization`.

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
4. Spusť `npm run mcp:server-json`, `npm test` a `npm run build`.
5. Odkaz „Pro AI (MCP)“ patří do patičky.

Pojistka: dokud konfigurace obsahuje `PROJECT_…`, `TODO` nebo je jinak neúplná, vracejí všechny adresy 404.

## Co přes MCP nikdy nevydávat

Osobní údaje, neveřejné záznamy, administraci, účty, proměnné prostředí, interní reporty. Žádné SQL ani příkazy od uživatele a žádné stahování zadaných adres. Žádné zápisy.

## Měření

Do logu se píše řádek `{"log":"mcp",…}` s názvem nástroje, výsledkem, dobou a názvem klienta. Obsah dotazů se neukládá. Vercel Analytics dostává událost jen od skutečných klientů, vlastní testy posílají hlavičku `x-mcp-source: test`, `monitor` nebo `web-demo`.

Tvar řádku neměň. Centrální sběrač čte tyto řádky z logů hostingu, počítá denní součty a posílá je do interního přehledu. V projektu proto není žádný klíč a výpadek měření web ani MCP neovlivní. Klient se v přehledu dělí na skutečné použití, kontroly katalogů, roboty a vlastní testy.

## Spuštění a registrace

Až když projekt opravdu běží na své doméně a není `noindex`:

1. `npm run mcp:check` projde produkci skutečným MCP klientem. Kód 2 znamená neveřejný nebo nedokončený projekt, ten se neregistruje.
2. Přidej projekt do centrální evidence MCP serverů. Tím se zapne denní kontrola dostupnosti, měření i záznam ve veřejném katalogu.
3. Zveřejni `server.json` v oficiálním MCP Registry (`mcp-publisher`). Glama, MCP Harbor, PulseMCP a další katalogy si server převezmou odtud, ručně se tam nepodává.
4. Zdarma přes formulář: mcpservers.org a MCPizy. Awesome Remote MCP Servers bere pull requesty, server musí být nejdřív na Glamě a web na ni musí odkazovat.
5. Server, který vrací jen informace o webu, stačí v Registry. Do ručně spravovaných katalogů ho neposílej.

Před každým podáním ověř, že záznam neexistuje. Odeslaná žádost není zveřejnění: stav změň až po načtení veřejného záznamu. Nic neplať, neobcházej CAPTCHA a nezaškrtávej marketingové souhlasy.

## Změna serveru

`registryName` se po registraci nemění. Při změně nástrojů, popisu nebo přihlášení zvyš `version`, spusť `npm run mcp:server-json` a po nasazení vydej novou verzi v Registry. Vydaná verze už nejde upravit.

## Známé potíže

Doména za WEDOS Protection může klientům s `User-Agent: node` vracet 401. Výjimka pro cestu `/api/mcp` se nastavuje v administraci WEDOS Global jako Combo Rule, ta je jen ve vyšším tarifu.

## Plugin pro ChatGPT

Volitelný krok navíc, jen když má pro uživatele skutečnou hodnotu. Postup a vypnutá šablona: [chatgpt-plugin.md](chatgpt-plugin.md).
