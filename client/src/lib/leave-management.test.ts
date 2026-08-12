import { leaveApplications } from "@/data/dashboard";
import { filterLeaveApplications, summarizeLeaveApplications } from "@/lib/leave-management";
import { describe, expect, it } from "vitest";

describe("leave management helpers", () => {
  it("filters live request statuses while preserving leave-type search", () => {
    const statuses = { "LV-023": "Approved" as const, "LV-021": "Pending" as const, "LV-019": "Approved" as const, "LV-017": "Rejected" as const };
    const rows = filterLeaveApplications(leaveApplications, statuses, "sofia", "Approved", "Annual leave");

    expect(rows).toHaveLength(1);
    expect(rows[0]?.id).toBe("LV-023");
  });

  it("summarizes mutable approval status without mutating source data", () => {
    const summary = summarizeLeaveApplications(leaveApplications, { "LV-023": "Approved", "LV-021": "Rejected" });

    expect(summary).toMatchObject({ pending: 0, approved: 2, rejected: 2, balanceTotal: 39 });
    expect(leaveApplications.find((item) => item.id === "LV-023")?.status).toBe("Pending");
  });
});
