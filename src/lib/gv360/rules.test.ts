import { describe, expect, it } from "vitest";
import {
  addBusinessDays,
  canDeactivate,
  validateFile,
  validateHours,
  validatePeriod,
} from "./rules";

describe("GV360 domain rules", () => {
  it("accepts valid periods and rejects reversed, oversized, and impossible dates", () => {
    expect(validatePeriod("2026-11-01", "2026-11-30")).toBe("");
    expect(validatePeriod("2026-11-30", "2026-11-01")).toContain("inicial");
    expect(validatePeriod("2025-01-01", "2026-11-30")).toContain("365");
    expect(validatePeriod("2026-02-30", "2026-03-01")).toContain("válidas");
  });

  it("computes a minimum request date in business days", () => {
    expect(addBusinessDays("2026-11-27", 2)).toBe("2026-12-01");
  });

  it("enforces file type/size and daily hour limits", () => {
    expect(validateFile({ name: "briefing.exe", size: 1024 }, "request")).toContain("Formato");
    expect(validateFile({ name: "briefing.pdf", size: 26 * 1024 * 1024 }, "request")).toContain(
      "25 MB",
    );
    expect(validateHours(2, 22)).toBe("");
    expect(validateHours(2, 23)).toContain("24 horas");
  });

  it("prevents deactivation while an active or soon-expiring contract exists", () => {
    expect(canDeactivate(["Vigente"])).toBe(false);
    expect(canDeactivate(["A vencer"])).toBe(false);
    expect(canDeactivate(["Cancelado"])).toBe(true);
  });
});
