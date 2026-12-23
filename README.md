# Crebit

**Your money, made clear.**

Crebit analyzes bank statements in your browser. Import a PDF, Excel workbook, or CSV to review income, expenditure, net cash flow, and spending categories. Use the transaction explorer to search, filter, and edit imported rows. Filter the dashboard by date and download the matching transactions as CSV or a financial summary as PDF.

## Run locally

Use Node.js 22 or later and npm.

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and choose **Analyze statement**. You can also open the dashboard directly at `/dashboard`.

## Statements and reports

- Supported imports include text-based PDF, Excel (.xlsx and .xls), and CSV.
- Crebit uses NGN when currency is unspecified, supports manual currency correction, and rejects detected currency conflicts. It performs no currency conversion.
- CSV exports contain the filtered transaction rows. PDF exports contain the overview, spending breakdown, and grouped cash flow for the selected period.

See [Importing statements and downloading reports](docs/reports.md) for file formats, filtering, and import limitations.

## Privacy

Crebit has no account, database, telemetry, or statement upload endpoint. The browser parses the selected file, calculates the dashboard, and generates downloads locally. Normalized statement data and currency preferences are saved to browser local storage when available. The dashboard's clear control removes the saved data. Downloaded files remain wherever your browser saved them.

## Development checks

```sh
npm test
npm run lint
npm run build
```

The Next.js routes live in `src/app`, the landing page and dashboard components in `src/components`, and parsing, calculations, browser storage, and exports in `src/lib`.
