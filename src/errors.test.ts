import { describe, expect, it } from "vitest";
import { EnvValidationError } from "./errors.js";

describe("EnvValidationError", () => {
  it("labels an issue with no path as ENV", () => {
    const error = new EnvValidationError([{ message: "Required" }], "zod");

    expect(error.message).toBe("Environment validation failed (using zod):\n  - ENV: Required");
  });

  it("labels an issue with an empty path as ENV", () => {
    const error = new EnvValidationError([{ message: "Required", path: [] }], "zod");

    expect(error.message).toBe("Environment validation failed (using zod):\n  - ENV: Required");
  });

  it("joins path segments, including PathSegment objects, with dots", () => {
    const error = new EnvValidationError(
      [{ message: "Required", path: ["DB", { key: "host" }, 0] }],
      "zod",
    );

    expect(error.message).toContain("  - DB.host.0: Required");
  });
});
