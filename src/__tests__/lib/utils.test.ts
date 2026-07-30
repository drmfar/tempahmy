import { describe, it, expect } from "vitest";
import { cn } from "@/lib/utils";

describe("cn (className utility)", () => {
  it("merges class names with clsx and tailwind-merge", () => {
    const result = cn("px-4", "py-2");
    expect(result).toBe("px-4 py-2");
  });

  it("removes tailwind conflicts via twMerge", () => {
    const result = cn("px-4", "px-6");
    // twMerge resolves the conflict: last class wins for same utility
    expect(result).toBe("px-6");
  });

  it("handles conditional classes", () => {
    const result = cn("base", false && "hidden", "extra");
    expect(result).toBe("base extra");
  });

  it("handles undefined and null gracefully", () => {
    const result = cn("base", undefined, null, "extra");
    expect(result).toBe("base extra");
  });
});
