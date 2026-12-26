# E-maily přes Universal Mailer

Přihlašovací odkazy, ověření adresy, potvrzení plateb, upozornění a reporty. Odesílá UCA přes Zoho CPaaS ze společné adresy `noreply@notify.darbujan.com`, příjemce vidí jméno projektu. **Nezakládejte projektu schránku, SMTP ani účet u jiné služby.**

## Zapojení
1. UCA admin → E-maily → Projekty → Přidat projekt: jméno, adresa webu, limity. Odkazy v e-mailech smí vést jen na tuhle adresu.
2. Na serveru UCA: `sudo -u ucapi php8.4 artisan api-token:create <slug> '<název> e-maily' --scope=mail:transactional --plain-only`, hodnotu rovnou do `UCA_MAIL_TOKEN`.
3. Zkouška: `curl -X POST $UCA_BASE_URL/api/v1/transactional-mails/test -H "Authorization: Bearer $UCA_MAIL_TOKEN"`. Ukázková zpráva přijde na adresu provozovatele.

```ts
await sendMail({ kind: "login_link", to: email, lang: "cs", url, minutes: 15 });
await sendMail({ kind: "payment_confirmation", to: email, lang: "cs", data: { amount_minor: 19900, currency: "CZK" } }, `payment:${id}`);
```

## Pravidla
- Vlastní text a šablony přidávat nejde. Nová šablona patří do UCA (`app/Mail/TransactionalMail.php`).
- Žádná veřejná cesta ani nástroj MCP nesmí poslat e-mail na libovolnou adresu bez vlastního limitu na IP, příjemce a den.
- `true` neznamená doručení. Stav `delivered` přijde do UCA až ze Zoho a znamená převzetí serverem příjemce, ne přečtení. Vše je v UCA → E-maily.
- Když se zprávy projektu vracejí nebo je lidé hlásí jako spam, UCA mu odesílání na 24 hodin pozastaví (`403 sending_paused`). Jen transakční zprávy, žádné newslettery.
- Dokud zprávu nejde odeslat, web má fungovat dál. Neposílejte ji jinou cestou.
- Do zásad ochrany soukromí doplňte Zoho CPaaS (datové centrum v EU, záznamy o odeslání 60 dní).
