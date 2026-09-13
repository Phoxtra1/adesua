import { describe, it, expect, vi, beforeEach } from "vitest";
import { isEvicted, deviceSessionId } from "../lib/sessionGuard";
import { parseContentIntoChunks, cleanTextForSpeech } from "../lib/dipaVoiceEngine";
import { appwrite } from "../lib/appwrite";

vi.mock("../lib/appwrite", () => ({
  appwrite: {
    listDocuments: vi.fn(),
    createDocument: vi.fn(),
    updateDocument: vi.fn(),
    client: {
      subscribe: vi.fn(() => () => {}),
    },
    databaseId: "test_db",
  },
  Query: {
    equal: (key: string, val: string) => `equal(${key}, ${val})`,
  },
}));

describe("Session Guard & Eviction Engine", () => {
  const userId = "user_123";
  const claim = { ok: true, at: 1000000, sessionId: "session_A" };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns false if claim is not ok", async () => {
    const res = await isEvicted(userId, { ok: false, at: 1000000, sessionId: "session_A" });
    expect(res).toBe(false);
  });

  it("returns false if session_id matches current claim", async () => {
    vi.mocked(appwrite.listDocuments).mockResolvedValueOnce({
      documents: [{ session_id: "session_A", last_seen: new Date(1000500).toISOString() }],
    } as any);

    const res = await isEvicted(userId, claim);
    expect(res).toBe(false);
  });

  it("returns true when another session claims ownership immediately (even within 2 seconds)", async () => {
    vi.mocked(appwrite.listDocuments).mockResolvedValueOnce({
      documents: [{ session_id: "session_B", last_seen: new Date(1000500).toISOString() }],
    } as any);

    const res = await isEvicted(userId, claim);
    expect(res).toBe(true);
  });

  it("generates a persistent device session ID", () => {
    const id1 = deviceSessionId();
    const id2 = deviceSessionId();
    expect(id1).toBeTruthy();
    expect(id1).toBe(id2);
  });
});

describe("Dipa Voice Lesson Processing", () => {
  it("cleans markdown and formatting symbols from text for speech synthesis", () => {
    const raw = "# Lesson 1: **Governance**\n- Learn `code` and [links](http://example.com)";
    const cleaned = cleanTextForSpeech(raw);
    expect(cleaned).not.toContain("#");
    expect(cleaned).not.toContain("**");
    expect(cleaned).not.toContain("`");
    expect(cleaned).toContain("Lesson 1: Governance");
  });

  it("parses multi-sentence lesson content into sequential speech chunks", () => {
    const text = "Welcome to Adesua. This is line 2 of the lesson. All students must participate.";
    const chunks = parseContentIntoChunks(text, "educational");
    expect(chunks.length).toBeGreaterThanOrEqual(2);
    expect(chunks[0].text).toContain("Welcome to Adesua");
  });
});
