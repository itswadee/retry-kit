// Loads the BUILT package by its own name, exactly as an ESM consumer would.
import assert from "node:assert/strict";
import { RetryError, retry } from "@itswade/retry-kit";

let calls = 0;
const value = await retry(() => (++calls < 2 ? Promise.reject(new Error("x")) : "ok"), {
  initialDelay: 1,
});

assert.equal(value, "ok");
assert.equal(typeof RetryError, "function");
console.log("ESM import ok");
