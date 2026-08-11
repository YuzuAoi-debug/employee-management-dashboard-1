import { describe, expect, it } from "vitest";
import { toClientEmployee } from "./employeeStatus";

describe("Employee Status Management serializers", () => {
  it("maps internal status, work mode, and masked profile data to the established directory contract", () => {
    const employee = toClientEmployee({
      id: 1, employeeCode: "EMP-TEST", name: "Ada Lovelace", initials: "AL", role: "Analyst", department: "People", location: "London", status: "active", joinedAt: new Date("2026-06-18T00:00:00Z"), workEmail: "ada@northstar.co", personalEmail: "ada@gmail.com", phone: "+44 1", homeAddress: "1 Example Street", payGrade: "P4 · IC", employmentType: "full_time", taxpayerIdMasked: "•••• 1234", emergencyContactName: "Grace", emergencyContactRelationship: "Friend", emergencyContactPhone: "+44 2", costCenter: "PPL-01", probationEnd: "Completed", lastReview: "Jun 18, 2026", manager: "Maya Chen", workMode: "hybrid", createdAt: new Date(), updatedAt: new Date(),
    }, []);

    expect(employee).toMatchObject({ id: "EMP-TEST", status: "Active", workMode: "Hybrid", taxpayerIdMasked: "•••• 1234", employmentType: "Full-time" });
    expect(employee.auditTrail).toEqual([]);
  });
});
