import type { Metadata } from "next";
import { PlanOptions } from "@/app/components/plan-options";

export const metadata: Metadata = { title: "Subscription" };

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <h1 className="text-center text-3xl font-semibold tracking-tight">Subscription</h1>
      <p className="mt-2 text-center text-muted">You&apos;re on <span className="font-medium text-foreground">Free</span>.</p>
      <div className="mt-8">
        <PlanOptions />
      </div>
    </div>
  );
}
