# Pravidla pro AI agenty

Platí pro starter i pro každý projekt, který z něj vznikne. Technické postupy
jsou v [CLAUDE.md](CLAUDE.md).

- **Problem First:** před novou funkcí, stránkou nebo obsahem projdi otázky v [PRODUCT_PRINCIPLES.md](PRODUCT_PRINCIPLES.md). Bez jasných odpovědí patří nápad do backlogu jako hypotéza. Netýká se oprav chyb, bezpečnosti a údržby.
- **Reuse First:** než začneš stavět vlastní službu, projdi společné služby UCA (`docs/SERVICES.md` v repozitáři universal-content-api). E-maily vždy přes `features/mailer/`, žádné vlastní SMTP, Resend ani schránka.
- Nový projekt má vyplněný [PRODUCT_ANALYSIS.md](PRODUCT_ANALYSIS.md) dřív, než vznikne homepage.
- Co web slibuje, musí fungovat. Plánované funkce označ jako plánované.

## Spuštění a distribuce

Produkt není dokončen pouze implementací. Součástí spuštění je dohledatelnost, distribuce, funkční kontakt a měření skutečného využívání.

- **Kontakt:** poptávku nejdřív ulož (Universal Content API), teprve potom posílej upozornění. Výpadek e-mailu ji nesmí zahodit. Použij sdílené upozornění přes `human-requests`, nestav další odesílání.
- **Bezpečné e-maily:** pevný předmět, cizí text jen v těle jako prostý text, limit na formulář, žádné klíče ani tokeny. Na neověřené adresy nic neposílej.
- **Ověření:** formuláře a upozornění vyzkoušej na produkci s označenými testovacími údaji. Přijetí SMTP serverem není doručení do schránky.
- **Katalogy a registry:** veď jeden dokument s texty a stavem žádostí. Nejdřív ověř, že záznam neexistuje. Odeslaná žádost není zveřejnění. Nic neplať a neobcházej ochrany.
- **MCP server:** každý veřejný projekt má funkční MCP server a aktuální dokumentaci na `/mcp` (postup: [docs/mcp.md](docs/mcp.md)). U každé nové veřejné funkce zvaž, jestli ji má smysl zpřístupnit nástrojem nad existující logikou. Soukromý projekt má `visibility: "private"`. Při založení každého nového veřejného projektu připrav funkční MCP, dokumentaci, metadata, centrální měření a registrační podklady. Po skutečném spuštění produkce ověř MCP klientem, přidej projekt do centrální evidence a zahrň jej do procesu bezplatných MCP registrací. Neveřejné projekty nikdy automaticky nepublikuj.
- **MCP Registry:** server publikuj ho v oficiálním MCP Registry (`server.json`, `mcp-publisher`), řada katalogů z něj přebírá data. Při změně nástrojů nebo přihlášení vydej novou verzi, jinak ne.
- **Měření:** sleduj aktivaci (první skutečné použití) a návrat, ne jen návštěvy. Vlastní testy z čísel vynech.
- **KISS:** monitoring a reporty přidej do stávajících úloh, nestav nový systém.
