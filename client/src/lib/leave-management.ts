import type { LeaveApplication } from "@/data/dashboard";

export type LeaveStatusFilter = LeaveApplication["status"] | "All";

export function filterLeaveApplications(
  applications: LeaveApplication[],
  statusById: Record<string, LeaveApplication["status"]>,
  query: string,
  status: LeaveStatusFilter,
  leaveType: string,
) {
  const normalizedQuery = query.trim().toLowerCase();

  return applications.filter((application) => {
    const currentStatus = statusById[application.id] ?? application.status;
    const matchesQuery = !normalizedQuery || [application.name, application.employeeId, application.leaveType, application.schedule]
      .some((value) => value.toLowerCase().includes(normalizedQuery));
    const matchesStatus = status === "All" || currentStatus === status;
    const matchesLeaveType = leaveType === "All" || application.leaveType === leaveType;
    return matchesQuery && matchesStatus && matchesLeaveType;
  });
}

export function summarizeLeaveApplications(
  applications: LeaveApplication[],
  statusById: Record<string, LeaveApplication["status"]>,
) {
  const statuses = applications.map((application) => statusById[application.id] ?? application.status);
  return {
    pending: statuses.filter((status) => status === "Pending").length,
    approved: statuses.filter((status) => status === "Approved").length,
    rejected: statuses.filter((status) => status === "Rejected").length,
    balanceTotal: applications.reduce((sum, application) => sum + application.remaining, 0),
  };
}
