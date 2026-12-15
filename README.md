# PayMatch

Payout reconciliation for SMEs. Matches bank statements against payout files (and an optional ledger report) by UTR, amount and date, and flags payouts that need action along with the money at risk.

## Files

- `index.html`: the complete app in one file. Open it in a browser. It loads SheetJS, PDF.js and jsPDF from cdnjs.
- `shell.html`, `ui.js`, `ev.js`: source parts of the interface, kept for editing. `index.html` is built from these.

## Privacy

Files are read in the browser tab. Nothing is uploaded or stored.

## Supported inputs

- Payout file: CSV or Excel (.xlsx).
- Bank statement: text-based PDF, Excel or CSV. Scanned PDFs are not supported.
- Ledger report (optional): CSV or Excel.
