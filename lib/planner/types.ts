import type { PrereqTree } from "@/db/schema";

export type CatalogCourse = {
  id: string;
  title: string;
  minUnits: number;
  maxUnits: number;
  prerequisiteTree: PrereqTree | null;
  terms: string[]; // past offerings, e.g. "2024 Fall"
  courseLevel?: string | null; // "Upper Division (100-199)"
  restriction?: string | null; // "Seniors only."
  maxTimes?: number; // times it can be taken for credit; default 1
  honors?: boolean; // an honors section ("CHEM H52B"), usually limited to honors students
};

export type Catalog = Map<string, CatalogCourse>;

export type Season = "Fall" | "Winter" | "Spring" | "Summer";
export const SEASONS: Season[] = ["Fall", "Winter", "Spring"]; // the regular academic year

// One letter per season for compact offering patterns ("FWS"). Summer is "U" so it doesn't clash with Spring.
export const SEASON_LETTER: Record<Season, string> = { Fall: "F", Winter: "W", Spring: "S", Summer: "U" };

// Quarter indexes count from the student's first Fall: 0 Fall, 1 Winter, 2 Spring of year 1, 3 Fall
// of year 2, and so on. A summer sits between Spring and the next Fall, so it gets a half index
// (2.5 = the summer after year 1).
export function termAt(index: number, startYear: number) {
  const summer = !Number.isInteger(index);
  const season: Season = summer ? "Summer" : SEASONS[index % 3];
  const year = startYear + Math.floor(index / 3) + (season === "Fall" ? 0 : 1);
  return { index, season, year, label: `${season} ${year}` };
}

// Every term from `first` up to (not including) `end`, with summers after each Spring if wanted.
export function termIndexes(first: number, end: number, summers: boolean): number[] {
  const out: number[] = [];
  for (let q = Math.ceil(first); q < end; q++) {
    out.push(q);
    if (summers && q % 3 === 2 && q + 0.5 < end) out.push(q + 0.5);
  }
  if (!Number.isInteger(first)) out.unshift(first); // planning starts in a summer
  return out;
}

export type PlanOptions = {
  startYear: number; // calendar year of the student's first Fall at UCI
  firstQuarter?: number; // quarters since that Fall to start planning from (0 = Fall of year 1); earlier ones are done
  completed?: string[]; // courses already taken (or transferred in)
  exams?: Record<string, number>; // exam name -> score, e.g. { "AP CALCULUS BC": 5 }
  maxUnitsPerQuarter?: number; // whole-quarter limit, default 16
  balance?: boolean; // spread major courses evenly to leave room for GEs; default true
  quarters?: number; // graduate within this many quarters of starting, default 12 (4 years)
  summers?: boolean; // also plan summer sessions (for graduating early)
  summerUnits?: number; // unit limit for a summer (two sessions), default 12
  maxQuarters?: number; // hard stop when a plan overflows, default 18
  offeredSince?: number; // only trust offerings from this year on; default startYear - 4
  pinned?: Record<string, number>; // item id -> quarter index the student moved it to
  removed?: string[]; // item ids the student took out of the plan
};

export type PlannedItem = {
  id: string; // course id, or "placeholder:<n>" for an open elective slot
  title: string;
  units: number;
  reason: string; // why it's in the plan, e.g. "Major: Stats 7 or 67" or "Prerequisite for IN4MATX 121"
  placeholder?: boolean;
  prereqs: string[]; // must be finished in an earlier quarter
  coreqs: string[]; // may be taken the same quarter
};

export type Quarter = {
  index: number; // quarters since the student's first Fall (0-11 for a 4-year plan)
  season: Season;
  year: number; // calendar year (Winter/Spring fall in the year after their Fall)
  label: string; // "Fall 2026"
  items: PlannedItem[];
  units: number;
};

export type Plan = {
  quarters: Quarter[];
  majorUnitsPerQuarter: number; // the load the balancer settled on

  unscheduled: { item: PlannedItem; reason: string }[];
  removed: PlannedItem[]; // required items the student took out of the plan
  warnings: string[];
};
