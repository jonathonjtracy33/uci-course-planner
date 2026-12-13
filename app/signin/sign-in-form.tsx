"use client";

import Link from "next/link";
import { useState } from "react";

// Accounts aren't built yet: this shows how sign-in will look (an emailed link, no password) and
// says so honestly instead of pretending to send anything.
export function SignInForm() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [sent, setSent] = useState(false);

  return (
    <div className="rounded-2xl border border-border bg-surface p-6">
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-subtle p-1 text-sm" role="tablist">
        {(["in", "up"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => { setMode(m); setSent(false); }}
            className={`rounded-md py-2 font-medium ${mode === m ? "bg-surface text-brand shadow-sm" : "text-muted hover:text-foreground"}`}
          >
            {m === "in" ? "Sign in" : "Sign up"}
          </button>
        ))}
      </div>

      <h1 className="mt-5 text-2xl font-semibold tracking-tight">{mode === "in" ? "Welcome back" : "Create your account"}</h1>
      <p className="mt-1 text-sm text-muted">We&apos;ll email you a link. No password needed.</p>

      <form
        className="mt-5 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setSent(true);
        }}
      >
        <label className="block text-sm font-medium">
          Email
          <input type="email" required autoComplete="email" placeholder="you@uci.edu" className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 font-normal outline-none focus:border-brand" />
        </label>
        <button type="submit" className="w-full rounded-xl bg-brand px-4 py-2.5 font-medium text-white hover:brightness-110">
          {mode === "in" ? "Email me a sign-in link" : "Sign up"}
        </button>
      </form>

      {sent && (
        <p role="status" className="mt-4 rounded-lg bg-gold-soft px-3 py-2 text-sm text-gold-ink">
          Accounts are coming soon. Until then, your plan is saved in this browser automatically.
        </p>
      )}

      <p className="mt-5 text-center text-sm text-muted">
        Want Plus? <Link href="/pricing" className="font-medium text-brand hover:underline">See plans</Link>
      </p>
    </div>
  );
}
