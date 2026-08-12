/**
 * Civic Ledger visual reminder: this page is the shared Employee Ops shell.
 * URL-backed sections keep the workbook's modules navigable without forking
 * navigation, typography, or responsive behavior across pages.
 */

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { UNAUTHED_ERR_MSG } from "@shared/const";
import { EmployeeDrawer } from "@/components/EmployeeDrawer";
import { EmployeeFormDialog, type EmployeeDraft } from "@/components/EmployeeFormDialog";
import type { PromotionDraft, TransferDraft } from "@/components/EmployeeWorkflowDialog";
import { Sidebar } from "@/components/Sidebar";
import { TopNav } from "@/components/TopNav";
import { employees as mockEmployees, type Employee, type RequestStatus, type WorkflowRequest } from "@/data/dashboard";
import { fetchEmployees } from "@/lib/api-client";
import { getSectionFromPath, goToSection, type SectionLabel } from "@/lib/routes";
import { trpc } from "@/lib/trpc";
import { startLogin } from "@/const";
import { AttendanceManagement } from "@/pages/AttendanceManagement";
import { DashboardOverview } from "@/pages/DashboardOverview";
import { EmployeeDirectory } from "@/pages/EmployeeDirectory";
import { PayrollManagement } from "@/pages/PayrollManagement";
import { SectionWorkspace } from "@/pages/SectionWorkspace";

export default function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionLabel>(() => getSectionFromPath(window.location.pathname));
  const [search, setSearch] = useState("");
  const [directorySearch, setDirectorySearch] = useState("");
  const [employees, setEmployees] = useState<Employee[]>(mockEmployees);
  const [statusEmployees, setStatusEmployees] = useState<Employee[]>([]);
  const [statusWorkflowRequests, setStatusWorkflowRequests] = useState<WorkflowRequest[]>([]);
  const [decidingRequestIds, setDecidingRequestIds] = useState<string[]>([]);
  const decidingRequestIdsRef = useRef(new Set<string>());
  const [employeeStatusActionError, setEmployeeStatusActionError] = useState<string>();
  const [isEmployeesLoading, setIsEmployeesLoading] = useState(true);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [overviewFormOpen, setOverviewFormOpen] = useState(false);
  const [formEmployee, setFormEmployee] = useState<Employee | null>(null);
  const employeeStatusEnabled = activeSection === "Employee Status Management";
  const employeeStatusUtils = trpc.useUtils();
  const retryEmployeeStatusQuery = (failureCount: number, error: unknown) => (error as { message?: string } | null)?.message !== UNAUTHED_ERR_MSG && failureCount < 2;
  const employeeStatusQuery = trpc.employeeStatus.listEmployees.useQuery(undefined, { enabled: employeeStatusEnabled, retry: retryEmployeeStatusQuery });
  const workflowRequestQuery = trpc.employeeStatus.listRequests.useQuery(undefined, { enabled: employeeStatusEnabled, retry: retryEmployeeStatusQuery });
  const createEmployeeMutation = trpc.employeeStatus.createEmployee.useMutation();
  const updateEmployeeMutation = trpc.employeeStatus.updateEmployee.useMutation();
  const createWorkflowMutation = trpc.employeeStatus.createRequest.useMutation();
  const decideWorkflowMutation = trpc.employeeStatus.decideRequest.useMutation();
  const employeeStatusQueryError = employeeStatusQuery.error ?? workflowRequestQuery.error;
  const requiresEmployeeStatusSignIn = (employeeStatusQueryError as { message?: string } | null)?.message === UNAUTHED_ERR_MSG;

  useEffect(() => {
    const syncRoute = () => setActiveSection(getSectionFromPath(window.location.pathname));
    window.addEventListener("popstate", syncRoute);
    return () => window.removeEventListener("popstate", syncRoute);
  }, []);

  useEffect(() => {
    let isCancelled = false;
    setIsEmployeesLoading(true);
    fetchEmployees()
      .then((nextEmployees) => { if (!isCancelled) setEmployees(nextEmployees); })
      .catch(() => toast.error("Employee API unavailable — showing local workspace data."))
      .finally(() => { if (!isCancelled) setIsEmployeesLoading(false); });
    return () => { isCancelled = true; };
  }, []);

  useEffect(() => {
    if (employeeStatusQuery.data) setStatusEmployees(employeeStatusQuery.data as Employee[]);
  }, [employeeStatusQuery.data]);

  useEffect(() => {
    if (workflowRequestQuery.data) setStatusWorkflowRequests(workflowRequestQuery.data as WorkflowRequest[]);
  }, [workflowRequestQuery.data]);

  useEffect(() => {
    if (employeeStatusEnabled && employeeStatusQuery.isError && !requiresEmployeeStatusSignIn) toast.error("Employee Status Management database is unavailable.");
  }, [employeeStatusEnabled, employeeStatusQuery.isError, requiresEmployeeStatusSignIn]);

  const refreshEmployeeStatus = () => {
    void employeeStatusUtils.employeeStatus.listEmployees.invalidate();
    void employeeStatusUtils.employeeStatus.listRequests.invalidate();
  };

  const handleNavigation = (section: string) => {
    if (section in { Dashboard: true, "Employee Status Management": true, "Attendance Log/Management": true, "Payroll Management": true, "Expenses / Claims": true, "Employee Performance": true, "Recruitment Module": true, Messages: true, Settings: true }) goToSection(section as SectionLabel);
    setSidebarOpen(false);
  };

  const handleSaveEmployee = (draft: EmployeeDraft, existing: Employee | null) => {
    if (employeeStatusEnabled) {
      const onSuccess = (employee: Employee) => {
        setStatusEmployees((current) => existing ? current.map((item) => item.id === employee.id ? employee : item) : [employee, ...current]);
        setEmployeeStatusActionError(undefined);
        if (selectedEmployee?.id === employee.id) setSelectedEmployee(employee);
        refreshEmployeeStatus();
        toast.success(existing ? "Employee profile saved." : "Employee profile created.");
      };
      const onError = () => {
        setEmployeeStatusActionError("The employee profile could not be saved. Confirm the required fields and try again.");
        toast.error("Employee profile could not be saved.");
      };
      if (existing) updateEmployeeMutation.mutate({ employeeId: existing.id, draft }, { onSuccess: (employee) => onSuccess(employee as Employee), onError });
      else createEmployeeMutation.mutate(draft, { onSuccess: (employee) => onSuccess(employee as Employee), onError });
      return;
    }

    if (existing) {
      setEmployees((current) => current.map((employee) => employee.id === existing.id ? { ...employee, ...draft } : employee));
      return;
    }
    const initials = draft.name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
    const nextEmployee: Employee = { ...draft, initials: initials || "EO", id: `EMP-${1080 + employees.length}`, joined: "Jun 18, 2026", email: `${draft.name.toLowerCase().replace(/\s+/g, ".")}@northstar.co`, employmentType: "Full-time", emergencyContactName: "Not provided", emergencyContactRelationship: "Not provided", emergencyContactPhone: "Not provided", costCenter: "TBC", probationEnd: "Pending", lastReview: "Not yet reviewed", manager: "Maya Chen", workMode: "Hybrid" };
    setEmployees((current) => [nextEmployee, ...current]);
  };

  const handleTransferEmployee = (draft: TransferDraft) => {
    createWorkflowMutation.mutate({ type: "transfer", ...draft }, {
      onSuccess: ({ request, employee }) => {
        setStatusWorkflowRequests((current) => [request as WorkflowRequest, ...current]);
        setStatusEmployees((current) => current.map((item) => item.id === employee.id ? employee as Employee : item));
        setEmployeeStatusActionError(undefined);
        if (selectedEmployee?.id === employee.id) setSelectedEmployee(employee as Employee);
        refreshEmployeeStatus();
        toast.success("Transfer request submitted for approval.");
      },
      onError: () => {
        setEmployeeStatusActionError("The transfer request could not be submitted. Review the required details and try again.");
        toast.error("Transfer request could not be submitted.");
      },
    });
  };

  const handlePromoteEmployee = (draft: PromotionDraft) => {
    createWorkflowMutation.mutate({ type: "promotion", ...draft }, {
      onSuccess: ({ request, employee }) => {
        setStatusWorkflowRequests((current) => [request as WorkflowRequest, ...current]);
        setStatusEmployees((current) => current.map((item) => item.id === employee.id ? employee as Employee : item));
        setEmployeeStatusActionError(undefined);
        if (selectedEmployee?.id === employee.id) setSelectedEmployee(employee as Employee);
        refreshEmployeeStatus();
        toast.success("Promotion request submitted for approval.");
      },
      onError: () => {
        setEmployeeStatusActionError("The promotion request could not be submitted. Review the required details and try again.");
        toast.error("Promotion request could not be submitted.");
      },
    });
  };

  const handleUpdateWorkflowStatus = (requestId: string, status: RequestStatus) => {
    if (status === "Pending") return;
    const request = statusWorkflowRequests.find((item) => item.id === requestId);
    if (!request || request.status !== "Pending" || decidingRequestIdsRef.current.has(requestId)) return;
    decidingRequestIdsRef.current.add(requestId);
    setDecidingRequestIds((current) => [...current, requestId]);
    decideWorkflowMutation.mutate({ requestId, status }, {
      onSuccess: ({ request, employee }) => {
        setStatusWorkflowRequests((current) => current.map((item) => item.id === request.id ? request as WorkflowRequest : item));
        setStatusEmployees((current) => current.map((item) => item.id === employee.id ? employee as Employee : item));
        setEmployeeStatusActionError(undefined);
        if (selectedEmployee?.id === employee.id) setSelectedEmployee(employee as Employee);
        refreshEmployeeStatus();
        toast.success(status === "Approved" ? "Request approved" : "Request rejected", { description: `${request.employeeName}'s ${request.type} request is now ${status.toLowerCase()}.` });
      },
      onError: () => {
        setEmployeeStatusActionError("The workflow decision could not be saved. Refresh the register and try again.");
        toast.error("Workflow decision could not be saved.");
      },
      onSettled: () => {
        decidingRequestIdsRef.current.delete(requestId);
        setDecidingRequestIds((current) => current.filter((item) => item !== requestId));
      },
    });
  };

  const handleNotify = () => toast("3 updates need your attention", { description: "Leave requests, onboarding, and a policy review are waiting." });
  const employeeStatusError = employeeStatusQueryError
    ? requiresEmployeeStatusSignIn
      ? "This workspace stores protected employee records. Sign in to view and manage the register."
      : "We could not load the persisted employee register. Refresh the page and try again."
    : employeeStatusActionError;

  return (
    <div className="min-h-screen bg-fog text-ink">
      <div className="flex min-h-screen">
        <Sidebar activeSection={activeSection} open={sidebarOpen} onClose={() => setSidebarOpen(false)} onNavigate={handleNavigation} />
        <div className="min-w-0 flex-1">
          <TopNav activeSection={activeSection} onMenuClick={() => setSidebarOpen(true)} search={search} onSearchChange={setSearch} onNotify={handleNotify} />
          <main className="px-5 py-7 lg:px-8 lg:py-9">
            {activeSection === "Dashboard" && <DashboardOverview employees={employees} isEmployeesLoading={isEmployeesLoading} directorySearch={directorySearch} onDirectorySearchChange={setDirectorySearch} onNavigate={handleNavigation} onCreateEmployee={() => { setFormEmployee(null); setOverviewFormOpen(true); }} onOpenProfile={setSelectedEmployee} />}
            {activeSection === "Employee Status Management" && <div className="mx-auto max-w-[1500px]"><EmployeeDirectory employees={statusEmployees} isLoading={employeeStatusQuery.isLoading} errorMessage={employeeStatusError} requiresSignIn={requiresEmployeeStatusSignIn} onSignIn={startLogin} searchQuery={directorySearch} onSearchChange={setDirectorySearch} onOpenProfile={setSelectedEmployee} onSaveEmployee={handleSaveEmployee} onTransferEmployee={handleTransferEmployee} onPromoteEmployee={handlePromoteEmployee} workflowRequests={statusWorkflowRequests} decidingRequestIds={decidingRequestIds} onUpdateWorkflowStatus={handleUpdateWorkflowStatus} /></div>}
            {activeSection === "Attendance Log/Management" && <div className="mx-auto max-w-[1500px]"><AttendanceManagement /></div>}
            {activeSection === "Payroll Management" && <div className="mx-auto max-w-[1500px]"><PayrollManagement /></div>}
            {activeSection !== "Dashboard" && activeSection !== "Employee Status Management" && activeSection !== "Attendance Log/Management" && activeSection !== "Payroll Management" && <div className="mx-auto max-w-[1500px]"><SectionWorkspace section={activeSection} /></div>}
          </main>
        </div>
      </div>
      <EmployeeDrawer employee={selectedEmployee} onClose={() => setSelectedEmployee(null)} onEdit={(employee) => { setFormEmployee(employee); setSelectedEmployee(null); setOverviewFormOpen(true); }} />
      <EmployeeFormDialog open={overviewFormOpen} employee={formEmployee} onClose={() => setOverviewFormOpen(false)} onSave={(draft) => { handleSaveEmployee(draft, formEmployee); setOverviewFormOpen(false); setFormEmployee(null); }} />
    </div>
  );
}
