// Load the BUILT package by its own name, exactly as a CommonJS consumer would.
const assert = require("node:assert/strict");
const { retry } = require("@itswade/retry-kit");

retry(() => "ok").then((value) => {
  assert.equal(value, "ok");
  console.log("CommonJS require ok");
});
