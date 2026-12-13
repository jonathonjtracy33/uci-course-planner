// Builds plans for random students against the real UCI data and checks every plan for mistakes,
// using checks written separately from the planner (so the planner isn't grading its own work).
//   npm run simulate -- 50          (50 students, seed 1)
//   npm run simulate -- 50 7        (seed 7, for a different set of students)
import { db } from "@/db";
import { apExams as apTable, courses as coursesTable, majors as majorsTable, type Requirement } from "@/db/schema";
import { loadCatalog } from "@/lib/catalog";
import { geProgress, UNITS_TO_GRADUATE, type GeCourse } from "@/lib/ge";
import { paceTarget, type Pace } from "@/lib/pace";
import { buildPlan, type Catalog, type Plan, type PlannedItem } from "@/lib/planner";
import { applyApCredit, type ApExam } from "@/lib/planner/ap";
import { normalizeCourseId } from "@/lib/planner/prereqs";
import { earliestQuarter, offeredSeasons } from "@/lib/planner/schedule";
import { unitsOf } from "@/lib/planner/select";
import { termAt, termIndexes } from "@/lib/planner/types";
import { prereqStatus } from "@/lib/prereq-status";
import { checkRestriction } from "@/lib/restrictions";

// ---- a small seeded random generator, so a run can be repeated exactly -----------------------
let seed = Number(process.argv[3] ?? 1) * 2654435761;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = <T,>(xs: T[]): T => xs[Math.floor(rand() * xs.length)];
const chance = (p: number) => rand() < p;

const baseId = (id: string) => id.split("#")[0];
const ACADEMIC_FALL = 2026; // the Fall of the current academic year (Dec 2026)

type Student = {
  n: number; major: { id: string; name: string; requirements: Requirement[] };
  entryYear: number; firstQuarter: number; maxUnits: number; pace: Pace; grad: number; summer: boolean;
  ap: Record<string, number>; taken: string[]; statedUnits: number;
  pinned: Record<string, number>; removed: string[];
};

type Finding = { student: number; severity: "ERROR" | "WARN"; message: string };

async function main() {
  const count = Number(process.argv[2] ?? 50);
  const [catalog, majorRows, apRows, geRows] = await Promise.all([
    loadCatalog(),
    db.select({ id: majorsTable.id, name: majorsTable.name, requirements: majorsTable.requirements }).from(majorsTable),
    db.select().from(apTable),
    db.select({ id: coursesTable.id, ge: coursesTable.ge }).from(coursesTable),
  ]);
  const majors = majorRows.filter((m) => m.requirements.length > 0);
  const apExams = apRows as unknown as ApExam[];
  const geOf = new Map(geRows.map((r) => [r.id, r.ge]));
  const findings: Finding[] = [];
  const summary: string[] = [];

  for (let n = 1; n <= count; n++) {
    const student = makeStudent(n, majors, apExams, catalog);
    const result = plan(student, catalog, apExams);
    const issues = check(student, result, catalog, apExams, geOf);
    if (process.env.SHOW && Number(process.env.SHOW) === n) {
      console.log(JSON.stringify({ taken: student.taken, ap: student.ap, pinned: student.pinned, removed: student.removed }));
      for (const q of result.plan.quarters) console.log(q.label, q.items.map((i) => i.id).join(" "));
      console.log("warnings:", result.plan.warnings, "unscheduled:", result.plan.unscheduled.map((u) => u.item.id));
    }
    findings.push(...issues.map((m) => ({ student: n, ...m })));
    const last = result.plan.quarters.at(-1);
    summary.push(
      `#${String(n).padStart(2)} ${student.major.name.replace(/^Major in /, "").slice(0, 34).padEnd(34)} ` +
      `yr ${Math.floor(student.firstQuarter / 3) + 1} ${termAt(student.firstQuarter, student.entryYear).label.padEnd(11)} ` +
      `${student.pace.padEnd(8)} cap ${student.maxUnits} · ${String(result.unitsDone).padStart(3)} done · ` +
      `${result.plan.quarters.reduce((s, q) => s + q.items.length, 0)} classes → ${last?.label ?? "—"}` +
      `${Object.keys(student.ap).length ? ` · ${Object.keys(student.ap).length} AP` : ""}` +
      `${Object.keys(student.pinned).length ? " · moved 1" : ""}${student.removed.length ? " · removed 1" : ""}` +
      `  ${issues.some((i) => i.severity === "ERROR") ? "❌" : issues.length ? "⚠️" : "✅"}`,
    );
  }

  console.log(summary.join("\n"));
  console.log(`\n${findings.filter((f) => f.severity === "ERROR").length} errors, ${findings.filter((f) => f.severity === "WARN").length} warnings`);
  for (const f of findings) console.log(`${f.severity} #${f.student}: ${f.message}`);
  process.exit(0);
}

function makeStudent(n: number, majors: { id: string; name: string; requirements: Requirement[] }[], apExams: ApExam[], catalog: Catalog): Student {
  const major = pick(majors);
  const year = pick([1, 1, 2, 2, 3, 4]);
  const season = pick([0, 1, 2]); // Fall, Winter, Spring
  const firstQuarter = (year - 1) * 3 + season;
  const entryYear = ACADEMIC_FALL - (year - 1) + (season === 0 ? 1 : 0); // planning the next quarter
  const pace: Pace = pick(["ontime", "ontime", "ontime", "early", "balanced"]);
  const maxUnits = pick([14, 16, 16, 16, 18, 20]);
  const ap: Record<string, number> = {};
  if (chance(0.6)) for (let i = 0, k = 1 + Math.floor(rand() * 4); i < k; i++) ap[pick(apExams).name] = pick([2, 3, 4, 5]);

  // Classes already finished: what a fresh plan puts before their starting quarter, mostly.
  const fresh = buildPlan(major.requirements, catalog, { startYear: entryYear });
  const taken = fresh.quarters.filter((q) => q.index < firstQuarter).flatMap((q) => q.items)
    .filter((i) => !i.placeholder && !i.id.includes("#") && chance(0.85)).map((i) => i.id);
  // Plus some general classes taken earlier (roughly 2 GE-ish classes per past quarter).
  const extraUnits = firstQuarter * 8;
  const statedUnits = chance(0.4) ? extraUnits + taken.reduce((s, id) => s + unitsOf(catalog.get(id)!), 0) : 0;

  const student: Student = {
    n, major, entryYear, firstQuarter, maxUnits, pace,
    grad: pace === "early" ? pick([9, 10, 11]) : 12, summer: chance(0.15),
    ap, taken, statedUnits, pinned: {}, removed: [],
  };
  // Some students drag a class to another quarter or remove one.
  const base = plan(student, catalog, apExams).plan;
  const movable = base.quarters.flatMap((q) => q.items.map((i) => ({ i, q: q.index }))).filter(({ i }) => !i.placeholder);
  if (movable.length > 2 && chance(0.25)) {
    const { i, q } = pick(movable);
    const targets = base.quarters.filter((x) => x.index !== q && Number.isInteger(x.index));
    if (targets.length) student.pinned[i.id] = pick(targets).index;
  }
  if (movable.length > 2 && chance(0.2)) student.removed.push(pick(movable).i.id);
  return student;
}

// The same steps the plan page runs (app/plan/[majorId]/plan-view.tsx).
function plan(s: Student, catalog: Catalog, apExams: ApExam[]) {
  const credit = applyApCredit(apExams, s.ap);
  const takenUnits = s.taken.reduce((sum, id) => sum + (catalog.get(id) ? unitsOf(catalog.get(id)!) : 0), 0);
  const unitsDone = Math.max(s.statedUnits, takenUnits + credit.units);
  const unitsNeeded = Math.max(0, UNITS_TO_GRADUATE - unitsDone);
  const target = paceTarget(s.pace, { grad: s.grad, firstQuarter: s.firstQuarter, unitsLeft: unitsNeeded });
  const planWith = (summers: boolean) => buildPlan(s.major.requirements, catalog, {
    startYear: s.entryYear, firstQuarter: s.firstQuarter, maxUnitsPerQuarter: s.maxUnits, quarters: target.grad,
    summers: summers || s.summer, completed: [...s.taken, ...credit.completed], exams: credit.exams,
    offeredSince: ACADEMIC_FALL - 4, pinned: s.pinned, removed: s.removed,
  });
  const regular = planWith(target.summers === true);
  const needsSummers = target.summers === "if-needed" && !s.summer && (regular.quarters.at(-1)?.index ?? 0) >= target.grad;
  const result = needsSummers ? planWith(true) : regular;
  const summersOn = target.summers === true || needsSummers || s.summer;
  const quartersLeft = Math.max(1, termIndexes(s.firstQuarter, target.grad, summersOn).length);
  return { plan: result, credit, unitsDone, unitsNeeded, gradAt: target.grad, summersOn, quartersLeft, perQuarter: Math.ceil(unitsNeeded / quartersLeft) };
}

function check(s: Student, r: ReturnType<typeof plan>, catalog: Catalog, apExams: ApExam[], geOf: Map<string, string[]>) {
  const out: Omit<Finding, "student">[] = [];
  const err = (message: string) => out.push({ severity: "ERROR", message });
  const warn = (message: string) => out.push({ severity: "WARN", message });
  const { plan: p, credit } = r;
  const done = new Set([...s.taken, ...credit.completed]);
  const where = new Map<string, number>();
  for (const q of p.quarters) for (const i of q.items) where.set(i.id, q.index);
  const label = (id: string) => catalog.get(baseId(id))?.id ?? id;

  // 1. Quarters are in order, start at the student's quarter, and only include summers when allowed.
  p.quarters.forEach((q, k) => {
    if (k && q.index <= p.quarters[k - 1].index) err(`quarters out of order at ${q.label}`);
    if (q.index < s.firstQuarter) err(`plans ${q.label}, before the student's starting quarter`);
    if (q.season === "Summer" && !r.summersOn) err(`uses ${q.label} though summers are off`);
    const expected = termAt(q.index, s.entryYear).label;
    if (expected !== q.label) err(`quarter ${q.index} labelled ${q.label}, should be ${expected}`);
  });

  for (const q of p.quarters) {
    // 2. Unit limits (one oversized class alone in a quarter is allowed; a moved class may exceed).
    const pinnedUnits = q.items.filter((i) => s.pinned[i.id] === q.index).reduce((a, i) => a + i.units, 0);
    const cap = q.season === "Summer" ? Math.min(12, s.maxUnits) : s.maxUnits;
    if (q.units - pinnedUnits > cap && q.items.length > 1) err(`${q.label} has ${q.units} units, over the ${cap}-unit limit`);
    const sum = q.items.reduce((a, i) => a + i.units, 0);
    if (sum !== q.units) err(`${q.label} says ${q.units} units but its classes add to ${sum}`);

    const year = Math.min(4, Math.floor(q.index / 3) + 1);
    for (const i of q.items) {
      if (i.placeholder) continue;
      const c = catalog.get(baseId(i.id));
      if (!c) { err(`${i.id} isn't in UCI's catalog`); continue; }
      const moved = s.pinned[i.id] !== undefined;
      // 3. Offered that season (from UCI's past schedules).
      const seasons = offeredSeasons(c.terms, ACADEMIC_FALL - 4);
      if (!moved && seasons && !seasons.has(q.season)) err(`${label(i.id)} in ${q.label}, but UCI only offers it in ${[...seasons].join("/")}`);
      // 4. Prerequisites, checked against the course's real prerequisite tree (not the planner's
      //    own list): everything finished before this quarter, coreqs allowed the same quarter.
      const before = new Set([...done, ...[...where].filter(([, at]) => at < q.index).map(([id]) => baseId(id))]);
      const same = new Set([...where].filter(([, at]) => at === q.index).map(([id]) => baseId(id)));
      const status = prereqStatus(c.prerequisiteTree, { have: before, sameQuarter: same, exams: new Map(Object.entries(credit.exams).map(([k, v]) => [k.toUpperCase(), v])) });
      if (!status.met && !moved) {
        const missing = status.missing.map((m) => (m.kind === "course" ? m.id : m.kind === "exam" ? `exam: ${m.name}` : m.text));
        // The planner deliberately skips prerequisites it can't schedule (retired courses, placement
        // exams); only a missing course that exists and is offered is a real mistake.
        const real = status.missing.filter((m) => m.kind === "course" && catalog.has(m.id) && offeredSeasons(catalog.get(m.id)!.terms, ACADEMIC_FALL - 4) !== null && !s.removed.includes(m.id));
        if (real.length) err(`${label(i.id)} in ${q.label} before its prerequisite ${real.map((m) => (m.kind === "course" ? m.id : "")).join(", ")}`);
        else warn(`${label(i.id)} in ${q.label}: needs ${missing.join(" / ")} (an exam, placement, or retired course the plan can't schedule)`);
      }
      // 5. Class standing.
      const earliest = earliestQuarter(i, c, r.gradAt);
      if (!moved && q.index < earliest) err(`${label(i.id)} (${c.courseLevel ?? c.restriction}) in year ${year}, too early`);
      const restriction = checkRestriction(c.restriction, { year, majorName: s.major.name });
      if (restriction.kind === "blocked" && !moved) warn(`${label(i.id)} in ${q.label}: restricted ("${c.restriction}")`);
    }
  }

  // A requirement that names one course N times ("2 Courses Of LIT JRN 103") allows it N times.
  const demanded = new Map<string, number>();
  const walk = (req: Requirement) => {
    if (req.requirementType === "Group") req.requirements.forEach(walk);
    else if (req.requirementType === "Course" && req.courses.length === 1) {
      const id = normalizeCourseId(req.courses[0]);
      demanded.set(id, (demanded.get(id) ?? 0) + req.courseCount);
    }
  };
  s.major.requirements.forEach(walk);
  const allowed = (id: string) => Math.max(1, catalog.get(id)?.maxTimes ?? 1, demanded.get(id) ?? 0);

  // 7. Each class appears at most as often as UCI allows.
  const times = new Map<string, number>();
  for (const id of where.keys()) if (!id.startsWith("placeholder:")) times.set(baseId(id), (times.get(baseId(id)) ?? 0) + 1);
  for (const [id, k] of times) if (k + (done.has(id) ? 1 : 0) > allowed(id)) err(`${id} planned ${k} times${done.has(id) ? " (plus once already taken)" : ""}, allowed ${allowed(id)}`);

  // 8. Every major requirement is met by finished + planned classes (independent check).
  const have = new Map<string, number>();
  for (const id of done) have.set(id, (have.get(id) ?? 0) + 1);
  for (const id of where.keys()) if (!id.startsWith("placeholder:")) have.set(baseId(id), (have.get(baseId(id)) ?? 0) + 1);
  const placeholders = p.quarters.flatMap((q) => q.items).filter((i) => i.placeholder).map((i) => i.title)
    .concat(p.unscheduled.filter((u) => u.item.placeholder).map((u) => u.item.title));
  const unmet: string[] = [];
  for (const req of s.major.requirements) if (!satisfied(req, have, placeholders, catalog)) unmet.push(req.label);
  // Fine when the page says so: a warning naming it, the student removed one of its classes, or one
  // of its classes is listed under "Still required" because it couldn't be scheduled.
  const coursesIn = (req: Requirement): string[] => req.requirementType === "Group" ? req.requirements.flatMap(coursesIn) : req.courses.map(normalizeCourseId);
  const stillRequired = new Set([...p.removed.map((i) => baseId(i.id)), ...p.unscheduled.map((u) => baseId(u.item.id))]);
  for (const req of s.major.requirements.filter((x) => unmet.includes(x.label))) {
    const why = p.warnings.some((w) => w.includes(req.label)) ? "the page warns about it"
      : coursesIn(req).some((id) => stillRequired.has(id)) ? "listed under Still required"
      : null;
    (why ? warn : err)(`requirement "${req.label}" isn't covered by the plan${why ? ` (${why})` : ""}`);
  }

  // 9. Everything required is either in the plan or listed in red as still required.
  for (const u of p.unscheduled) if (!s.pinned[u.item.id]) warn(`couldn't schedule ${label(u.item.id)}: ${u.reason} (listed in "Still required")`);
  for (const id of s.removed) {
    if (where.has(id)) err(`removed ${id} still appears in the plan`);
    if (!p.removed.some((i) => i.id === id)) err(`removed ${id} isn't listed under "Still required"`);
  }
  for (const [id, q] of Object.entries(s.pinned)) {
    if (s.removed.includes(id)) continue;
    if (where.get(id) !== q && !p.unscheduled.some((u) => u.item.id === id)) err(`moved ${id} to quarter ${q} but it's in ${where.get(id)}`);
  }

  // 10. Graduation timing: on time unless the page says otherwise.
  const last = p.quarters.filter((q) => q.items.length).at(-1);
  if (last && last.index >= r.gradAt && !p.warnings.some((w) => w.includes("past your goal"))) err(`plan runs to ${last.label}, past the goal, with no warning`);
  if (last && last.index >= r.gradAt) warn(`plan runs to ${last.label}, past the ${termAt(r.gradAt - 1, s.entryYear).label} goal (the page warns)`);

  // 11. Unit math shown in the corner.
  if (r.unitsDone + r.unitsNeeded !== UNITS_TO_GRADUATE && r.unitsDone < UNITS_TO_GRADUATE) err(`units completed ${r.unitsDone} + needed ${r.unitsNeeded} ≠ 180`);
  if (r.perQuarter * r.quartersLeft < r.unitsNeeded) err(`per-quarter ${r.perQuarter} × ${r.quartersLeft} doesn't cover ${r.unitsNeeded} units`);
  if (r.perQuarter > s.maxUnits + 4 && !r.summersOn) warn(`needs ${r.perQuarter} units a quarter to finish on time, above the ${s.maxUnits}-unit limit`);

  // 12. GE progress counts are consistent.
  const geCourses: GeCourse[] = [
    ...[...done].map((id): GeCourse => ({ id, ge: geOf.get(id) ?? [], status: "done" })),
    ...[...where.keys()].filter((id) => !id.startsWith("placeholder:")).map((id): GeCourse => ({ id: baseId(id), ge: geOf.get(baseId(id)) ?? [], status: "planned" })),
  ];
  const ge = geProgress(geCourses, credit.ge);
  for (const [code, g] of Object.entries(ge)) {
    if (g.done < 0 || g.planned < 0) err(`GE ${code} has a negative count`);
    if (g.courses.length !== g.done + g.planned - (credit.ge[code] ?? 0) - (code === "GE-5" ? (credit.ge["GE-5A"] ?? 0) + (credit.ge["GE-5B"] ?? 0) : 0)) err(`GE ${code} count doesn't match its course list`);
  }
  return out;
}

// Is a requirement met by the classes the student has (with repeat counts) or by an open
// elective slot the plan added for it?
function satisfied(req: Requirement, have: Map<string, number>, placeholders: string[], catalog: Catalog): boolean {
  if (req.requirementType === "Group") {
    const met = req.requirements.filter((sub) => satisfied(sub, have, placeholders, catalog)).length;
    return met >= req.requirementCount;
  }
  const options = [...new Set(req.courses.map(normalizeCourseId))];
  const slots = placeholders.filter((t) => t === req.label).length;
  if (req.requirementType === "Course") {
    // A requirement naming one course N times ("2 quarters of ARTHIS 198") needs it N times.
    const counted = options.length === 1 ? (have.get(options[0]) ?? 0) : options.reduce((a, id) => a + Math.min(1, have.get(id) ?? 0) + Math.max(0, (have.get(id) ?? 0) - 1), 0);
    return counted + slots >= req.courseCount;
  }
  const units = options.reduce((a, id) => a + (have.get(id) ?? 0) * (catalog.get(id) ? unitsOf(catalog.get(id)!) : 0), 0);
  return units + slots * 4 >= req.unitCount;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

export type { Plan, PlannedItem };
