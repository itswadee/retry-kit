/**
 * Thrown when every attempt has failed.
 * `errors` holds the error from each attemp, oldest first.
 */
export class RetryError extends Error {
  override readonly name = "RetryError";
  readonly attempts: number;
  readonly errors: readonly unknown[];

  constructor(errors: readonly unknown[]) {
    const last = errors.at(-1);
    const reason = last instanceof Error ? last.message : String(last);
    super(`Failed after ${errors.length} attempt(s): ${reason}`, {
      cause: last,
    });
    this.attempts = errors.length;
    this.errors = errors;
  }
}
