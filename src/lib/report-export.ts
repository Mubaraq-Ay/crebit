import type {
  CashFlowBucket,
  CategoryBreakdownItem,
  CurrencyCode,
  FinancialOverview,
  TimeGrouping,
  Transaction,
} from "./types.ts";

function csvCell(value: string): string {
  // Treat statement-provided text as text in spreadsheet applications.
  const safeValue = /^(?:\s*[=+\-@＝＋－＠]|[\t\r\n])/.test(value)
    ? "'" + value
    : value;
  return '"' + safeValue.replaceAll('"', '""') + '"';
}

export function createTransactionsCsv(
  transactions: Transaction[],
  currency: CurrencyCode
): string {
  const rows = transactions.map(({ date, description, category, type, amount }) =>
    [date, csvCell(description), csvCell(category), type, amount.toFixed(2), csvCell(currency)].join(",")
  );
  return "\uFEFF" + ["Date,Description,Category,Type,Amount,Currency", ...rows].join("\r\n") + "\r\n";
}

interface FinancialReport {
  currency: CurrencyCode;
  period: string;
  overview: FinancialOverview;
  categories: CategoryBreakdownItem[];
  buckets: CashFlowBucket[];
  grouping: TimeGrouping;
}

export function createFinancialReportPdf(report: FinancialReport): string {
  const { currency, period, overview, categories, buckets, grouping } = report;
  const amount = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const money = (value: number) => currency + " " + amount.format(value);
  const lines = [
    "Transaction dates: " + period,
    "Currency: " + currency,
    "",
    "Financial overview",
    "Income and expenditure exclude internal transfers.",
    "Income: " + money(overview.totalIncome),
    "Expenditure: " + money(overview.totalExpenditure),
    "Net cash flow: " + money(overview.netCashFlow),
    "Transactions: " + overview.transactionCount,
    "",
    "Spending by category",
    ...categories.map(({ category, amount: value, percentage }) =>
      category + ": " + money(value) + " (" + percentage.toFixed(1) + "%)"
    ),
    ...(categories.length ? [] : ["No expenses in this period."]),
    "",
    "Cash flow (" + grouping + ")",
    ...buckets.map(({ key, income, expenditure, net }) =>
      key + " | In " + money(income) + " | Out " + money(expenditure) + " | Net " + money(net)
    ),
  ].flatMap(wrapPdfLine);

  // Keep all PDF syntax ASCII so offsets and stream lengths are byte-accurate.
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>",
  ];
  const pages: string[] = [];
  const linesPerPage = 45;
  for (let index = 0; index < lines.length; index += linesPerPage) {
    const pageNumber = pages.length + 1;
    const title = pdfText("Crebit Financial Report | Page " + pageNumber);
    const body = lines.slice(index, index + linesPerPage)
      .map((line) => "(" + pdfText(line) + ") Tj T*").join("\n");
    const stream = "BT /F1 16 Tf 48 790 Td (" + title +
      ") Tj ET\nBT /F1 10 Tf 15 TL 48 758 Td\n" + body + "\nET\n";
    const pageId = objects.length + 1;
    pages.push(pageId + " 0 R");
    objects.push(
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] " +
      "/Resources << /Font << /F1 3 0 R >> >> /Contents " + (pageId + 1) + " 0 R >>",
      "<< /Length " + stream.length + " >>\nstream\n" + stream + "endstream"
    );
  }
  objects[1] = "<< /Type /Pages /Kids [" + pages.join(" ") + "] /Count " + pages.length + " >>";

  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += (index + 1) + " 0 obj\n" + object + "\nendobj\n";
    return offset;
  });
  const xref = pdf.length;
  return pdf + "xref\n0 " + (objects.length + 1) + "\n0000000000 65535 f \n" +
    offsets.map((offset) => String(offset).padStart(10, "0") + " 00000 n \n").join("") +
    "trailer\n<< /Size " + (objects.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n";
}

function wrapPdfLine(line: string): string[] {
  const normalized = line.replace(/\s+/g, " ").trim();
  const lines: string[] = [];
  const width = 82;
  let remainder = normalized;
  while (remainder.length > width) {
    const breakAt = remainder.lastIndexOf(" ", width);
    const end = breakAt > 0 ? breakAt : width;
    lines.push(remainder.slice(0, end));
    remainder = remainder.slice(end).trimStart();
  }
  lines.push(remainder);
  return lines;
}

function pdfText(text: string): string {
  return text.normalize("NFC").replace(/[^ -~]|[\\()]/gu, (character) => {
    if (/[\\()]/.test(character)) return "\\" + character;
    const code = character.charCodeAt(0);
    if (code >= 160 && code <= 255) return "\\" + code.toString(8).padStart(3, "0");
    return "?";
  });
}

export function downloadReport(content: string, mime: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    // Allow the browser to consume the object URL before releasing it.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
