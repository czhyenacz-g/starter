# Starter — instrukce pro Claude

Tento repozitář je šablona pro rychlé zakládání nových Next.js projektů.
Hynek řekne název a nápad → Claude udělá vše ostatní.

---

## Problem First — produktový princip

Každý projekt začíná problémem zákazníka, ne seznamem funkcí:
`Problem → Awareness → Solution → Action`. Pravidlo, otázky před novou funkcí,
zásady pro homepage a pro autonomní agenty jsou v `PRODUCT_PRINCIPLES.md`.
U nového projektu nejdřív stručně vyplň `PRODUCT_ANALYSIS.md`, homepage piš
podle něj.

---

## Human Maintainability First

Kód vytvořený pomocí AI musí být srozumitelný, udržovatelný a opravitelný člověkem i bez použití AI.

- Jasné názvy, přímý tok dat, málo vrstev a závislostí. Komentář říká proč, ne co.
- Čitelné migrace, testy hlavních pravidel, typy a lint bez výjimek.
- Chyba se ohlásí. Žádné tiché náhradní cesty ani ignorované chybové stavy.
- Mrtvý kód se maže hned.
- README modulu řekne, kde data vznikají, kde se kontrolují a co dělat při poruše.

---

## Platforma: Universal Content API (UCA) — čti jako první

Existuje sdílený backend **Universal Content API** (`https://content-api.darbujan.com`,
zdroj: `universalContentApi`), postavený přesně pro tenhle účel: dát každému
projektu založenému z tohoto starteru content/data vrstvu (records + media),
komunitní submissions, assety a promo bloky — bez toho, aby si každý projekt
musel stavět vlastní backend/DB.

**Než začneš implementovat nový backend, databázi nebo storage vrstvu,
nejdřív ověř, jestli to už neumí Universal Content API.** Model je jednoduchý:
`Project` → `Collection` (libovolný název, např. `assets`, `promotions`,
`fish-suggestions`) → `Record` (`status: pending|approved|rejected` +
libovolný `data` JSON) → volitelný `Media` navázaný na record. Token je vždy
server-only a scoped na jeden projekt (projekt se odvozuje z tokenu, ne
z URL) — nikdy ho neposílej do klienta.

### Co starter už obsahuje (znovupoužitelné moduly)

| Modul | Kde | Co dělá |
|---|---|---|
| UCA klient | `lib/uca/{client,records,media,types}.ts` | Obecný `getRecords`/`getRecord`/`createRecord`/`uploadMedia` nad libovolnou collection. Server-only (`import "server-only"`). |
| Project config | `app/config/project.ts` | Čistě informativní `projectConfig` — slug/name/domain + `features` přepínače (nic runtime nekontrolují, jen dokumentují, co projekt používá). |
| Assets | `lib/assets/get-assets.ts` | `getAssets()`, `getLatestAsset()`, `getAssetsByTag(tag)` nad UCA collection `assets`. Jen čtení — assety se nahrávají ručně přes UCA admin. |
| Promotions | `lib/promotions/{types,match-route,pick-promotion,get-promotions}.ts` | Banner/seller promo bloky cílené na route (`page_pattern`: `/x` přesně, `/x/*` podstrom, `*` vše), priorita exact > wildcard > global, weighted-random výběr. `getActivePromotionForRoute(placement, pathname)`. |
| AdSlot | `components/promotions/AdSlot.tsx` | Server komponenta, vybere promotion server-side, veškerý vzhled deleguje volajícímu přes `render` prop. Nikde není zapnutá automaticky. |
| Community submissions | `lib/community/{create-submission,get-records}.ts` | `createCommunitySubmission({ collection, data, media })` pro vzor formulář → pending record → volitelný upload. `getApprovedRecords`/`getOwnPendingRecords`. |
| Analytics (first-party) | `lib/analytics/{track-event,anonymous-id,rate-limit}.ts` | Základní stavební kameny pro first-party event log nad UCA (collection `analytics_events`) — bez Google Analytics/Meta Pixel/fingerprintingu. `trackEvent()` je fail-open zápis, `getOrCreateAnonymousId()` je SSR-safe localStorage UUID, `isRateLimited()` je in-memory limiter pro ingest endpoint. Záměrně bez hardcoded whitelistu eventů/tvaru metadata a bez `/api/events` route — to je vždy projekt-specifické, viz referenční implementace v HowToFish.cz (`lib/analytics/`, `app/api/events/route.ts`). |
| Streams | `features/streams/{types,twitch,youtube,kick,index}.ts` | `getLiveStreams(query)` agreguje Twitch/YouTube/Kick, chybějící env = daná platforma se tiše přeskočí (`status: "not-configured"`), chyba jedné nesrazí ostatní. |
| Feedback | `components/FeedbackCallout.tsx` | Jednoduché `<FeedbackCallout email title message />`, bez auth-gatingu. |
| E-maily | `features/mailer/` | `sendMail()` přes Universal Mailer v UCA, pevné šablony cs/en. Bez `UCA_MAIL_TOKEN` se nic neposílá. |
| Platby | `features/payments/` | Universal Payments v UCA: `createOrder`, `readPaymentWebhook`, `paidUntil`, tlačítka. CZK převodem i virtuální VCZK. **Vlastní platební bránu, párování ani evidenci zůstatků nezakládat.** Bez `UCA_PAYMENTS_TOKEN` je vypnuté. |
| MCP server | `lib/mcp/`, `components/mcp/`, `app/mcp`, `app/api/mcp`, `app/mcp.json`, `app/llms.txt` | Veřejný server pro AI asistenty, jen čtení. Zapne se sám, jakmile je vyplněný `lib/mcp/config.ts`; do té doby vrací 404. Postup: `docs/mcp.md`. |
| Sociální sítě | `features/social/uca-social.ts` | Předá zveřejněný obsah do UCA Social. **Sociální publikování vždy přes UCA Social. Nevytvářet vlastní publikační implementace ani nepožadovat lokální Facebook Page tokeny.** Approve once, publish everywhere: zveřejněný článek je schválený i pro sdílení. Postup v `features/social/README.md`. |
| Steam auth | `features/steam-auth/README.md` | **Pouze dokumentace, žádný kód** — vyžaduje vlastní DB, viz níže. |

### Jak zapínat/vypínat features

`app/config/project.ts` je jediné místo, kde je na první pohled vidět, co
projekt používá — `projectConfig.features.*` ale sám o sobě nic nezapíná,
je to jen čitelný přehled pro tebe i pro budoucí Claude Code session. Zapnutí
featury reálně znamená: nastavit potřebné env proměnné a začít modul
importovat/používat ve stránkách. Nezapomeň si přepínač i reálně nastavit na
`true`, ať zůstane pravdivý.

### ENV proměnné

Viz `.env.example`. Minimum pro UCA: `UCA_BASE_URL`, `UCA_PROJECT_SLUG`,
`UCA_API_TOKEN`. Zbytek (`STEAM_*`, `TWITCH_*`, `YOUTUBE_API_KEY`, `KICK_*`)
jen pokud danou feature projekt opravdu používá.

### Steam auth — proč není implementovaný

Steam login vyžaduje vlastní databázi pro uživatele (nickname/avatar/
is_blocked) a starter má záměrně zůstat bez DB závislosti. `features/
steam-auth/README.md` popisuje ověřený integrační postup (OpenID login,
callback, HMAC session cookie, DB lookup) — implementuj ho až když ho
projekt reálně potřebuje, ne dopředu.

### Co NEkopírovat z jiných projektů bez potřeby

Konkrétní byznys logika, design a obsah (typy postav, herní entity,
affiliate kampaně, konkrétní texty) z jiných projektů (např. HowToFish.cz)
do starteru ani do nového projektu nepatří, pokud to nový projekt reálně
nepotřebuje. Starter dává infrastrukturu, ne vzhled ani obsah — viz
`docs/STARTER.md` pro rychlý postup založení nového projektu a krátký popis
každého modulu.

---

## Nastavení nového MacBooku (udělat jednou)

Bez těchto nástrojů Claude nemůže plně automatizovat zakládání projektů.
Projdi kroky v tomto pořadí.

### 1. Xcode Command Line Tools (git, make, atd.)
```bash
xcode-select --install
```

### 2. Homebrew (package manager)
```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

### 3. Node.js (přes nvm — správa verzí)
```bash
brew install nvm
# přidej do ~/.zshrc:
export NVM_DIR="$HOME/.nvm"
[ -s "/opt/homebrew/opt/nvm/nvm.sh" ] && \. "/opt/homebrew/opt/nvm/nvm.sh"
# pak:
source ~/.zshrc
nvm install --lts
nvm use --lts
```

### 4. GitHub CLI
```bash
brew install gh
gh auth login
# → zvolí: GitHub.com → HTTPS → Login with a browser
```

### 5. Vercel CLI
```bash
npm i -g vercel
vercel login
# → přihlásí přes browser
```

### 6. SSH klíč pro GitHub (pro git push)
```bash
ssh-keygen -t ed25519 -C "tvuj@email.cz"
# Enter třikrát (výchozí cesta, bez hesla)
cat ~/.ssh/id_ed25519.pub
# zkopíruj výstup a přidej na github.com/settings/keys
```

### 7. Git konfigurace
```bash
git config --global user.name "darbujan"
git config --global user.email "tvuj@email.cz"
```

### 8. Vercel — napoj GitHub účet
Na vercel.com → Settings → Git → Connect GitHub účet `czhyenacz-g`.
Zaškrtni "Auto-deploy on push" pro všechna repozitáře.

### Ověření že vše funguje
```bash
node --version      # v20+
git --version       # 2.x
gh auth status      # Logged in to github.com
vercel whoami       # tvoje jméno na Vercel
```

---

## Stack

- **Next.js 15** (App Router)
- **React 19**
- **TypeScript**
- **Tailwind CSS**
- **Vercel Analytics** (`@vercel/analytics`)
- **GoatCounter** (volitelně, nastavit v `app/config/analytics.ts`)
- Deploy: **Vercel** (auto-deploy z GitHubu na push do `main`)

---

## Tokeny (API přístupy)

Uloženy v `~/PhpstormProjects/starter/.tokens` — soubor není commitován (.gitignore).

Obsahuje:
- `GITHUB_TOKEN` — pro vytváření GitHub repozitářů přes API
- `VERCEL_TOKEN` — pro vytváření a deploy Vercel projektů přes API

Před každou akcí načti tokeny:
```bash
source ~/PhpstormProjects/starter/.tokens
```

---

## Jak založit nový projekt

### 1. Zkopíruj starter

```bash
cp -r ~/PhpstormProjects/starter ~/PhpstormProjects/PROJEKT_NAZEV
cd ~/PhpstormProjects/PROJEKT_NAZEV
rm -rf .git node_modules .next
```

### 2. Nahraď placeholdery

V celém projektu vyhledej a nahraď:
- `PROJECT_NAME` → název projektu (např. "Kolik piv to je?")
- `PROJECT_DESCRIPTION` → jeden řádek co to dělá
- `PROJECT_DOMAIN` → doména (např. `kolikpiv.cz`) nebo zatím `TODO`

Soubory kde se placeholdery vyskytují:
- `app/layout.tsx` — metadata (title, description, OG)
- `app/page.tsx` — hlavní stránka
- `app/api/og/route.tsx` — OG image
- `app/sitemap.ts` — SITE_URL
- `app/robots.ts` — sitemap URL
- `package.json` — `"name"` pole
- `app/config/project.ts` — název, doména a `PROJECT_SLUG` (malá písmena a pomlčky). Slug nahraď jen tady, hromadné nahrazení by rozbilo proměnnou `UCA_PROJECT_SLUG`
- `lib/mcp/config.ts` — popis česky i anglicky, problém, cílová skupina, jazyk, trh, co web umí, důležité odkazy, příklady dotazů a `visibility` (`public`, nebo `private` u soukromého a interního projektu)

Potom spusť `node scripts/mcp-server-json.ts` a `npm test`. Test neprojde, dokud v konfiguraci MCP zůstane text ze šablony.

### 3. Inicializuj Git a pushnui na GitHub

```bash
git init
git add .
git commit -m "init"
# Vytvoř repo na github.com/czhyenacz-g (nebo přes gh CLI):
gh repo create czhyenacz-g/PROJEKT_NAZEV --public --source=. --push
```

Pokud `gh` není nainstalované:
```bash
brew install gh
gh auth login
```

### 4. Napoj Vercel

Buď automaticky (pokud je Vercel napojený na GitHub org) — stačí push.

Nebo manuálně:
```bash
npm i -g vercel
vercel login
vercel --prod
```

### 5. Nainstaluj závislosti a spusť lokálně

```bash
npm install
npm run dev
# → http://localhost:3000
```

---

## Struktura projektu

```
app/
  layout.tsx          # Root layout, metadata, analytics
  page.tsx            # Hlavní stránka
  sitemap.ts          # /sitemap.xml
  robots.ts           # /robots.txt (odkazuje na sitemap)
  globals.css         # Tailwind direktivy
  config/
    analytics.ts      # GoatCounter kód
  api/
    og/
      route.tsx       # Dynamický OG image endpoint
```

---

## Povolení: konverze obrázků do WebP

Nástroj `cwebp` (a obdobné čistě lokální konverzní nástroje) smí Claude používat bez ptaní
na povolení ve všech projektech založených z tohoto starteru — včetně kopírování/přesouvání
zdrojových i výstupních souborů obrázků v rámci `public/`. Jde jen o lokální konverzi
souborů v repu, ne o destruktivní ani sdílenou akci, proto nepotřebuje explicitní souhlas
pokaždé znovu.

---

## Konvence

- **Tmavý theme**: `bg-gray-900 text-white` na body (v layout.tsx)
- **Max šířka obsahu**: `max-w-md` nebo `max-w-lg` + `mx-auto`
- **Barvy**: amber pro akcenty (`text-amber-400`, `bg-amber-600`)
- **Jazyk**: česky, neformální tón
- **Komponenty**: pokud je stránka interaktivní, přidej `"use client"` komponentu do `app/components/`
- **Sdílení**: OG image přes `/api/og` s query params (`title`, `sub`, vlastní)

---

## E-mail

**Odesílání** obstará Universal Mailer v UCA (`features/mailer/README.md`). Nová schránka není potřeba, příjemce uvidí jméno projektu a společnou adresu.

**Příjem** na vlastní doméně je nepovinný, jen když mají lidé psát na `info@DOMENA.cz`. Nastavuje se přesměrování e-mailu přes **Zoho Mail** (bezplatný plán, vlastní doména).

### Postup
1. Přihlas se na [zoho.com/mail](https://www.zoho.com/mail/) (účet Hynek)
2. Přidej doménu: Settings → Domains → Add Domain → zadej `DOMENA.cz`
3. Ověř doménu přidáním TXT záznamu do DNS (Zoho zobrazí přesnou hodnotu)
4. Nastav MX záznamy dle instrukcí Zoho (obvykle `mx.zoho.eu`)
5. Vytvoř aliasy / přesměrování: Settings → Email Forwarding → přidej `info@DOMENA.cz` → přesměruj na `redakce@sokujiciodhaleni.cz`

### Checklist pro příjem e-mailů
- [ ] Doména přidána a ověřena v Zoho Mail
- [ ] MX záznamy nastaveny v DNS
- [ ] Přesměrování `info@DOMENA.cz → redakce@sokujiciodhaleni.cz` funguje

---

## Checklist pro nový projekt

- [ ] Nahrazeny všechny `PROJECT_*` placeholdery
- [ ] Vyplněný `PRODUCT_ANALYSIS.md` (co není ověřené, je označené jako hypotéza)
- [ ] Homepage říká, pro koho projekt je, jaký problém řeší a co má návštěvník udělat
- [ ] `package.json` má správné `"name"`
- [ ] `npm install` proběhl
- [ ] `npm run dev` funguje na localhost:3000
- [ ] Git repo vytvořeno a pushnuté
- [ ] Vercel nasadil — URL funguje
- [ ] OG image funguje: `https://DOMENA/api/og?title=Test`
- [ ] Sitemap funguje: `https://DOMENA/sitemap.xml` (a `/robots.txt` na ni odkazuje)
- [ ] Posílá-li projekt e-maily: přidaný v UCA → E-maily → Projekty, `UCA_MAIL_TOKEN` nastavený, zkušební zpráva dorazila
- [ ] Nepovinně: přesměrování `info@DOMENA.cz` přes Zoho Mail

MCP server (jen veřejné projekty, postup v `docs/mcp.md`):

- [ ] MCP konfigurace odpovídá projektu.
- [ ] MCP neobsahuje placeholdery starteru.
- [ ] MCP server funguje v produkci.
- [ ] Dokumentace odpovídá skutečným nástrojům.
- [ ] MCP nezpřístupňuje neveřejná data.
- [ ] `npm run mcp:check` proti produkci končí větou „Připraveno k registraci“.
- [ ] Projekt je v centrální evidenci MCP serverů: denní kontrola, měření i veřejný katalog.
- [ ] V centrálním přehledu je vidět první volání.
- [ ] Server je v oficiálním MCP Registry a stav ostatních katalogů se sleduje v evidenci.

---

## MCP server: trvalé pravidlo

Každý nový veřejný projekt musí obsahovat funkční MCP server a aktuální veřejnou MCP dokumentaci. Při implementaci nové veřejné funkcionality vždy vyhodnoť, zda má praktický smysl zpřístupnit ji prostřednictvím MCP. Maximálně využívej existující aplikační logiku. Nevytvářej komplexní funkcionalitu pouze kvůli MCP. Při změnách udržuj metadata, popisy nástrojů, dokumentaci a registrační podklady aktuální. Respektuj principy Problem First a KISS.

Při založení každého nového veřejného projektu připrav funkční MCP, dokumentaci, metadata, centrální měření a registrační podklady. Po skutečném spuštění produkce ověř MCP klientem, přidej projekt do centrální evidence a zahrň jej do procesu bezplatných MCP registrací. Neveřejné projekty nikdy automaticky nepublikuj.

---

## Vzorový projekt

Referenční implementace: `~/PhpstormProjects/kolikpiv.cz/kolikpiv/`

Obsahuje příklady:
- Kalkulačka s výsledkem a sdílením
- Dynamický OG image s parametry
- Share text s URL params
- GoatCounter + Vercel Analytics
- QR kód generování
- LocalStorage pro uložení nastavení

## Průběžné ukládání práce

Session může kdykoli skončit (paměť, výpadek). U delší práce proto veď
`~/.cache/<úkol>/STATE.md`: zadání, co je hotové, další krok. Zapisuj po
každém uceleném kroku a po přerušení ho přečti jako první. Hotové a
otestované části průběžně commituj. Build, testy a lint spouštěj přes
`npm run`, po sobě.
