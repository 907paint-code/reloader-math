import { describe, expect, it } from "vitest";
import { getCartridgeLook } from "../visual/profiles";
import { bulletLathePoints, cartridgeMetrics, caseLathePoints, tipLathePoints } from "./cartridgeProfile";

describe("3D cartridge lathe profiles", () => {
  it("keeps 9mm slimmer than .45 ACP and .338 LM longer than .308", () => {
    const nine = cartridgeMetrics(getCartridgeLook("9mm"));
    const fortyFive = cartridgeMetrics(getCartridgeLook("45acp"));
    const threeOhEight = cartridgeMetrics(getCartridgeLook("308"));
    const lapua = cartridgeMetrics(getCartridgeLook("338lm"));
    expect(nine.caseRadius).toBeLessThan(fortyFive.caseRadius);
    expect(lapua.caseLen).toBeGreaterThan(threeOhEight.caseLen);
    expect(getCartridgeLook("223").kind).toBe("rifle");
  });

  it("builds closed lathe profiles for every silhouette family", () => {
    for (const id of ["9mm", "45acp", "223", "300blk", "308", "65cm", "338lm"]) {
      const look = getCartridgeLook(id);
      expect(caseLathePoints(look).length).toBeGreaterThan(6);
      expect(bulletLathePoints(look).length).toBeGreaterThan(5);
    }
    expect(tipLathePoints(getCartridgeLook("65cm"))).not.toBeNull();
    expect(tipLathePoints(getCartridgeLook("9mm"))).toBeNull();
  });
});
