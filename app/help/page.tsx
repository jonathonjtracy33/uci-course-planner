import type { Metadata } from "next";
import Link from "next/link";
import { GE_CATALOGUE_URL } from "@/lib/ge";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "Help" };

const QUESTIONS: { q: string; a: React.ReactNode }[] = [
  {
    q: `How does ${SITE_NAME} build my plan?`,
    a: "It reads your major's requirements from UCI's catalog, adds the prerequisites each class needs, and spreads them over your quarters based on when UCI usually offers each class.",
  },
  {
    q: "How up to date is it?",
    a: "Class data refreshes every night. Once UCI posts a quarter's schedule, open seats show up with a red Live tag.",
  },
  {
    q: "Is my plan saved?",
    a: <>Yes, in this browser, automatically. To open it on another device, use <span className="font-medium">Copy my plan link</span> on your plan.</>,
  },
  {
    q: "Can I move or remove a required class?",
    a: <>Yes. In <span className="font-medium">Complete College Planner</span>, drag a class to another quarter, or press × to remove it. Removed classes stay listed in red under <span className="font-medium">Still required</span> so you can add them back.</>,
  },
  {
    q: "What do Ia, II, Va and the other GE numbers mean?",
    a: <>They&apos;re UCI&apos;s general education categories. <a href={GE_CATALOGUE_URL} target="_blank" rel="noreferrer" className="text-brand underline">See the full list ↗</a></>,
  },
  {
    q: "Does this enroll me in classes?",
    a: "No. Pick sections in the Calendar tab, then enroll in WebReg using the 5-digit codes.",
  },
  {
    q: "I'm a transfer student. How do I count my classes?",
    a: <>Look up which UCI classes yours equal on <a href="https://assist.org/" target="_blank" rel="noreferrer" className="text-brand underline">ASSIST.org ↗</a>, then add them as classes you&apos;ve taken.</>,
  },
  {
    q: `Is ${SITE_NAME} official?`,
    a: "No. It's an independent student project, not run by UCI. Always confirm your plan with an academic counselor.",
  },
  {
    q: "What's the difference between Free and Plus?",
    a: <>Free has everything you need to plan. Plus (coming soon) adds extras like seat alerts. <Link href="/pricing" className="text-brand underline">Compare plans</Link></>,
  },
];

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:py-14">
      <h1 className="text-3xl font-semibold tracking-tight">Help</h1>

      <section aria-labelledby="tour" className="mt-6">
        <h2 id="tour" className="text-sm font-semibold text-muted">Quick tour</h2>
        {/* The walkthrough video goes here. */}
        <div className="mt-2 grid aspect-video place-items-center rounded-2xl bg-neutral-200 text-neutral-500">
          <span className="flex flex-col items-center gap-2 text-sm">
            <span aria-hidden className="grid size-14 place-items-center rounded-full bg-white/70 text-2xl">▶</span>
            Video coming soon
          </span>
        </div>
      </section>

      <section aria-labelledby="faq" className="mt-10">
        <h2 id="faq" className="text-sm font-semibold text-muted">Common questions</h2>
        <div className="mt-2 divide-y divide-border rounded-2xl border border-border bg-surface">
          {QUESTIONS.map(({ q, a }) => (
            <details key={q} className="group px-4 py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-medium">
                {q}
                <span aria-hidden className="text-muted transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-sm text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <p className="mt-8 text-center text-sm text-muted">
        Still stuck? <Link href="/feedback?from=/help" className="font-medium text-brand hover:underline">Send us a message</Link>
      </p>
    </div>
  );
}
