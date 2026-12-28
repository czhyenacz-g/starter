# Platby přes Universal Payments

Prodej služby za skutečné koruny (převod, QR) nebo za virtuální VCZK z [VCZK.cz](https://vczk.cz). DemoÚčet.cz = finanční sandbox, VCZK.cz = univerzální virtuální měna, UCA = společná platební infrastruktura. Simulovanými penězi DEMO se platit nedá. Objednávky, párování s bankou i potvrzení řeší UCA. **Nezakládejte projektu vlastní platební bránu, párování plateb ani evidenci zůstatků.** Funkční vzor je StreamerSetup.cz (`lib/highlight`).

```mermaid
sequenceDiagram
  participant P as Plátce
  participant W as Projekt
  participant U as UCA
  participant D as VCZK.cz nebo banka
  P->>W: klikne na „Koupit“
  W->>U: createOrder (cenu zná jen server)
  W-->>P: VCZK: platební stránka, CZK: QR kód
  P->>D: zaplatí
  D->>U: platba je ověřená
  U->>W: podepsaný webhook
  W->>W: zapne službu
```

## Zapojení
1. Napište, co prodáváte, komu to pomůže a kolik to stojí v každé měně zvlášť. Kurz mezi CZK a VCZK neexistuje.
2. Zkopírujte `uca-payments.ts`, podle potřeby `PaymentButtons.tsx`. Zdrojem společného souboru zůstává starter.
3. Provozovatel v UCA vydá token (`payments:manage`, `payments:read`), nastaví webhook a povolí projekt, viz `docs/PAYMENTS.md` v UCA. Hodnoty uloží rovnou do prostředí projektu:

       UCA_PAYMENTS_TOKEN=
       UCA_PAYMENTS_WEBHOOK_SECRET=

4. Aplikaci, která bere VCZK, přidejte v repozitáři demoucet-cz do `lib/wallet/apps.ts`.

## Založení objednávky

```ts
"use server";
export async function buy(currency: Currency): Promise<BuyResult> {
  const user = await requireUser();
  const amount = PRICES[currency]; // Nikdy z prohlížeče.
  if (!amount) return { error: "Tenhle způsob platby není zapnutý." };
  try {
    return { order: await createOrder({ external_id: `boost-${user.id}-${currency}-${today}`, amount, currency, purpose: "Zvýraznění profilu na 24 hodin", service: "boost", subject: user.id, return_url: "https://projekt.cz/ucet", metadata: { hours: 24 } }) };
  } catch (error) {
    console.error("Objednávka nevznikla:", error instanceof PaymentsError ? error.code : "chyba");
    return { error: "Platby teď nejsou dostupné. Nic se neodečetlo." };
  }
}
```

## Potvrzení: `app/api/uca/payments/route.ts`

```ts
export async function POST(request: Request) {
  const raw = await request.text();
  const order = readPaymentWebhook(raw, request.headers.get("x-uca-signature"));
  if (!order) return new Response("Unauthorized", { status: 401 });
  await activate(order); // Jednou na order.id. Když to selže, nechte vyhodit chybu: UCA zprávu zopakuje.
  return new Response(null, { status: 204 });
}
```

## Zapnutí služby
- **S databází:** uložte `order.id` s unikátním indexem ve stejné transakci, která službu zapne.
- **Bez databáze:** nic neukládejte, `paidUntil(await listPaidOrders({ service, subject }), 24)` spočítá konec přímo ze zaplacených objednávek. Funguje to i tehdy, když webhook nikdy nedorazí. Webhook pak jen obnoví cache.

## Pravidla
- Službu zapíná jen potvrzení z UCA. Návrat plátce, údaj z prohlížeče ani snímek obrazovky nic neznamená.
- Text `purpose` musí jasně říct, co plátce kupuje. Uvidí ho člověk i AI agent.
- VCZK neprodávejte, nevykupujte a nepřevádějte na koruny. Nabízejte za ně jen vlastní digitální službu.
- Prodej za koruny potřebuje schválenou cenu, obchodní podmínky a účetní režim. Do té doby nechte cenu v CZK prázdnou.
- Placené zvýraznění musí být vidět jako placené.
- Token, tajný klíč webhooku ani celé odpovědi UCA nepatří do logu.

## Když něco nejde
| Příznak | Kde hledat |
|---|---|
| `payments_disabled` | projekt není v UCA povolený pro danou měnu |
| `return_url_not_allowed` | adresa není na doméně webhooku |
| webhook vrací 401 | jiný `UCA_PAYMENTS_WEBHOOK_SECRET`, nebo se tělo před ověřením změnilo |
| zaplaceno, ale nezapnuto | UCA → Payments → Webhooky, tam jde zprávu poslat znovu |
