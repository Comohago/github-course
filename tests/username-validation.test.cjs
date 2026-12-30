const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const { runInNewContext } = require("node:vm");

const validationSource = readFileSync(
  join(__dirname, "..", "username-validation.js"),
  "utf8",
);
const validationContext = {};
runInNewContext(validationSource, validationContext);

const validateUsername = validationContext.validateUsername;

test("requires at least five characters", () => {
  assert.equal(validateUsername("Ab1!"), "length");
  assert.equal(validateUsername("Ab1!c"), null);
});

test("requires at least one digit", () => {
  assert.equal(validateUsername("Abcde!"), "digit");
});

test("requires at least one non-alphanumeric character", () => {
  assert.equal(validateUsername("Abc123"), "special");
});

test("accepts a username with a Unicode letter, a digit and a special character", () => {
  assert.equal(validateUsername("Éclair3!"), null);
});
