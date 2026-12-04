import { describe, expect, it } from "vitest";
import { RetriesExhaustedError, withRetry } from "../src/retry.ts";

const POLICY = { maxRetries: 3, baseDelayMs: 100 };

function recordingClock() {
  const sleeps: number[] = [];
  return {
    sleeps,
    sleep: (milliseconds: number) => {
      sleeps.push(milliseconds);
      return Promise.resolve();
    },
  };
}

function failingTimes(failures: number) {
  let calls = 0;
  const operation = () => {
    calls++;
    return calls <= failures ? Promise.reject(new Error(`timeout ${String(calls)}`)) : Promise.resolve("html");
  };
  return { operation, calls: () => calls };
}

describe("withRetry", () => {
  it("retries with exponential backoff and returns the first success", async () => {
    const clock = recordingClock();
    const { operation, calls } = failingTimes(2);

    await expect(withRetry(operation, POLICY, () => true, clock)).resolves.toBe("html");
    expect(calls()).toBe(3);
    expect(clock.sleeps).toEqual([100, 200]);
  });

  it("gives up after the maximum number of retries and reports the last error", async () => {
    const clock = recordingClock();
    const { operation, calls } = failingTimes(10);

    const failure = withRetry(operation, POLICY, () => true, clock);

    await expect(failure).rejects.toBeInstanceOf(RetriesExhaustedError);
    await expect(failure).rejects.toThrow("failed after 4 attempt(s): timeout 4");
    expect(calls()).toBe(4);
    expect(clock.sleeps).toEqual([100, 200, 400]);
  });

  it("does not retry an error the caller marks as permanent", async () => {
    const clock = recordingClock();
    const { operation, calls } = failingTimes(10);

    await expect(withRetry(operation, POLICY, () => false, clock)).rejects.toThrow(
      "failed after 1 attempt(s): timeout 1",
    );
    expect(calls()).toBe(1);
    expect(clock.sleeps).toEqual([]);
  });
});
