import type { Metadata } from "next";
import { TransactionExplorer } from "@/components/transaction-explorer";
import { StatementProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "Transactions — Crebit",
  description: "Search, filter, and edit transactions in your imported statement.",
};

export default function TransactionsPage() {
  return (
    <StatementProvider>
      <TransactionExplorer />
    </StatementProvider>
  );
}
