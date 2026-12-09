import { describe, expect, it } from "vitest";
import { hello } from "./index.js";

describe("template", () => {
  it("says hello", () => {
    expect(hello("agent")).toBe("Hello, agent");
  });
});
