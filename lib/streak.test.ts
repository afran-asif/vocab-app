import { describe, expect, it } from "vitest";
import { calcStreak } from "./streak";

const today = new Date(2026, 0, 15);

function daysAgo(count: number) {
  const date = new Date(today);
  date.setDate(date.getDate() - count);
  return date;
}

describe("calcStreak", () => {
  it("কোনো review না থাকলে 0", () => {
    expect(calcStreak([], today)).toBe(0);
  });

  it("শুধু আজ review করলে 1", () => {
    expect(calcStreak([today], today)).toBe(1);
  });

  it("আজ + গতকাল + পরশু = 3", () => {
    expect(calcStreak([daysAgo(0), daysAgo(1), daysAgo(2)], today)).toBe(3);
  });

  it("আজ না করেও গতকাল করলে streak ভাঙে না", () => {
    expect(calcStreak([daysAgo(1), daysAgo(2)], today)).toBe(2);
  });

  it("মাঝে ফাঁক থাকলে সেখানেই থামে", () => {
    expect(calcStreak([daysAgo(0), daysAgo(2), daysAgo(3)], today)).toBe(1);
  });

  it("একই দিনে একাধিক review = 1 দিন", () => {
    expect(
      calcStreak([today, today, new Date(2026, 0, 15, 18, 30)], today),
    ).toBe(1);
  });

  it("শুধু পুরনো review থাকলে 0", () => {
    expect(calcStreak([daysAgo(3), daysAgo(4)], today)).toBe(0);
  });
});