import "server-only";

// Odesílá Content API podle pevných šablon, viz docs/TRANSACTIONAL_MAIL.md v repozitáři UCA.
// Adresa, odkaz ani odpověď serveru nesmí do logu.
export async function sendAuthMail(mail: { kind: string; to: string; lang: string; url?: string; minutes?: number }): Promise<boolean> {
  const { UCA_BASE_URL, UCA_MAIL_TOKEN } = process.env;
  if (!UCA_BASE_URL || !UCA_MAIL_TOKEN) return false;
  try {
    const response = await fetch(`${UCA_BASE_URL}/api/v1/transactional-mails`, {
      method: "POST", headers: { Authorization: `Bearer ${UCA_MAIL_TOKEN}`, "Content-Type": "application/json", Accept: "application/json" }, signal: AbortSignal.timeout(12_000), body: JSON.stringify(mail),
    });
    if (response.ok) return true;
    console.error(`Přihlašovací e-mail (${mail.kind}) neodešel: HTTP ${response.status}`);
  } catch (error) {
    console.error(`Přihlašovací e-mail (${mail.kind}) neodešel: ${error instanceof Error ? error.name : "chyba"}`);
  }
  return false;
}
