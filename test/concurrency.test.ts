import { describe, expect, it } from "vitest";
import { createThrottle, mapWithConcurrency, type Clock } from "../src/concurrency.ts";

describe("mapWithConcurrency", () => {
  it("never runs more tasks at once than the limit and keeps input order", async () => {
    let running = 0;
    let maxRunning = 0;
    const results = await mapWithConcurrency([5, 1, 4, 2, 3], 2, async (delay) => {
      running++;
      maxRunning = Math.max(maxRunning, running);
      await new Promise((resolve) => setTimeout(resolve, delay));
      running--;
      return delay * 10;
    });

    expect(maxRunning).toBe(2);
    expect(results).toEqual([50, 10, 40, 20, 30]);
  });

  it("returns an empty array for no items", async () => {
    await expect(mapWithConcurrency([], 2, () => Promise.resolve(1))).resolves.toEqual([]);
  });
});

describe("createThrottle", () => {
  it("spaces calls at least the minimum interval apart, even when they arrive together", async () => {
    const sleeps: number[] = [];
    const clock: Clock = {
      now: () => 1_000,
      sleep: (milliseconds) => {
        sleeps.push(milliseconds);
        return Promise.resolve();
      },
    };
    const waitForSlot = createThrottle(500, clock);

    await Promise.all([waitForSlot(), waitForSlot(), waitForSlot()]);

    expect(sleeps).toEqual([0, 500, 1_000]);
  });
});
