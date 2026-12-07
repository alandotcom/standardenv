import type { StandardSchemaV1 } from "@standard-schema/spec";
import { describe, expect, it } from "vitest";
import { EnvValidationError } from "./errors.js";
import { envParse } from "./structured.js";

/** A validator with no `~standard` property, which `envParse` must report rather than throw on. */
const parseWithNonCompliantValidator = () =>
  envParse(
    { PORT: "3000" },
    // @ts-expect-error a validator with no "~standard" property is the case under test
    { port: { format: {}, env: "PORT" } },
  );

/** A Standard Schema validator that rejects every value with one issue, at `issuePath` when given. */
function alwaysFails(issuePath?: StandardSchemaV1.Issue["path"]): StandardSchemaV1<string, string> {
  return {
    "~standard": {
      version: 1,
      vendor: "test",
      validate: () => ({ issues: [{ message: "must be valid", path: issuePath }] }),
    },
  };
}

/** Run `envParse` and return the `EnvValidationError` it throws. */
function catchEnvValidationError(run: () => unknown): EnvValidationError {
  try {
    run();
  } catch (error) {
    if (error instanceof EnvValidationError) return error;
    throw error;
  }
  throw new Error("expected envParse to throw EnvValidationError");
}

describe("envParse", () => {
  it("reports a validator that does not implement Standard Schema", () => {
    expect(parseWithNonCompliantValidator).toThrow(EnvValidationError);
    expect(parseWithNonCompliantValidator).toThrow(/not Standard Schema compliant/);
  });

  it("names the env var once in each validation issue line", () => {
    const error = catchEnvValidationError(() =>
      envParse({ PORT: "abc" }, { port: { format: alwaysFails(), env: "PORT" } }),
    );

    expect(error.message).toBe(
      "Environment validation failed (using test):\n  - PORT: must be valid",
    );
  });

  it("keeps the validator's own message and puts the env var in the issue path", () => {
    const error = catchEnvValidationError(() =>
      envParse({ DB: "x" }, { db: { format: alwaysFails(["host"]), env: "DB" } }),
    );

    expect(error.issues).toEqual([{ message: "must be valid", path: ["DB", "host"] }]);
    expect(error.message).toContain("  - DB.host: must be valid");
  });
});
