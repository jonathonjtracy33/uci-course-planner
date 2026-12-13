// "Available GEs": classes a student could add to their upcoming quarter that count toward a GE
// category, narrowed to ones they can actually take (offered, open seats once UCI posts the
// Schedule of Classes, prerequisites done, not restricted away from them). Students can browse one
// GE category (II, Va, VI, ...) or classes that count toward two or more; with no filter they get
// the best fits, chosen the same way as the GE recommender.
import type { GeProgress } from "./ge";
import { fills, openNeeds, recommendGes, redundant, type GeCandidate } from "./ge-recommend";
import { courseStatus, type Missing, type StudentState } from "./prereq-status";
import { checkRestriction, type RestrictionCheck, type Standing } from "./restrictions";
import { SEASON_LETTER, type Season } from "./planner/types";

// null = best for me; a GE code ("GE-6"); or "multi" = counts toward 2+ GE categories
export type GeFilter = string | null;
export const MULTI = "multi";

// Va and Vb are one category (V) for "counts toward several": one course can't fill both.
export const geCategoryCount = (ge: string[]) => new Set(ge.map((g) => (g.startsWith("GE-5") ? "GE-5" : g))).size;

export type AvailableGe = {
  course: GeCandidate;
  fills: string[]; // GE categories (or "GE-5") it would add progress to
  alreadyDone: string[]; // its GE categories the student has already covered
  missing: Missing[];
  restriction: RestrictionCheck;
};

export type AvailableGes = {
  results: AvailableGe[];
  // With a category picked that the student has already covered, that category, for a
  // "you've already done this one" reminder.
  coveredInSubject: string[];
};

const OPEN = new Set(["OPEN", "NewOnly"]);

export function availableGes(input: {
  courses: readonly GeCandidate[];
  progress: GeProgress;
  season: Season;
  student: StudentState;
  standing: Standing;
  owned: Set<string>; // taken, credited, or already planned
  scheduleTerm: string | null; // the quarter's label once UCI has posted its Schedule of Classes
  filter: GeFilter;
  openUnits: number;
  limit?: number; // for "best for me"
}): AvailableGes {
  const open = openNeeds(input.progress);
  // Once the schedule is posted it's the source of truth: offered that quarter, with a seat open.
  // Before then, classes UCI usually offers that season.
  const offered = (c: GeCandidate) =>
    input.scheduleTerm
      ? c.live?.term === input.scheduleTerm && OPEN.has(c.live.status)
      : c.seasons === "*" || c.seasons.includes(SEASON_LETTER[input.season]);
  const inFilter = (c: GeCandidate) =>
    !input.filter || (input.filter === MULTI ? geCategoryCount(c.ge) >= 2 : c.ge.includes(input.filter));
  const subjectPool = input.courses.filter((c) => c.ge.length > 0 && offered(c) && inFilter(c));

  const takeable: AvailableGe[] = [];
  for (const course of subjectPool) {
    if (input.owned.has(course.id) || redundant(course, input.owned)) continue;
    const status = courseStatus(course, input.student);
    const restriction = checkRestriction(course.restriction, input.standing);
    if (!status.met || restriction.kind === "blocked") continue;
    const f = fills(course, open);
    takeable.push({ course, fills: f, alreadyDone: course.ge.filter((g) => !f.includes(g) && !(g.startsWith("GE-5") && f.includes("GE-5"))), missing: status.missing, restriction });
  }

  if (!input.filter) {
    const byId = new Map(takeable.map((a) => [a.course.id, a]));
    const picks = recommendGes({
      candidates: takeable.map((a) => ({ ...a.course, seasons: "*" })), // already filtered to this quarter
      progress: input.progress,
      season: input.season,
      student: input.student,
      standing: input.standing,
      exclude: new Set(),
      openUnits: input.openUnits,
      limit: input.limit ?? 5,
    });
    return { results: picks.map((p) => ({ ...byId.get(p.course.id)!, fills: p.fills })), coveredInSubject: [] };
  }

  // A Va or Vb class still helps while Category V's three-course total is unfinished.
  const covered = (code: string) => !open.has(code) && !(code.startsWith("GE-5") && open.has("GE-5"));
  const coveredInSubject = input.filter !== MULTI && input.filter && covered(input.filter) ? [input.filter] : [];

  const lowerFirst = input.standing.year <= 2;
  const seats = (a: AvailableGe) => a.course.live?.seatsLeft ?? 0;
  const results = takeable.sort((a, b) =>
    Number(b.fills.length > 0) - Number(a.fills.length > 0) ||
    b.fills.length - a.fills.length ||
    Number(a.restriction.kind === "priority") - Number(b.restriction.kind === "priority") ||
    (lowerFirst ? Number(a.course.number >= 100) - Number(b.course.number >= 100) : 0) ||
    seats(b) - seats(a) ||
    a.course.code.localeCompare(b.course.code));
  return { results, coveredInSubject };
}
