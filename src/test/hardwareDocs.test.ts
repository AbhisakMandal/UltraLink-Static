import { describe, expect, it } from "vitest";
import { docUrl, HARDWARE_DOCS } from "../hardware/docRegistry";

describe("Hardware Design Document Registry Integrity", () => {
  it("contains 22 unique real document entries with valid subpath URLs and zero PHYSICALLY TESTED claims", () => {
    expect(HARDWARE_DOCS.length).toBe(22);
    const ids = new Set(HARDWARE_DOCS.map((d) => d.id));
    expect(ids.size).toBe(HARDWARE_DOCS.length);

    for (const doc of HARDWARE_DOCS) {
      expect(doc.relPath.endsWith(".md")).toBe(true);
      expect(doc.relPath).not.toContain("simulation_parameters.md");
      expect(docUrl(doc)).toContain("/hardware-design/docs/");
      expect(doc.statuses.length).toBeGreaterThan(0);
      expect(doc.statuses).not.toContain("PHYSICALLY TESTED");
      expect(doc.revision.length).toBeGreaterThan(0);
    }
  });
});
