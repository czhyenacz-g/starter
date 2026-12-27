"use client";

import { useState } from "react";
import type { Currency, Order } from "./uca-payments";

export type Offer = { currency: Currency; /** V haléřích. */ amount: number };
export type BuyResult = { order: Pick<Order, "checkout_url" | "bank_transfer" | "qr"> } | { error: string };

export const formatPrice = ({ amount, currency }: Offer) => `${new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: 2 }).format(amount / 100)} ${currency === "CZK" ? "Kč" : currency}`;

/**
 * Tlačítka pro nákup služby, jedno na každý zapnutý způsob platby. `buy` je serverová akce projektu, která založí objednávku.
 * Platba ve VCZK pokračuje na stránce DemoÚčet.cz, platba v korunách ukáže QR kód a údaje k převodu.
 */
export default function PaymentButtons({ label, offers, buy, className, showPrice = true }: { label: string; offers: Offer[]; buy: (currency: Currency) => Promise<BuyResult>; className?: string; /** false jen tam, kde je cena napsaná hned vedle a způsob platby je jediný. */ showPrice?: boolean }) {
  const [busy, setBusy] = useState<Currency | null>(null);
  const [error, setError] = useState("");
  const [bank, setBank] = useState<Pick<Order, "bank_transfer" | "qr"> | null>(null);

  async function start(currency: Currency) {
    setBusy(currency);
    setError("");
    const result = await buy(currency).catch((): BuyResult => ({ error: "Objednávku se nepodařilo založit. Zkus to prosím znovu." }));
    if ("order" in result && result.order.checkout_url) return window.location.assign(result.order.checkout_url);
    setBusy(null);
    if ("error" in result) return setError(result.error);
    setBank(result.order);
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {offers.map((offer) => (
          <button key={offer.currency} type="button" disabled={busy !== null} onClick={() => start(offer.currency)} className={className}>
            {busy === offer.currency ? "Připravuji platbu…" : showPrice ? `${label} za ${formatPrice(offer)}` : label}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-3 text-sm">{error}</p>}
      {bank?.bank_transfer && (
        <div className="mt-4 flex flex-wrap gap-5 text-sm">
          {bank.qr && <div className="w-44 rounded-lg bg-white p-2" role="img" aria-label="QR Platba" dangerouslySetInnerHTML={{ __html: bank.qr.svg }} />}
          <dl>
            <dt>Účet</dt><dd><strong>{bank.bank_transfer.account_number}</strong></dd>
            <dt>Variabilní symbol</dt><dd><strong>{bank.bank_transfer.variable_symbol}</strong></dd>
            <dt>Částka</dt><dd><strong>{bank.bank_transfer.amount} Kč</strong></dd>
            <dd className="mt-2">Služba se zapne sama, jakmile platba dorazí na účet.</dd>
          </dl>
        </div>
      )}
    </div>
  );
}
