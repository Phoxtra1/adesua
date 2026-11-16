import { describe, expect, it } from "vitest";
import { isAccountApproved } from "@/lib/accountApproval";

describe("account approval access policy", () => {
  it("grants learner access only after explicit approval", () => {
    expect(isAccountApproved("approved")).toBe(true);
    for (const status of ["pending", "info_requested", "rejected", "suspended", undefined, null]) {
      expect(isAccountApproved(status)).toBe(false);
    }
  });
});
