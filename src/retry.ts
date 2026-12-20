import { type BackoffOptions, computeDelay, sleep } from "./delay.js";
import { RetryError } from "./errors.js";

export interface RetryContext {
  /** 1 for the first call, 2 for the first retry, and so on. */
  attempt: number;
  /** Aborts when the caller's signal aborts. Pass it to fetch() and friends. */
  signal: AbortSignal | undefined;
}

export interface RetryOptions extends BackoffOptions {
  /** Total attempts, including the first. Default 3. */
  retries?: number;
  /** Return false to stop retrying for this error. Default: always retry. */
  shouldRetry?: (error: unknown, attempt: number) => boolean | Promise<boolean>;
  /** Called before each wait. Useful for logging. */
  onRetry?: (info: { error: unknown; attempt: number; delay: number }) => void;
  /** Cancels the current attempt's wait and stops further attempts. */
  signal?: AbortSignal;
}

/**
 * Call `fn` until it succeeds or `retries` attempts have failed.
 *
 * @example
 * const res = await retry(({ signal }) => fetch(url, { signal }), { retries: 5 })
 */
export async function retry<T>(
  fn: (context: RetryContext) => T | Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const { retries = 3, shouldRetry = () => true, onRetry, signal, ...backoff } = options;

  if (!Number.isInteger(retries) || retries < 1) {
    throw new RangeError(`retries must be an integer >= 1, got ${retries}`);
  }

  const errors: unknown[] = [];

  for (let attempt = 1; attempt <= retries; attempt++) {
    signal?.throwIfAborted();

    try {
      return await fn({ attempt, signal });
    } catch (error) {
      errors.push(error);
      if (signal?.aborted) throw signal.reason;
      const isLast = attempt === retries;
      if (isLast || !(await shouldRetry(error, attempt))) break;
      const delay = computeDelay(attempt, backoff);
      onRetry?.({ error, attempt, delay });
      await sleep(delay, signal);
    }
  }

  throw new RetryError(errors);
}
