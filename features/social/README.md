# Sdílení na sociální sítě přes UCA Social

**Sociální publikování jde vždy přes UCA Social.** Projekt nemá vlastní publikační kód ani token Facebook stránky. Zveřejněný obsah je zároveň schválený ke sdílení, druhé schválení se nežádá.

1. V UCA založit značku, přiřadit profil a v pravidlech značky nastavit `approved_content = true`.
2. Token: `php artisan api-token:create <slug> "sdílení článků" --scope=social:posts:create --scope=social:posts:approved --scope=social:posts:read`
3. Na Vercelu nastavit `UCA_SOCIAL_TOKEN` a `CRON_SECRET`.
4. Zkopírovat `uca-social.ts` a přidat cestu:

```ts
// app/api/cron/social/route.ts
export const dynamic = "force-dynamic";
export const GET = (request: Request) =>
  handleShareCron(request, () => clanky.map((c) => ({ id: c.slug, title: c.title, perex: c.perex, url: `${SITE_URL}/clanek/${c.slug}`, publishedAt: c.publishedAt, share: c.socialShare })), { brand: "projekt", format: "clanek", since: "2027-01-01" });
```

5. Do `vercel.json`: `{ "crons": [{ "path": "/api/cron/social", "schedule": "17 * * * *" }] }`

Laravel projekt: vzor `sokujici-redakce`, `app/Services/Social/`. Celý popis: `docs/SOCIAL.md` v repozitáři `universal-content-api`.
