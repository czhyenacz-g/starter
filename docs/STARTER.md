# Starter — kuchařka pro nový projekt

Krátký postup, ne manuál. Detaily o jednotlivých modulech viz `CLAUDE.md`.

## 1. Zkopíruj starter
```bash
cp -r ~/PhpstormProjects/starter ~/PhpstormProjects/PROJEKT_NAZEV
cd ~/PhpstormProjects/PROJEKT_NAZEV
rm -rf .git node_modules .next
```

## 2. Uprav project config
`app/config/project.ts` — nastav `slug`/`name`/`domain` a zapni jen ty
`features`, které projekt skutečně používá (žádný z nich nic sám o sobě
nezapíná/nevypíná v kódu — je to jen čitelný přehled pro tebe i Claude Code).

Nahraď i zbylé `PROJECT_*` placeholdery v `app/layout.tsx`, `app/page.tsx`,
`app/api/og/route.tsx`, `package.json`.

Vyplň `PRODUCT_ANALYSIS.md`, stačí pár vět. `AGENTS.md` a
`PRODUCT_PRINCIPLES.md` nech beze změny, nový projekt je přebírá.

## 3. Založ projekt v UCA
V `universalContentApi` Filament adminu:
- vytvoř `Project` (stejný `slug` jako v `app/config/project.ts`),
- vytvoř `ApiToken` se scopy, které potřebuješ (typicky `records:read`,
  `records:create`, `media:upload`),
- collections (`assets`, `promotions`, vlastní komunitní typy) se
  zakládají samy při prvním zápisu / nebo ručně v adminu — žádná
  migrace v UCA není potřeba.

## 4. Nastav env
```bash
cp .env.example .env.local
```
Vyplň aspoň `UCA_BASE_URL`, `UCA_PROJECT_SLUG`, `UCA_API_TOKEN`. Zbytek
jen pokud danou feature používáš.

## 5. Zapni features, které potřebuješ

**Assets** (`lib/assets/`) — vlastní obrázky/soubory nahrané přes UCA
admin. `getLatestAsset()`, `getAssets()`, `getAssetsByTag(tag)`. Typicky
pro: "vezmi poslední nahraný screenshot a použij ho jako pozadí/podklad".

**Promotions** (`lib/promotions/`) — banner/seller promo bloky cílené na
konkrétní route (`page_pattern`: přesná cesta, `/x/*` podstrom, nebo `*`
vše), s weighted-random výběrem při víc kandidátech na stejnou route.
`getActivePromotionForRoute(placement, pathname)` vybírá server-side —
browser nikdy nedostane celý seznam kandidátů. `components/promotions/
AdSlot.tsx` je připravený render-prop wrapper (žádný vlastní vzhled).

**Steam auth** — NENÍ implementováno (vyžaduje DB). Viz
`features/steam-auth/README.md` pro ověřený integrační postup, až ho
budeš skutečně potřebovat.

**Platby** (`features/payments/`): prodej služby za koruny převodem nebo za
virtuální VCZK přes Universal Payments v UCA. Postup, ukázka objednávky,
potvrzení i zapnutí služby bez databáze je v `README.md` tamtéž.

**Přihlášení e-mailem** (`features/passwordless-auth/`): jednorázový odkaz
místo hesla, relace v cookie, správa API klíčů. Hotové jsou části bez
databáze (tokeny, cookies, kontrola původu), tabulky a
bezpečnostní pravidla popisuje `README.md` tamtéž. Zapínejte ho, jen když
projekt opravdu potřebuje účty.

**E-maily** (`features/mailer/`): `sendMail({ kind, to, lang, … })` přes
Universal Mailer v UCA. Projekt nepotřebuje schránku, SMTP ani účet u jiné
služby, stačí `UCA_MAIL_TOKEN`. Bez něj se nic neposílá.

**Sociální sítě** (`features/social/`): zveřejněné články předá do UCA
Social, která je sdílí bez dalšího schvalování. Vlastní publikační kód ani
token Facebook stránky projekt nemá.

**Streams** (`features/streams/`) — Twitch/YouTube/Kick "kdo právě
streamuje [hru/kategorii]". `getLiveStreams(query)` agreguje všechny tři,
chybějící env proměnné = daná platforma se tiše přeskočí, chyba jednoho
providera nesrazí ostatní.

**Community submissions** (`lib/community/`) — `createCommunitySubmission
({ collection, data, media })` pro opakující se pattern "formulář →
UCA record (status pending) → volitelný upload". `getApprovedRecords`/
`getOwnPendingRecords` pro veřejný seznam + soukromý pending seznam
vlastníka (server-side filtr, nikdy client-side).

**Feedback** (`components/FeedbackCallout.tsx`) — jednoduché `<FeedbackCallout
email="..." title="..." message="..." />`, žádná auth-gating logika
(starter defaultně nemá auth).

## 6. Více jazyků (volitelné)
Jen když má projekt doložené publikum v druhém jazyce. Jednojazyčný projekt nic z toho nepotřebuje.

- **Jazyk nese adresa.** Hlavní jazyk zůstane na původních adresách, další dostane prefix (`/en`). Bez přesměrování podle IP a bez cookie.
- **Jedna stránka, ne dvě aplikace.** Sdílená komponenta dostane `lang`, trasy v obou jazycích ji jen zavolají. Pro správný `<html lang>` mají jazyky vlastní kořenový layout (`app/(cs)/layout.tsx`, `app/en/layout.tsx`).
- **Texty vedle sebe:** `t("česky", "english")` se dvěma povinnými parametry. Chybějící překlad pak odhalí TypeScript. Nepřekládejte za běhu.
- **Jeden seznam stránek** s adresou v každém jazyce. Čte ho navigace, přepínač, sitemap, hreflang i měření.
- **Přepínač** vede na stejnou stránku, ne na úvodní. Vyznačte aktivní jazyk a vyzkoušejte ho i na mobilu.
- **Čísla, měna a data** přes `Intl` s jazykem. Měnu nepřepočítávejte, jen ji jinak zapište.
- **Metadata pro každý jazyk zvlášť:** title, description, canonical na sebe, `hreflang` oběma směry a `x-default`, `og:locale`, `og:url`, vlastní OG obrázek a jeho popis. Totéž RSS a strukturovaná data.
- **Sdílení:** text, předmět e-mailu i odkaz v jazyce stránky.
- **Obsah z UCA:** překlad patří do stejného záznamu (pole `en`), aby se verze nerozešly. Bez úplného překladu se v druhém jazyce nic neukáže a nevede na to odkaz.
- **Hlášky z API** překládejte v prohlížeči podle stabilního kódu chyby. Kódy ani rozhraní kvůli jazyku neměňte.
- **Test:** projděte sitemap a hledejte na stránkách znaky a odkazy druhého jazyka. Zkontrolujte, že každá hláška a stránka má obě verze.

## 7. Deploy
```bash
git init && git add . && git commit -m "init"
gh repo create czhyenacz-g/PROJEKT_NAZEV --public --source=. --push
vercel --prod   # nebo auto-deploy z GitHubu, pokud je Vercel napojený
```

Nezapomeň env proměnné nastavit i ve Vercelu (Project Settings → Environment
Variables), ne jen lokálně v `.env.local`.
