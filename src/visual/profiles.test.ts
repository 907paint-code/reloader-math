import { describe, expect, it } from "vitest";
import { CALIBERS } from "../data/calibers";
import { PRESSES } from "../data/presses";
import { CARTRIDGE_LOOKS, PRESS_LOOKS, getCartridgeLook } from "./profiles";

describe("visual profiles", () => {
  it("covers every caliber with a distinct cartridge look", () => {
    for (const caliber of CALIBERS) {
      expect(CARTRIDGE_LOOKS[caliber.id]).toBeTruthy();
    }
    expect(getCartridgeLook("9mm").kind).toBe("pistol");
    expect(getCartridgeLook("45acp").caseWidth).toBeGreaterThan(getCartridgeLook("9mm").caseWidth);
    expect(getCartridgeLook("338lm").caseLen).toBeGreaterThan(getCartridgeLook("308").caseLen);
    expect(getCartridgeLook("65cm").bullet).toBe("vld");
    expect(getCartridgeLook("65cm").tipColor).toBe("#c62828");
  });

  it("covers every press with a matching station count", () => {
    expect(PRESS_LOOKS).toHaveLength(PRESSES.length);
    expect(PRESS_LOOKS[0].family).toBe("single");
    expect(PRESS_LOOKS[1].stations).toBe(4);
    expect(PRESS_LOOKS[2].casefeeder).toBe(true);
    expect(PRESS_LOOKS[3].swager).toBe(true);
    expect(PRESS_LOOKS[4].autoDrive).toBe(true);
  });
});
