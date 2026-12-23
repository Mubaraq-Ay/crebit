# Importing statements and downloading reports

1. Open the dashboard and import a statement. Use a text-based PDF or a workbook whose first worksheet contains the transaction table. Crebit also accepts CSV files.
2. Check the detected currency, transaction count, and any skipped-row message against the original statement. Use the currency selector to correct the label when needed. A currency correction leaves the amounts as entered.
3. Choose the period to report. The 7-, 30-, and 90-day presets count back from the latest transaction date. Custom dates include both endpoints.
4. Select **Download CSV** or **Download PDF**. Both downloads use the current date filter, currency selection, and transaction edits. The controls are available when the period contains transactions.

Use **Transactions** to search descriptions and categories, filter by type, category, and date, or edit a row. Edits appear on the dashboard and in subsequent downloads. The explorer and dashboard each have their own filters, and downloads use the dashboard's date filter.

Dashboard insights use the selected dates, currency, and cash-flow grouping. They show spending concentration, the highest spending period when at least two periods contain spending, and how often spending exceeded income among periods with recorded cash activity. Internal transfers and inactive periods are excluded from these insights.

## CSV

The CSV contains every normalized transaction in the selected period, including rows beyond the dashboard's recent-transactions list. Its columns are date, description, category, type, amount, and currency. Amounts are non-negative, with direction in the type column. Dates use YYYY-MM-DD. The file uses UTF-8 and quotes text fields. Text that could be interpreted as a spreadsheet formula is prefixed with an apostrophe.

## PDF

The PDF contains the transaction date span, currency, financial overview, spending by category, and period-by-period cash-flow totals. It uses the dashboard's active daily, weekly, or monthly grouping and adds pages when needed. Monetary values use currency codes. The built-in PDF font supports Western European text, and unsupported characters in category names appear as question marks. Use the CSV for full Unicode transaction text.

Dashboard and PDF monetary totals exclude transactions identified as internal transfers by their category or description. Transaction counts and CSV downloads still include those rows. Cash-flow charts and the PDF show zero values for inactive periods between the first and last transaction in the selected range.

## Data retention

Import processing and export generation run in the browser. Crebit attempts to save normalized transactions, the statement filename, and your currency preference to this browser's local storage. Use the dashboard's clear control to remove that saved data. Downloaded reports are separate files in your browser's download location. Delete them there when you no longer need them.

If saving fails, Crebit shows a warning and keeps the current statement open for analysis and export. Reloading may restore an older saved version or an empty dashboard. If clearing fails, the statement stays open and you can retry.

## Import limits

- PDF extraction expects selectable text and recognizable transaction rows. Scanned PDFs require another export format.
- Excel import reads the first worksheet. A table needs a recognized date column and an amount column or debit and credit columns.
- Crebit defaults to NGN when it finds no currency and rejects statements when it detects a currency conflict. Use separate statements for separate currencies.
- Imports stored before currency validation need to be re-imported before reporting. Re-importing replaces the saved copy, including local edits.
