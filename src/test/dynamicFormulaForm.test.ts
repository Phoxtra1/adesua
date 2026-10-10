import { describe, it, expect } from "vitest";
import {
  resolveDefaultContentType,
  getEffectiveContentType,
  getTopicsForSubject,
  TOPICS_BY_SUBJECT,
} from "@/lib/formulaData";

describe("Dynamic Formula Form Content Type & Dipa Integration Tests", () => {
  it("determines correct default content type across all target subjects", () => {
    // 1. Mathematics
    expect(resolveDefaultContentType("Mathematics", "Number and Numeration")).toBe("calculative");
    expect(resolveDefaultContentType("Mathematics", "Holistic Learning and Progression")).toBe("hybrid");

    // 2. Chemistry
    expect(resolveDefaultContentType("Chemistry", "Mole Concept")).toBe("calculative");
    expect(resolveDefaultContentType("Chemistry", "Atomic Structure")).toBe("non-calculative");
    expect(resolveDefaultContentType("Chemistry", "Thermodynamics & Energetics")).toBe("hybrid");

    // 3. Biology
    expect(resolveDefaultContentType("Biology", "Cell Structure & Function")).toBe("non-calculative");
    expect(resolveDefaultContentType("Biology", "Genetics & Inheritance")).toBe("hybrid");

    // 4. Agricultural Science
    expect(resolveDefaultContentType("Agricultural Science", "Crop Production & Management")).toBe("non-calculative");
    expect(resolveDefaultContentType("Agricultural Science", "Soil Science & Fertility")).toBe("hybrid");

    // 5. Geography
    expect(resolveDefaultContentType("Geography", "Physical Geography & Landforms")).toBe("non-calculative");
    expect(resolveDefaultContentType("Geography", "Map Reading & Scaled Calculations")).toBe("calculative");

    // 6. Computer Science / ICT
    expect(resolveDefaultContentType("ICT / Computing", "Bits and Bytes")).toBe("calculative");
    expect(resolveDefaultContentType("ICT / Computing", "Computer Hardware & System Software")).toBe("non-calculative");

    // 7. English Language
    expect(resolveDefaultContentType("English Language", "Essay Structures")).toBe("non-calculative");

    // 8. History
    expect(resolveDefaultContentType("History", "African History & Civilizations")).toBe("non-calculative");
  });

  it("resolves effective content type with manual overrides", () => {
    // Default topic type
    const defaultType = getEffectiveContentType({ subject: "Chemistry", topic: "Atomic Structure" });
    expect(defaultType).toBe("non-calculative");

    // Override to calculative
    const overrideType = getEffectiveContentType({ subject: "Chemistry", topic: "Atomic Structure", contentType: "calculative" });
    expect(overrideType).toBe("calculative");

    // Non-math legacy flag
    const legacyType = getEffectiveContentType({ subject: "Chemistry", topic: "Atomic Structure", isNonMathMethod: true });
    expect(legacyType).toBe("non-calculative");
  });

  it("fetches topic lists for subjects correctly", () => {
    const mathTopics = getTopicsForSubject("Mathematics");
    expect(mathTopics.length).toBeGreaterThan(0);
    expect(mathTopics.some((t) => t.name === "Holistic Learning and Progression")).toBe(true);

    const historyTopics = getTopicsForSubject("History");
    expect(historyTopics.length).toBeGreaterThan(0);
    expect(historyTopics.every((t) => t.defaultContentType === "non-calculative")).toBe(true);
  });

  it("handles free-text topics dynamically and resolves content types", () => {
    // Custom free-text calculative topic
    const customCalcTopic = "Advanced Quantum Field Calculations";
    expect(resolveDefaultContentType("Physics", customCalcTopic)).toBe("calculative");

    // Custom free-text non-calculative topic
    const customEssayTopic = "Formal Argumentative Essay Writing Rules";
    expect(resolveDefaultContentType("English Language", customEssayTopic)).toBe("non-calculative");

    // Custom free-text hybrid topic
    const customHybridTopic = "Bio-statistical Analysis";
    expect(getEffectiveContentType({ subject: "Biology", topic: customHybridTopic })).toBe("hybrid");
  });
});
