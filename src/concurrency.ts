import { setTimeout as sleep } from "node:timers/promises";

export interface Clock {
  now(): number;
  sleep(milliseconds: number): Promise<void>;
}

export const systemClock: Clock = {
  now: () => Date.now(),
  sleep: async (milliseconds) => {
    await sleep(milliseconds);
  },
};

export async function mapWithConcurrency<Item, Result>(
  items: readonly Item[],
  limit: number,
  mapper: (item: Item) => Promise<Result>,
): Promise<Result[]> {
  const results = new Array<Result>(items.length);
  const queue = items.entries();
  const runWorker = async (): Promise<void> => {
    for (const [index, item] of queue) {
      results[index] = await mapper(item);
    }
  };
  const workerCount = Math.max(1, Math.min(limit, items.length));
  await Promise.all(Array.from({ length: workerCount }, runWorker));
  return results;
}

export function createThrottle(minIntervalMs: number, clock: Clock = systemClock): () => Promise<void> {
  let nextSlotAt = 0;
  return async () => {
    const now = clock.now();
    const slotAt = Math.max(now, nextSlotAt);
    nextSlotAt = slotAt + minIntervalMs;
    await clock.sleep(slotAt - now);
  };
}
