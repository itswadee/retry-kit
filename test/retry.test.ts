import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computeDelay, RetryError, retry } from "../src/index.js";

describe("retry", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("returns the first successful result", async () => {
    const fn = vi.fn().mockResolvedValue("ok");
    await expect(retry(fn)).resolves.toBe("ok");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("retries until it succeeds", async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new Error("boom"))
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValue("ok");
    const promise = retry(fn, { retries: 3, jitter: "none" });
    await vi.runAllTimersAsync();
    await expect(promise).resolves.toBe("ok");
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("throws RetryError with every error after the last attempt", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("down"));
    const promise = retry(fn, { retries: 2, jitter: "none" });
    const assertion = expect(promise).rejects.toMatchObject({
      name: "RetryError",
      attempts: 2,
      message: "Failed after 2 attempt(s): down",
    });
    await vi.runAllTimersAsync();
    await assertion;
    await promise.catch((e) => expect(e).toBeInstanceOf(RetryError));
  });

  it("stops early when shouldRetry returns false", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("400"));
    await expect(retry(fn, { retries: 5, shouldRetry: () => false })).rejects.toBeInstanceOf(
      RetryError,
    );
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("reports each retry through onRetry", async () => {
    const onRetry = vi.fn();
    const fn = vi.fn().mockRejectedValueOnce(new Error("x")).mockResolvedValue(1);
    const promise = retry(fn, { onRetry, jitter: "none", initialDelay: 100 });
    await vi.runAllTimersAsync();
    await promise;
    expect(onRetry).toHaveBeenCalledWith(expect.objectContaining({ attempt: 1, delay: 100 }));
  });

  it("stops waiting when the signal aborts", async () => {
    const controller = new AbortController();
    const fn = vi.fn().mockRejectedValue(new Error("x"));
    const promise = retry(fn, {
      signal: controller.signal,
      retries: 5,
      jitter: "none",
    });
    const assertion = expect(promise).rejects.toThrow("cancelled");
    await vi.advanceTimersByTimeAsync(0);
    controller.abort(new Error("cancelled"));
    await assertion;
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("rejects invalid retries", async () => {
    await expect(retry(() => 1, { retries: 0 })).rejects.toBeInstanceOf(RangeError);
  });
});

describe("computeDelay", () => {
  it("grows exponentially and respects maxDelay", () => {
    const opts = { initialDelay: 100, maxDelay: 500, jitter: "none" } as const;
    expect([1, 2, 3, 4].map((n) => computeDelay(n, opts))).toEqual([100, 200, 400, 500]);
  });

  it("applies full jitter", () => {
    expect(computeDelay(3, { initialDelay: 100 }, () => 0.5)).toBe(200);
  });
});
