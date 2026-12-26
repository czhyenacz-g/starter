import "server-only";
import { randomUUID } from "node:crypto";

// Universal Mailer v UCA (docs/TRANSACTIONAL_MAIL.md v jeho repozitáři). Projekt vybírá šablonu, vlastní schránku ani SMTP nepotřebuje.
// Adresa, odkaz ani odpověď serveru nesmí do logu.

export type MailLang = "cs" | "en";
type To = { to: string; lang: MailLang };
type Notice = `notice_${"key_created" | "keys_revoked" | "recovered" | "email_changed" | "email_linked" | "email_taken"}`;

export type Mail = To & (
  | { kind: "verify_email" | "login_link" | "account_recovery" | "link_account" | "reauthentication" | "change_email"; url: string; minutes: number }
  | { kind: "welcome" | Notice; url?: string }
  | { kind: "payment_confirmation"; data: { amount_minor: number; currency: "CZK" | "EUR"; reference?: string; purpose?: string } }
  /** Jen na adresu provozovatele nastavenou v UCA. */
  | { kind: "system_alert" | "project_report"; data: { title: string; message: string }; url?: string }
);

export const mailerConfigured = () => Boolean(process.env.UCA_BASE_URL && process.env.UCA_MAIL_TOKEN);

/**
 * true = zprávu převzal poskytovatel, nebo to nejde s jistotou říct. Neznamená to doručení do schránky.
 * `key` předejte, když stejnou zprávu může spustit víc událostí (třeba `payment:${id}`). Odejde pak jen jednou.
 */
export async function sendMail(mail: Mail, key: string = randomUUID()): Promise<boolean> {
  if (!mailerConfigured()) return false;
  let reason = "";
  for (let attempt = 0; attempt < 2; attempt++) try {
    const response = await fetch(`${process.env.UCA_BASE_URL}/api/v1/transactional-mails`, {
      method: "POST", headers: { Authorization: `Bearer ${process.env.UCA_MAIL_TOKEN}`, "Content-Type": "application/json", Accept: "application/json" },
      signal: AbortSignal.timeout(12_000), body: JSON.stringify({ ...mail, idempotency_key: key }),
    });
    if (response.ok) return true;
    reason = `HTTP ${response.status}`;
    if (response.status !== 502) break; // 502 = zpráva určitě neodešla.
  } catch (error) {
    reason = error instanceof Error ? error.name : "chyba";
    break; // Po vypršení času mohla zpráva odejít.
  }
  console.error(`E-mail (${mail.kind}) neodešel: ${reason}`);
  return false;
}
