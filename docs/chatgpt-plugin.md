# Plugin pro ChatGPT (volitelné)

MCP server má každý veřejný projekt. Plugin v katalogu ChatGPT je navíc a dělá se jen tam, kde má pro uživatele ChatGPT skutečnou hodnotu. Ve starteru je vypnutý: šablona `templates/chatgpt-plugin/` obsahuje slovo DOPLNIT a sestavení ji odmítne. Vzorem je ČeskéMenu (`levnemenu-cz/chatgpt-plugin`, `docs/CHATGPT_PLUGIN.md`).

Pravidla ověřena 24. 12. 2026. Před dalším pluginem je zkontroluj znovu, mění se: [odeslání](https://developers.openai.com/plugins/deploy/submission.md), [pravidla](https://developers.openai.com/plugins/plugin-guidelines.md), [chyby při kontrole](https://developers.openai.com/plugins/deploy/submission-errors.md).

## Má to smysl?

- Data se mění, takže je ChatGPT sám nezná.
- Lidé se na ně ptají v běžné řeči a často.
- Odpověď je užitečná už v konverzaci, ne až po kliknutí.
- Data smíme takto předávat dál. Neoficiální napojení na cizí službu OpenAI neschválí.

Když některý bod neplatí, zůstaň u běžného MCP.

## Co musí umět server

- Veřejné HTTPS a Streamable HTTP. Bez přihlášení je `auth.type` `none`.
- Každý nástroj má anglický popis (kdy použít, kdy ne, co znamená prázdný výsledek) a všechny tři anotace `readOnlyHint`, `destructiveHint`, `openWorldHint`. K nim `outputSchema`.
- Nechce přesnou polohu ani osobní údaje. Místo zadává uživatel slovem.
- V textech není API klíč, ceník ani předplatné.
- Limit na IP počítá s tím, že ChatGPT volá za všechny ze společných adres.
- OpenAI kontroluje všechny nástroje na adrese. Když některý nevyhovuje a jiní klienti ho potřebují, přidej druhou adresu téhož serveru jen s vhodnými nástroji. Provoz z ChatGPT se pak v měření pozná podle adresy (`source: "chatgpt"`).

## Postup

1. Zkopíruj `templates/chatgpt-plugin` do `chatgpt-plugin`, vyplň ho a přidej čtvercové ikony `assets/logo.png` a `assets/icon.png` (48 až 4096 px).
2. Připrav stránku `/chatgpt` s příklady, omezeními, kontaktem a krátkým anglickým textem. V ochraně osobních údajů popiš, co od asistenta dostáváš, co ukládáš a jak dlouho.
3. Napiš 5 pozitivních a 3 negativní scénáře. Musí platit i v den, kdy data nejsou.
4. Spusť `python3 scripts/build-chatgpt-plugin.py chatgpt-plugin`. Zkontroluje balíček i živé adresy a vytvoří ZIP v `.tokens/chatgpt-plugin/`.
5. V [portálu OpenAI](https://platform.openai.com/plugins) nahraj ZIP a zvol Connect. Portál ukáže token pro `/.well-known/openai-apps-challenge`. Vrať ho jako prostý text, bez tokenu ať adresa vrací 404.
6. Natoč skutečné používání v ChatGPT a sestav balíček s `--video URL`.
7. Odešli ke kontrole. Po schválení plugin zveřejni a teprve potom o něm piš jako o dostupném.

## Co musí udělat člověk

Ověřit svou identitu u OpenAI, přihlásit se do portálu, natočit video ve svém ChatGPT a potvrdit prohlášení při odeslání.
