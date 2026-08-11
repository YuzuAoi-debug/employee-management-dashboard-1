/**
 * Civic Ledger visual reminder: backend seams stay boring and explicit so
 * FastAPI or Flask can replace the local fixtures without UI rewrites.
 */

import { employees, type Employee } from "@/data/dashboard";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL as string | undefined;

export async function fetchEmployees(): Promise<Employee[]> {
  if (!API_BASE_URL) return employees;

  const response = await fetch(`${API_BASE_URL}/employees`, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Employee request failed with status ${response.status}`);
  }

  return response.json() as Promise<Employee[]>;
}
