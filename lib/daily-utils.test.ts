import { describe, expect, it } from "vitest";
import {
  DAILY_SIZE,
  addDays,
  buildTrackerCells,
  calcGreenStreak,
  dateKeyInTz,
  formatBnNumber,
  formatDateKey,
  parseDateKey,
  weekdayIndex,
} from "./daily-utils";

describe("daily size + Bengali digits", () => {
  it("unlocks 5 words per day", () => {
    expect(DAILY_SIZE).toBe(5);
  });

  it("formats numbers with Bengali digits", () => {
    expect(formatBnNumber(5)).toBe("৫");
    expect(formatBnNumber(10)).toBe("১০");
  });
});

describe("dateKeyInTz", () => {
  it("uses the Dhaka calendar day, not the UTC day", () => {
    // 20:00 UTC on Dec 18 is 02:00 on Dec 19 in Dhaka (UTC+6).
    expect(dateKeyInTz(new Date("2026-12-18T20:00:00Z"))).toBe("2026-12-19");
  });

  it("stays on the same day just before Dhaka midnight", () => {
    // 17:59 UTC on Dec 18 is 23:59 on Dec 18 in Dhaka.
    expect(dateKeyInTz(new Date("2026-12-18T17:59:00Z"))).toBe("2026-12-18");
  });

  it("accepts another time zone", () => {
    expect(dateKeyInTz(new Date("2026-12-18T20:00:00Z"), "UTC")).toBe(
      "2026-12-18",
    );
  });
});

describe("addDays", () => {
  it("crosses month and year boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
  });

  it("handles leap years", () => {
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDays("2025-02-28", 1)).toBe("2025-03-01");
    expect(addDays("2024-03-01", -1)).toBe("2024-02-29");
  });

  it("round-trips with parseDateKey / formatDateKey", () => {
    expect(formatDateKey(parseDateKey("2026-03-05"))).toBe("2026-03-05");
    expect(addDays("2026-03-05", 0)).toBe("2026-03-05");
  });
});

describe("weekdayIndex", () => {
  it("returns 0 for Sunday ... 6 for Saturday", () => {
    expect(weekdayIndex("2026-12-20")).toBe(0); // Sunday
    expect(weekdayIndex("2026-12-18")).toBe(5); // Friday
    expect(weekdayIndex("2026-12-19")).toBe(6); // Saturday
  });
});

describe("buildTrackerCells", () => {
  it("builds 4 aligned Sunday-first weeks containing today", () => {
    // Friday 2026-12-18
    const cells = buildTrackerCells("2026-12-18", [
      "2026-12-17",
      "2026-12-18",
    ]);

    expect(cells).toHaveLength(28);
    expect(cells[0].weekday).toBe(0);
    expect(cells[0].key).toBe("2026-11-22"); // Sunday, 4 weeks before this week
    expect(cells[cells.length - 1].key).toBe("2026-12-19"); // Saturday of today's week

    const today = cells.find((cell) => cell.isToday);
    expect(today?.key).toBe("2026-12-18");
    expect(today?.weekday).toBe(5);
    expect(today?.completed).toBe(true);

    expect(cells.find((cell) => cell.key === "2026-12-17")?.completed).toBe(true);
    expect(cells.find((cell) => cell.key === "2026-12-16")?.completed).toBe(false);
    expect(cells.find((cell) => cell.key === "2026-12-18")?.isFuture).toBe(false);
    expect(cells[cells.length - 1].isFuture).toBe(true);
    expect(cells.filter((cell) => cell.isFuture)).toHaveLength(1);
  });

  it("has no future cells when today is Saturday", () => {
    const cells = buildTrackerCells("2026-12-19", []);
    expect(cells.every((cell) => !cell.isFuture)).toBe(true);
    const last = cells[cells.length - 1];
    expect(last.isToday).toBe(true);
    expect(last.weekday).toBe(6);
    expect(cells[0].key).toBe("2026-11-22");
  });

  it("puts a Sunday today at the start of the last row", () => {
    const cells = buildTrackerCells("2026-12-20", []);
    expect(cells).toHaveLength(28);
    const todayIndex = cells.findIndex((cell) => cell.isToday);
    expect(todayIndex).toBe(21); // first column of the 4th row
    expect(cells.filter((cell) => cell.isFuture)).toHaveLength(6);
  });

  it("supports a custom number of weeks", () => {
    expect(buildTrackerCells("2026-12-18", [], 2)).toHaveLength(14);
  });
});

describe("calcGreenStreak", () => {
  it("counts consecutive completed days up to today", () => {
    expect(
      calcGreenStreak(["2026-12-16", "2026-12-17", "2026-12-18"], "2026-12-18"),
    ).toBe(3);
  });

  it("keeps the streak alive from yesterday while today is not done", () => {
    expect(calcGreenStreak(["2026-12-16", "2026-12-17"], "2026-12-18")).toBe(2);
  });

  it("breaks on a missed day", () => {
    expect(
      calcGreenStreak(
        ["2026-12-14", "2026-12-15", "2026-12-17", "2026-12-18"],
        "2026-12-18",
      ),
    ).toBe(2);
  });

  it("returns 0 when nothing recent is completed", () => {
    expect(calcGreenStreak([], "2026-12-18")).toBe(0);
    expect(calcGreenStreak(["2026-12-01"], "2026-12-18")).toBe(0);
  });

  it("handles streaks across month boundaries", () => {
    expect(calcGreenStreak(["2026-11-30", "2026-12-01"], "2026-12-01")).toBe(2);
  });
});
