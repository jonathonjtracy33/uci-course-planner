import Link from "next/link";
import { ContinuePlan } from "./continue-plan";
import { SITE_NAME } from "@/lib/site";

const TAGLINE = ["Your", "college", "path,", "designed", "just", "for", "you."];

// The home page hero: "Welcome" written in cursive, then the tagline and the button.
// All CSS animation (see globals.css), so it starts immediately and needs no JavaScript.
export function Intro({ majorNames }: { majorNames: Record<string, string> }) {
  return (
    <section className="relative grid min-h-[68vh] place-items-center px-4 text-center" aria-label={`Welcome to ${SITE_NAME}`}>
      <div className="intro-welcome" aria-hidden>
        <span className="intro-ink">Welcome</span>
      </div>
      <span className="sr-only">Welcome</span>

      <div>
        <h1 className="text-4xl font-semibold leading-tight tracking-tight text-foreground sm:text-6xl">
          {TAGLINE.map((word, i) => (
            <span key={i}>
              <span className={`intro-word ${i >= 3 ? "text-brand" : ""}`} style={{ "--i": i } as React.CSSProperties}>{word}</span>{" "}
            </span>
          ))}
        </h1>
        <p className="intro-after mx-auto mt-5 max-w-md text-lg text-muted" style={{ "--delay": "4.5s" } as React.CSSProperties}>
          Your next quarter, open seats, and a plan to graduation at UC Irvine.
        </p>
        <div className="intro-after mt-8" style={{ "--delay": "4.8s" } as React.CSSProperties}>
          <Link href="/start" className="inline-flex items-center gap-2 rounded-full bg-brand px-8 py-3.5 text-lg font-semibold text-white shadow-lg shadow-brand/20 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand">
            Build My Plan <span aria-hidden>→</span>
          </Link>
          <div>
            <ContinuePlan majorNames={majorNames} />
          </div>
        </div>
        <p className="intro-after mt-8 text-sm text-muted" style={{ "--delay": "5s" } as React.CSSProperties}>
          Transferring?{" "}
          <a href="https://assist.org/" target="_blank" rel="noreferrer" className="font-medium text-brand hover:underline">Check your credits on ASSIST.org ↗</a>
        </p>
      </div>
    </section>
  );
}
