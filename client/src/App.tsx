/**
 * Civic Ledger visual reminder: App is the stable shell entry point. Keep page
 * routes replaceable so the workbook's future modules can grow without rewrites.
 */

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import ErrorBoundary from "./components/ErrorBoundary";
import { DensityProvider } from "./contexts/DensityContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import Dashboard from "./pages/Dashboard";

export default function App() {
  return <ErrorBoundary><ThemeProvider defaultTheme="light"><DensityProvider><TooltipProvider><Toaster position="bottom-right" /><Dashboard /></TooltipProvider></DensityProvider></ThemeProvider></ErrorBoundary>;
}
