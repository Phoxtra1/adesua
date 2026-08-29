import { describe, it, expect } from "vitest";
import {
  resolveLevelKey,
  resolveCategoryKey,
  getLearningActivityForLesson,
  getThinkDeeperPrompts,
} from "../lib/learningActivities";
import { splitIntoLessons } from "../lib/contentFormat";
import type { Book, Lesson } from "../lib/types";

describe("learningActivities", () => {
  it("correctly resolves level keys across format variations", () => {
    expect(resolveLevelKey("JHS")).toBe("JHS");
    expect(resolveLevelKey("Level 1")).toBe("JHS");
    expect(resolveLevelKey("Basic 7")).toBe("JHS");
    expect(resolveLevelKey("SHS")).toBe("SHS");
    expect(resolveLevelKey("Level 2")).toBe("SHS");
    expect(resolveLevelKey("Tertiary")).toBe("Tertiary");
    expect(resolveLevelKey("Level 300")).toBe("Tertiary");
    expect(resolveLevelKey("Professional")).toBe("Professional");
  });

  it("correctly resolves subject category keys", () => {
    expect(resolveCategoryKey("ICT", "computing")).toBe("ict");
    expect(resolveCategoryKey("Law & Ethics", "ethics")).toBe("law_ethics");
    expect(resolveCategoryKey("L & G", "governance")).toBe("leadership_governance");
    expect(resolveCategoryKey("Entrepreneurship", "business")).toBe("entrepreneurship");
  });

  it("generates level 1 ICT learning activity and prompts", () => {
    const book: Book = {
      id: "b1",
      title: "ICT Fundamentals Level 1",
      author: "Test Author",
      kind: "adesua",
      category: "ICT",
      level: "JHS",
      description: "Basic computer systems and safety",
      lessons: [{ title: "Chapter 1: Operating Systems & Mobile Safety", body: "Sample content..." }],
      status: "published",
      access: "free",
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
      versions: [],
    };
    const lesson: Lesson = { title: "Chapter 1: Operating Systems & Mobile Safety", body: "Sample content..." };

    const activity = getLearningActivityForLesson(book, lesson, "Level 1");
    expect(activity.categoryKey).toBe("ict");
    expect(activity.levelLabel).toContain("Level 1");
    expect(activity.challenge.title).toContain("Chapter 1: Operating Systems & Mobile Safety");

    const thinkDeeperPrompts = getThinkDeeperPrompts(book, lesson, "Level 1");
    expect(thinkDeeperPrompts.length).toBe(3);
    expect(thinkDeeperPrompts[0].question).toContain("Chapter 1: Operating Systems & Mobile Safety");
    expect(thinkDeeperPrompts[1].question).toContain("phishing");
  });

  it("generates level 2 ICT learning activity and prompts", () => {
    const book: Book = {
      id: "b2",
      title: "Advanced ICT Systems Level 2",
      author: "Test Author",
      kind: "adesua",
      category: "ICT",
      level: "SHS",
      description: "Networking and Database Security",
      lessons: [{ title: "Chapter 4: Network Protocols & Cloud Security", body: "Advanced networking content..." }],
      status: "published",
      access: "free",
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
      versions: [],
    };
    const lesson: Lesson = { title: "Chapter 4: Network Protocols & Cloud Security", body: "Advanced networking content..." };

    const activity = getLearningActivityForLesson(book, lesson, "Level 2");
    expect(activity.categoryKey).toBe("ict");
    expect(activity.levelLabel).toContain("Level 2");

    const thinkDeeperPrompts = getThinkDeeperPrompts(book, lesson, "Level 2");
    expect(thinkDeeperPrompts[0].question).toContain("architect a secure local network");
    expect(thinkDeeperPrompts[1].question).toContain("Data Protection Act 2012");
  });

  it("generates Law & Ethics learning activity and prompts", () => {
    const book: Book = {
      id: "b3",
      title: "Legal System & Copyright",
      author: "Law Author",
      kind: "adesua",
      category: "Law & Ethics",
      level: "SHS",
      description: "Rights and IP law",
      lessons: [{ title: "Chapter 2: Intellectual Property & Act 690", body: "Legal text..." }],
      status: "published",
      access: "free",
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
      versions: [],
    };
    const lesson: Lesson = { title: "Chapter 2: Intellectual Property & Act 690", body: "Legal text..." };

    const activity = getLearningActivityForLesson(book, lesson, "SHS");
    expect(activity.categoryKey).toBe("law_ethics");

    const prompts = getThinkDeeperPrompts(book, lesson, "SHS");
    expect(prompts[0].question).toContain("Copyright Act 690");
  });

  it("parses chapter headings cleanly without stealing leading letters from words starting with Roman numeral characters", () => {
    const rawContent = `Chapter 1: Introduction to ICT
Content for chapter 1 introduction to ICT...

Chapter Introduction to Information Technology
Content for chapter introduction...

Chapter XXI: Advanced Network Architecture
Content for chapter 21 advanced network architecture...

Chapter Digital Media Systems
Content for digital media...`;

    const lessons = splitIntoLessons(rawContent, "Fallback");
    expect(lessons.length).toBe(4);
    expect(lessons[0].title).toBe("Chapter 1: Introduction to ICT");
    expect(lessons[1].title).toBe("Chapter: Introduction to Information Technology");
    expect(lessons[2].title).toBe("Chapter XXI: Advanced Network Architecture");
    expect(lessons[3].title).toBe("Chapter: Digital Media Systems");
  });
});
