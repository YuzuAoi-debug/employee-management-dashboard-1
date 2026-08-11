/**
 * Civic Ledger visual reminder: this page is the shared Employee Ops shell.
 * URL-backed sections keep the workbook's modules navigable without forking
 * navigation, typography, or responsive behavior across pages.
 */

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { EmployeeDrawer } from "@/components/EmployeeDrawer";
import { EmployeeFormDialog, type EmployeeDraft } from "@/components/EmployeeFormDialog";
import type { PromotionDraft, TransferDraft } from "@/components/EmployeeWorkflowDialog";
import { Sidebar } from "@/components/Sidebar";
import { TopNav } from "@/components/TopNav";
import { employees as mockEmployees, type Employee } from "@/data/dashboard";
import { fetchEmployees } from "@/lib/api-client";
import { getSectionFromPath, goToSection, type SectionLabel } from "@/lib/routes";
import { AttendanceManagement } from "@/pages/AttendanceManagement";
import { DashboardOverview } from "@/pages/DashboardOverview";
import { EmployeeDirectory } from "@/pages/EmployeeDirectory";
import { SectionWorkspace } from "@/pages/SectionWorkspace";

export default function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionLabel>(() => getSectionFromPath(window.location.pathname));
  const [search, setSearch] = useState("");
  const [directorySearch, setDirectorySearch] = useState("");
  const [employees, setEmployees] = useState<Employee[]>(mockEmployees);
  const [isEmployeesLoading, setIsEmployeesLoading] = useState(true);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [overviewFormOpen, setOverviewFormOpen] = useState(false);
  const [formEmployee, setFormEmployee] = useState<Employee | null>(null);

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

  const handleNavigation = (section: string) => {
    if (section in { Dashboard: true, "Employee Status Management": true, "Attendance Log/Management": true, "Payroll Management": true, "Expenses / Claims": true, "Employee Performance": true, "Recruitment Module": true, Messages: true, Settings: true }) goToSection(section as SectionLabel);
    setSidebarOpen(false);
  };

  const handleSaveEmployee = (draft: EmployeeDraft, existing: Employee | null) => {
    if (existing) {
      setEmployees((current) => current.map((employee) => employee.id === existing.id ? { ...employee, ...draft } : employee));
      return;
    }
    const initials = draft.name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
    const nextEmployee: Employee = { ...draft, initials: initials || "EO", id: `EMP-${1080 + employees.length}`, joined: "Jun 18, 2026", email: `${draft.name.toLowerCase().replace(/\s+/g, ".")}@northstar.co`, employmentType: "Full-time", emergencyContactName: "Not provided", emergencyContactRelationship: "Not provided", emergencyContactPhone: "Not provided", costCenter: "TBC", probationEnd: "Pending", lastReview: "Not yet reviewed", manager: "Maya Chen", workMode: "Hybrid" };
    setEmployees((current) => [nextEmployee, ...current]);
  };

  const handleTransferEmployee = (draft: TransferDraft) => {
    setEmployees((current) => current.map((employee) => employee.id === draft.employeeId ? { ...employee, department: draft.department, location: draft.location, workMode: draft.workMode } : employee));
  };

  const handlePromoteEmployee = (draft: PromotionDraft) => {
    setEmployees((current) => current.map((employee) => employee.id === draft.employeeId ? { ...employee, role: draft.role, payGrade: draft.payGrade, lastReview: draft.effectiveDate } : employee));
  };

  const handleNotify = () => toast("3 updates need your attention", { description: "Leave requests, onboarding, and a policy review are waiting." });

  return <div className="min-h-screen bg-fog text-ink"><div className="flex min-h-screen"><Sidebar activeSection={activeSection} open={sidebarOpen} onClose={() => setSidebarOpen(false)} onNavigate={handleNavigation} /><div className="min-w-0 flex-1"><TopNav activeSection={activeSection} onMenuClick={() => setSidebarOpen(true)} search={search} onSearchChange={setSearch} onNotify={handleNotify} /><main className="px-5 py-7 lg:px-8 lg:py-9">{activeSection === "Dashboard" && <DashboardOverview employees={employees} isEmployeesLoading={isEmployeesLoading} directorySearch={directorySearch} onDirectorySearchChange={setDirectorySearch} onNavigate={handleNavigation} onCreateEmployee={() => { setFormEmployee(null); setOverviewFormOpen(true); }} onOpenProfile={setSelectedEmployee} />}{activeSection === "Employee Status Management" && <div className="mx-auto max-w-[1500px]"><EmployeeDirectory employees={employees} isLoading={isEmployeesLoading} searchQuery={directorySearch} onSearchChange={setDirectorySearch} onOpenProfile={setSelectedEmployee} onSaveEmployee={handleSaveEmployee} onTransferEmployee={handleTransferEmployee} onPromoteEmployee={handlePromoteEmployee} /></div>}{activeSection === "Attendance Log/Management" && <div className="mx-auto max-w-[1500px]"><AttendanceManagement /></div>}{activeSection !== "Dashboard" && activeSection !== "Employee Status Management" && activeSection !== "Attendance Log/Management" && <div className="mx-auto max-w-[1500px]"><SectionWorkspace section={activeSection} /></div>}</main></div></div><EmployeeDrawer employee={selectedEmployee} onClose={() => setSelectedEmployee(null)} onEdit={(employee) => { setFormEmployee(employee); setSelectedEmployee(null); setOverviewFormOpen(true); }} /><EmployeeFormDialog open={overviewFormOpen} employee={formEmployee} onClose={() => setOverviewFormOpen(false)} onSave={(draft) => { handleSaveEmployee(draft, formEmployee); setOverviewFormOpen(false); setFormEmployee(null); toast.success(formEmployee ? "Employee record updated." : "Employee record created."); }} /></div>;
}
