import { useEffect, useState, type FormEvent } from "react";
import { useT } from "../i18n";
import { api } from "../lib/api";

interface DonateStatus {
  enabled: boolean;
  test_mode: boolean;
  min_cents: number;
  max_cents: number;
}

const PRESETS = [3, 5, 10, 25];

let statusCache: Promise<DonateStatus> | null = null;
const loadStatus = () => (statusCache ??= api<DonateStatus>("GET", "/api/donate").catch((e) => { statusCache = null; throw e; }));

export const formatUSD = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);

/** "Pay what you like" donation form. Payment happens on Stripe's own checkout page. */
export function DonateForm({ compact = false }: { compact?: boolean }) {
  const t = useT();
  const [status, setStatus] = useState<DonateStatus | null>(null);
  const [preset, setPreset] = useState<number | null>(5);
  const [custom, setCustom] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  const load = () => {
    setLoadFailed(false);
    loadStatus().then(setStatus, () => setLoadFailed(true));
  };
  useEffect(load, []);

  const dollars = preset ?? Number(custom.replace(/[^0-9.]/g, ""));
  const cents = Number.isFinite(dollars) ? Math.round(dollars * 100) : 0;
  const min = status?.min_cents ?? 100;
  const max = status?.max_cents ?? 100000;
  const valid = cents >= min && cents <= max;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid) return setError(t("Please choose an amount between {min} and {max}.", { min: formatUSD(min), max: formatUSD(max) }));
    setError("");
    setBusy(true);
    try {
      const { url } = await api<{ url: string }>("POST", "/api/donate", { amount_cents: cents });
      window.location.assign(url); // Stripe's secure checkout page
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const off = status !== null && !status.enabled;

  if (loadFailed) {
    return (
      <div className="donate">
        <p className="donate-note">{t("We couldn't load the donation form just now.")}</p>
        <button type="button" className="btn btn-ghost-dark btn-sm donate-submit" onClick={load}>{t("Try again")}</button>
      </div>
    );
  }

  return (
    <form className={`donate${compact ? " donate-compact" : ""}`} onSubmit={submit}>
      <div className="donate-amounts" role="group" aria-label={t("Choose an amount")}>
        {PRESETS.map((d) => (
          <button key={d} type="button" aria-pressed={preset === d} onClick={() => { setPreset(d); setError(""); }}>
            ${d}
          </button>
        ))}
        <label className={`donate-custom${preset === null ? " active" : ""}`}>
          <span aria-hidden="true">$</span>
          <input
            inputMode="decimal"
            placeholder={t("Other")}
            aria-label={t("Other amount in US dollars")}
            value={custom}
            onFocus={() => setPreset(null)}
            onChange={(e) => { setCustom(e.target.value); setPreset(null); setError(""); }}
          />
        </label>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn btn-primary donate-submit" disabled={busy || off || !status}>
        {off ? t("Donations open soon") : busy ? t("Opening secure checkout…") : valid ? t("Donate {amount}", { amount: formatUSD(cents) }) : t("Donate")}
      </button>
      <p className="donate-note">
        {off
          ? t("Online donations aren't switched on yet. Thank you for wanting to help!")
          : <>🔒 {t("Secure payment by Stripe. Your card details go straight to Stripe; this site never sees them. One-time gift in US dollars.")}</>}
      </p>
      {status?.test_mode && (
        <p className="donate-test">{t("Test mode: no real money moves. Use card 4242 4242 4242 4242, any future date and any CVC.")}</p>
      )}
    </form>
  );
}
