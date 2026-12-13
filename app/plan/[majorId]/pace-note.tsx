import type { Pace } from "@/lib/pace";
import { TYPICAL_UNITS } from "@/lib/pace";

const GRADUATION = "https://www.reg.uci.edu/grades/commencement.html"; // UCI Registrar: Graduation and Commencement
const SUMMER = "https://summer.uci.edu/";

// What the plan is doing for the student's pace, in plain words, and (for an early finish) the steps.
export function PaceNote({ pace, ahead, gradLabel, summersAdded, summerLabels, unitsPerQuarter, maxUnits, onSwitch }: {
  pace: Pace;
  ahead: number; // units ahead (+) or behind (-) a typical 4-year pace
  gradLabel: string;
  summersAdded: boolean; // on time, but summer classes were needed to catch up
  summerLabels: string[];
  unitsPerQuarter: number;
  maxUnits: number;
  onSwitch: (pace: Pace) => void;
}) {
  const box = "rounded-xl border px-4 py-3 text-sm";
  if (pace === "early")
    return (
      <section aria-label="Graduating early" className={`${box} border-brand/40 bg-brand-soft`}>
        <p className="font-medium">Your path to graduating early, by {gradLabel}</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted">
          <li><span className="text-foreground">Take summer classes</span> ({summerLabels.length ? summerLabels.join(", ") : "summer sessions"}). <a className="text-brand underline" href={SUMMER} target="_blank" rel="noreferrer">UCI Summer Session ↗</a></li>
          <li><span className="text-foreground">Carry heavier quarters</span> (up to {maxUnits} units).</li>
          <li><span className="text-foreground">Add all AP and transfer credit</span> so you don&apos;t retake anything.</li>
          <li><span className="text-foreground">Take 36 of your last 45 units at UCI</span> (senior residency).</li>
          <li><span className="text-foreground">Apply to graduate</span> in StudentAccess at the start of your last year. <a className="text-brand underline" href={GRADUATION} target="_blank" rel="noreferrer">Registrar: graduation ↗</a></li>
        </ol>
      </section>
    );
  if (pace === "balanced")
    return (
      <section aria-label="Balanced pace" className={`${box} border-border bg-surface`}>
        <p><span className="font-medium">Balanced pace:</span> ~{unitsPerQuarter} units a quarter, graduating {gradLabel}.</p>
      </section>
    );
  if (summersAdded)
    return (
      <section aria-label="Catching up" className={`${box} border-warn-ink/30 bg-warn-soft text-warn-ink`}>
        <p>
          {ahead < 0
            ? <><span className="font-semibold">About {-ahead} units behind,</span> so your plan adds summer classes ({summerLabels.join(", ")}) to graduate {gradLabel}.</>
            : <><span className="font-semibold">Your major&apos;s classes build on each other,</span> so finishing by {gradLabel} needs summer classes ({summerLabels.join(", ")}).</>}{" "}
          <button type="button" onClick={() => onSwitch("balanced")} className="font-medium underline">Skip summers instead?</button>
        </p>
      </section>
    );
  if (ahead >= TYPICAL_UNITS)
    return (
      <section aria-label="Ahead of pace" className={`${box} border-emerald-600/30 bg-emerald-500/10 text-emerald-800`}>
        <p>
          <span className="font-semibold">About {ahead} units ahead,</span> so your quarters are lighter (~{unitsPerQuarter} units).{" "}
          <button type="button" onClick={() => onSwitch("early")} className="font-medium underline">Graduate early instead?</button>
        </p>
      </section>
    );
  return null;
}
