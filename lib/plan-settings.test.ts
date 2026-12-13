import { describe, expect, it } from "vitest";
import { fromStanding, parseSettings, serializeSettings } from "./plan-settings";

describe("share links", () => {
  it("round-trips every setting through the URL", () => {
    const settings = { entryYear: 2025, firstQuarter: 3, maxUnits: 18, taken: ["I&CSCI31", "WRITING50"], ap: { "AP Physics C: Mechanics": 5 }, hsLanguage: true, added: [{ id: "ANTHRO2A", quarter: 4 }], fill: true, setup: 6, unitsDone: 52, pace: "early" as const, grad: 10, summer: true, sections: ["35010", "35020"], pinned: [{ id: "MATH2B", quarter: 5 }, { id: "DRAMA101#2", quarter: 2.5 }], dropped: ["STATS67", "placeholder:0"] };
    expect(parseSettings(serializeSettings(settings, 2026), 2026)).toEqual(settings);
  });

  it("leaves defaults out of the URL and ignores junk", () => {
    expect(serializeSettings(parseSettings("", 2026), 2026)).toBe("");
    expect(parseSettings("?units=99&from=-1&ap=AP+Biology:9&ge=X@abc", 2026)).toMatchObject({ maxUnits: 16, firstQuarter: 0, ap: {}, added: [] });
  });

  it("turns year in college and starting term into plan settings", () => {
    expect(fromStanding(1, 2026, "Fall")).toEqual({ entryYear: 2026, firstQuarter: 0 });
    expect(fromStanding(2, 2026, "Winter")).toEqual({ entryYear: 2025, firstQuarter: 4 });
    expect(fromStanding(3, 2027, "Fall")).toEqual({ entryYear: 2025, firstQuarter: 6 });
  });

  it("reads the pace, including from older links that only had a graduation quarter", () => {
    expect(parseSettings("?pace=balanced", 2026).pace).toBe("balanced");
    expect(parseSettings("?grad=10&summer=1", 2026).pace).toBe("early");
    expect(parseSettings("?grad=15", 2026).pace).toBe("balanced");
    expect(parseSettings("", 2026).pace).toBe("ontime");
  });

  it("still reads links made before \"ge\" was renamed to \"add\"", () => {
    expect(parseSettings("?ge=WRITING50@0", 2026).added).toEqual([{ id: "WRITING50", quarter: 0 }]);
  });
});

import { isBeforeLiveTerm } from "./term-dates";

describe("quarters already underway", () => {
  it("compares quarters across a year boundary", () => {
    expect(isBeforeLiveTerm("Fall 2026", "Winter 2027")).toBe(true);
    expect(isBeforeLiveTerm("Winter 2027", "Winter 2027")).toBe(false);
    expect(isBeforeLiveTerm("Spring 2027", "Winter 2027")).toBe(false);
    expect(isBeforeLiveTerm("Fall 2026", null)).toBe(false);
  });
});
