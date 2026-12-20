export interface BackoffOptions {
  /** Delay before the first retry, in ms. Default 200. */
  initialDelay?: number;
  /** Upper bound for any single delay, in ms. Default 30_000. */
  maxDelay?: number;
  /** Multiplier applied after each attempt. Default 2. */
  factor?: number;
  /** Randomise delays to avoid thundering herds. Default "full". */
  jitter?: "full" | "none";
}

/**
 * Delay before retry number `attempt` (1 = first retry).
 * Exponential backoff with optional full jitter.
 */
export function computeDelay(
  attempt: number,
  { initialDelay = 200, maxDelay = 30_000, factor = 2, jitter = "full" }: BackoffOptions = {},
  random: () => number = Math.random,
): number {
  const exponential = Math.min(maxDelay, initialDelay * factor ** (attempt - 1));
  return jitter === "full" ? Math.round(random() * exponential) : exponential;
}

/** Resolve after `ms`, or reject early if `signal` aborts. */
export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
