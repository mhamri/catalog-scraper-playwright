import { systemClock, type Clock } from "./concurrency.ts";

export interface RetryPolicy {
  maxRetries: number;
  baseDelayMs: number;
}

export class RetriesExhaustedError extends Error {
  readonly attempts: number;

  constructor(attempts: number, cause: unknown) {
    super(`failed after ${String(attempts)} attempt(s): ${firstLineOf(cause)}`, { cause });
    this.name = "RetriesExhaustedError";
    this.attempts = attempts;
  }
}

export function firstLineOf(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.split("\n", 1)[0] ?? message;
}

export async function withRetry<Result>(
  operation: () => Promise<Result>,
  policy: RetryPolicy,
  isRetryable: (error: unknown) => boolean,
  clock: Pick<Clock, "sleep"> = systemClock,
): Promise<Result> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (attempt >= policy.maxRetries || !isRetryable(error)) {
        throw new RetriesExhaustedError(attempt + 1, error);
      }
      await clock.sleep(policy.baseDelayMs * 2 ** attempt);
    }
  }
}
