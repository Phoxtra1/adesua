import { describe, it, expect, beforeEach } from "vitest";
import { useApp } from "@/lib/store";
import type { Institution } from "@/lib/types";

describe("Institution Catalog & Persistence", () => {
  beforeEach(() => {
    localStorage.clear();
    useApp.setState({ institutions: [] });
  });

  it("saves a new institution and updates existing entry without creating duplicates", async () => {
    const inst1: Institution = {
      id: "inst-test-01",
      name: "Accra Technical University",
      location: "Accra, Ghana",
      category: "Technical University",
      fees: "GHS 4,000 / Year",
      website: "https://atu.edu.gh",
      cover: "https://images.unsplash.com/photo-1541829070764",
      description: "Premier technical university in Accra",
      programs: "Engineering, Computer Science",
      requirements: "WASSCE credits",
      published: true,
      createdAt: new Date().toISOString(),
    };

    // Save institution
    await useApp.getState().saveInstitution(inst1);
    expect(useApp.getState().institutions).toHaveLength(1);
    expect(useApp.getState().institutions[0].name).toBe("Accra Technical University");
    expect(useApp.getState().institutions[0].cover).toBe("https://images.unsplash.com/photo-1541829070764");

    // Edit and save same institution with modified cover image & description
    const updatedInst: Institution = {
      ...inst1,
      cover: "https://images.unsplash.com/photo-new-cover",
      description: "Updated description for Accra Technical University",
    };

    await useApp.getState().saveInstitution(updatedInst);

    // Verify it updated the existing entry in-place instead of creating a duplicate
    const currentList = useApp.getState().institutions;
    expect(currentList).toHaveLength(1);
    expect(currentList[0].id).toBe("inst-test-01");
    expect(currentList[0].cover).toBe("https://images.unsplash.com/photo-new-cover");
    expect(currentList[0].description).toBe("Updated description for Accra Technical University");
  });
});
