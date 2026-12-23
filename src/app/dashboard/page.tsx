import type { Metadata } from "next";
import { StatementProvider } from "@/lib/store";
import { DashboardView } from "@/components/dashboard/dashboard-view";

export const metadata: Metadata = {
  title: "Dashboard — Crebit",
  description:
    "View your financial overview, income vs expenditure, spending breakdown, cash flow trends, and recent transactions.",
};

export default function DashboardPage() {
  return (
    <StatementProvider>
      <DashboardView />
    </StatementProvider>
  );
}
