import { describe, expect, it } from "vitest";
import { scheduleNext } from "./srs";

const now = new Date("2026-01-01T00:00:00Z");

describe("scheduleNext", () => {
  it("AGAIN দিলে progress রিসেট হয় এবং ১০ মিনিট পর due", () => {
    const result = scheduleNext(
      { ease: 2.5, interval: 10, repetitions: 4 },
      "AGAIN",
      now,
    );

    expect(result.repetitions).toBe(0);
    expect(result.interval).toBe(0);
    expect(result.ease).toBeCloseTo(2.3);
    expect(result.dueAt.getTime() - now.getTime()).toBe(10 * 60 * 1000);
  });

  it("প্রথম GOOD-এ interval ১ দিন, repetitions ১", () => {
    const result = scheduleNext(
      { ease: 2.5, interval: 0, repetitions: 0 },
      "GOOD",
      now,
    );

    expect(result.interval).toBe(1);
    expect(result.repetitions).toBe(1);
  });

  it("দ্বিতীয় GOOD-এ interval ৬ দিন", () => {
    const result = scheduleNext(
      { ease: 2.5, interval: 1, repetitions: 1 },
      "GOOD",
      now,
    );

    expect(result.interval).toBe(6);
    expect(result.repetitions).toBe(2);
  });

  it("তৃতীয় GOOD-এ interval = interval × ease", () => {
    const result = scheduleNext(
      { ease: 2.5, interval: 6, repetitions: 2 },
      "GOOD",
      now,
    );

    expect(result.interval).toBe(15);
  });

  it("EASY-তে ease বাড়ে, HARD-এ কমে", () => {
    const easy = scheduleNext({ ease: 2.5, interval: 6, repetitions: 3 }, "EASY", now);
    const hard = scheduleNext({ ease: 2.5, interval: 6, repetitions: 3 }, "HARD", now);

    expect(easy.ease).toBeGreaterThan(2.5);
    expect(hard.ease).toBeLessThan(2.5);
  });

  it("ease কখনো 1.3-এর নিচে নামে না", () => {
    const result = scheduleNext(
      { ease: 1.3, interval: 0, repetitions: 0 },
      "AGAIN",
      now,
    );

    expect(result.ease).toBe(1.3);
  });

  it("dueAt-এ interval দিন যোগ হয়", () => {
    const result = scheduleNext(
      { ease: 2.5, interval: 6, repetitions: 2 },
      "GOOD",
      now,
    );
    const days = (result.dueAt.getTime() - now.getTime()) / (24 * 60 * 60 * 1000);

    expect(days).toBe(result.interval);
  });
});