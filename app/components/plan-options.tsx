"use client";

import { useState } from "react";

// Free vs. Plus. Payments aren't set up yet, so choosing Plus only explains that it's coming;
// everyone uses Free for now.
export type Billing = "quarter" | "year" | "founding";

const PLUS_FEATURES = ["Seat alerts when a full class opens", "Several plans side by side", "Best-schedule finder", "Enrollment-day checklist", "Download your plan as a PDF"];
const FREE_FEATURES = ["Full 4-year plan", "GEs you can take", "Weekly calendar", "Live open seats"];

const PRICES: Record<Billing, { price: string; per: string; note?: string }> = {
  quarter: { price: "$5", per: "/ quarter" },
  year: { price: "$12", per: "/ year", note: "Save 20%" },
  founding: { price: "$9", per: "/ year, for life", note: "First 100 students" },
};

export function PlanOptions({ onFree, freeLabel = "Continue with Free" }: { onFree?: () => void; freeLabel?: string }) {
  const [billing, setBilling] = useState<Billing>("year");
  const [plusPicked, setPlusPicked] = useState(false);

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col rounded-2xl border border-border bg-surface p-5">
          <h3 className="text-lg font-semibold">Free</h3>
          <p className="mt-1 text-3xl font-semibold">$0</p>
          <ul className="mt-4 flex-1 space-y-1.5 text-sm">
            {FREE_FEATURES.map((f) => <li key={f}><span className="text-emerald-600">✓</span> {f}</li>)}
          </ul>
          {onFree && (
            <button type="button" onClick={onFree} className="mt-5 rounded-xl border border-border px-4 py-2.5 font-medium hover:border-brand hover:text-brand">
              {freeLabel}
            </button>
          )}
        </div>

        <div className="flex flex-col rounded-2xl border-2 border-brand bg-brand-soft/40 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Plus</h3>
            <span className="rounded-full bg-gold px-2 py-0.5 text-xs font-semibold text-gold-ink">Coming soon</span>
          </div>
          <p className="mt-1 text-3xl font-semibold">{PRICES[billing].price}<span className="text-base font-normal text-muted"> {PRICES[billing].per}</span></p>
          <div className="mt-3 grid grid-cols-3 gap-1 rounded-lg bg-subtle p-1 text-xs" role="radiogroup" aria-label="Billing">
            {(["quarter", "year", "founding"] as const).map((b) => (
              <button
                key={b}
                type="button"
                role="radio"
                aria-checked={billing === b}
                onClick={() => setBilling(b)}
                className={`rounded-md px-1 py-1.5 font-medium ${billing === b ? "bg-surface text-brand shadow-sm" : "text-muted hover:text-foreground"}`}
              >
                {b === "quarter" ? "Quarterly" : b === "year" ? "Yearly" : "Founding"}
              </button>
            ))}
          </div>
          {PRICES[billing].note && <p className="mt-1.5 text-xs font-medium text-brand">{PRICES[billing].note}</p>}
          <ul className="mt-3 flex-1 space-y-1.5 text-sm">
            <li className="text-muted">Everything in Free, plus:</li>
            {PLUS_FEATURES.map((f) => <li key={f}><span className="text-brand">★</span> {f}</li>)}
          </ul>
          <button type="button" onClick={() => setPlusPicked(true)} className="mt-5 rounded-xl bg-brand px-4 py-2.5 font-medium text-white hover:brightness-110">
            Get Plus
          </button>
          {plusPicked && (
            <p role="status" className="mt-2 text-sm">
              Plus opens soon. You&apos;re on Free until then, with nothing to pay.
            </p>
          )}
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted">Cancel anytime in one click.</p>
    </div>
  );
}
