# Přihlášení e-mailem bez hesla

Obecné části, které nepotřebují databázi: `tokens.ts` (náhodné tokeny a otisky), `cookies.ts` (`__Host-` cookie relace), `origin.ts` (ochrana proti CSRF), `mail.ts` (odeslání přes UCA). Starter databázi nemá, tabulky a cesty si proto projekt doplní podle postupu níže. Celá implementace: DemoÚčet.cz, `lib/auth/` a `test/auth.test.ts`.

## Tabulky
- `users`: ověřený e-mail (unikátní, malými písmeny), čas ověření.
- `auth_tokens`: `token_hash`, `purpose`, `email`, `user_id`, `expires_at`, `used_at`.
- `sessions`: `token_hash`, `user_id`, `last_seen_at`, `verified_at`, `expires_at`, `revoked_at`.
- `security_events`: druh události a čas. Bez IP adres, klíčů a tokenů.

## Pravidla
1. **Otevření odkazu nic nemění.** Skenery v poště odkazy otevírají samy. Stránka ukáže, co se stane, a token spotřebuje až tlačítko (POST).
2. Token je ve fragmentu (`/potvrdit#t=…`), takže se nedostane do logu serveru ani do hlavičky Referer. Stránka ho z adresy hned odstraní (`history.replaceState`) a nenačítá analytiku.
3. Token má jeden účel, krátkou platnost a platí jednou. Spotřebujte ho jedním `UPDATE … WHERE used_at IS NULL AND purpose = … RETURNING` ve stejné transakci jako samotnou změnu.
4. Odpověď na žádost o odkaz je vždy stejná, ať adresa účet má, nebo ne. E-mail posílejte až po odpovědi, jinak to prozradí čas.
5. Limity: na IP adresu (429), na adresu příjemce a na den (potichu).
6. Relace: nový token při každém přihlášení, konec po nečinnosti i po pevné době. Citlivé změny chtějí čerstvé přihlášení (`verified_at`).
7. Účet určuje jen databáze podle cookie, nikdy údaj z požadavku.
8. Kontakt, který nikdo neověřil, nesmí sloužit k přihlášení ani obnově.
9. Obnova po úniku odvolá všechny klíče i relace. Běžné přihlášení ne.

## API klíče
Zobrazte je jednou, uložte otisk a poslední čtyři znaky. Víc pojmenovaných klíčů na účet dovolí výměnu bez výpadku: vytvořit nový, ověřit, odvolat starý. Celý klíč nikdy neposílejte e-mailem.

## Env
`UCA_BASE_URL`, `UCA_MAIL_TOKEN` (jen scope `mail:transactional`). Projekt musí mít v UCA záznam v `config/transactional_mail.php` s povoleným původem odkazů.

## Co otestovat
Opakované použití, prošlý token, token s jiným účelem, dvě souběžná potvrzení, cizí původ, vymyšlená cookie, odvolaná relace, stejná odpověď pro neznámou adresu, `GET` bez účinku.
