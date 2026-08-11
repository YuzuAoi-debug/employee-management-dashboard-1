/**
 * Civic Ledger visual reminder: route names are operational labels, not
 * abstract product jargon. Keep URL paths short while preserving the workbook
 * language in the visible tab labels.
 */

export const sectionPaths = {
  Dashboard: "/",
  "Employee Status Management": "/employees",
  "Attendance Log/Management": "/attendance",
  "Payroll Management": "/payroll",
  "Expenses / Claims": "/claims",
  "Employee Performance": "/performance",
  "Recruitment Module": "/recruitment",
  Messages: "/messages",
  Settings: "/settings",
} as const;

export type SectionLabel = keyof typeof sectionPaths;

export function getSectionFromPath(pathname: string): SectionLabel {
  const match = (Object.entries(sectionPaths) as Array<[SectionLabel, string]>).find(([, path]) => path === pathname);
  return match?.[0] ?? "Dashboard";
}

export function goToSection(section: SectionLabel) {
  const nextPath = sectionPaths[section];
  if (window.location.pathname !== nextPath) {
    window.history.pushState({}, "", nextPath);
  }
  window.dispatchEvent(new PopStateEvent("popstate"));
}
