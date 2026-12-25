import { describe, expect, it } from "vitest";
import { strokeMinInterval } from "./sound";

describe("shop audio throttle", () => {
  it("keeps high-speed Dillon strokes rhythmic instead of noisy", () => {
    expect(strokeMinInterval(0.8)).toBe(40);
    expect(strokeMinInterval(18)).toBe(70);
    expect(strokeMinInterval(45)).toBe(90);
  });
});
