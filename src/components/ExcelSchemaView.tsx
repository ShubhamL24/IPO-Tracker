import { useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  HardDrive,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppTheme, BackupSnapshot, THEME_OPTIONS } from '../utils/backupStorage';

interface ExcelSchemaViewProps {
  theme: AppTheme;
  extraTemplateRows: number;
  onChangeExtraTemplateRows: (count: number) => void;
  onExportExcel: () => void;
  onImportExcel: (file: File) => void;
  onManualBackup: () => void;
  onRestoreSnapshot: (snapshot: BackupSnapshot) => void;
  onDownloadSnapshotExcel: (snapshot: BackupSnapshot) => void;
  onResetSample: () => void;
  onClearAll: () => void;
  snapshots: BackupSnapshot[];
  lastDailyBackupDate: string | null;
  ipoCount: number;
  recordCount: number;
  isExporting: boolean;
}

type SchemaSheetTab = 'ipo' | 'records';

const THEME_LABELS: Record<AppTheme, string> = Object.fromEntries(
  THEME_OPTIONS.map((opt) => [opt.id, opt.label])
) as Record<AppTheme, string>;

const IPO_DETAILS_SCHEMA = [
  { col: 'A', field: 'IPO Name', type: 'Text', purpose: 'Name of the IPO (unique master list)' },
  { col: 'B', field: 'Total Investment', type: 'Amount (₹)', purpose: 'Total amount invested' },
  { col: 'C', field: 'Lots Count', type: 'Number', purpose: 'Number of lots' },
  { col: 'D', field: 'Issue Price / Lot', type: 'Amount (₹)', purpose: 'IPO purchase price per lot' },
  { col: 'E', field: 'Allotment Date', type: 'Date', purpose: 'Allotment date (dd-mmm-yyyy)' },
  { col: 'F', field: 'Listing Date', type: 'Date', purpose: 'Listing date (dd-mmm-yyyy)' },
  { col: 'G', field: 'Notes', type: 'Long text', purpose: 'Any additional details' },
];

const INVESTOR_RECORDS_SCHEMA = [
  {
    col: 'A',
    field: 'Investor Type',
    type: 'Dropdown: Other / Me',
    detail: 'Defaults to Other; Excel Data Validation list ("Me,Other")',
  },
  {
    col: 'B',
    field: 'IPO Name',
    type: 'Dropdown',
    detail: "Linked dynamically via ='IPO Details'!$A$2:$A$200",
  },
  {
    col: 'C',
    field: 'Person',
    type: 'Text',
    detail: "Investor's name",
  },
  {
    col: 'D',
    field: 'POST Money',
    type: 'Dropdown: Pending / Done',
    detail: 'Defaults to Pending; Excel Data Validation list ("Pending,Done")',
  },
  {
    col: 'E',
    field: 'GET Money',
    type: 'Dropdown: Pending / Done',
    detail: 'Defaults to Pending; Excel Data Validation list ("Pending,Done")',
  },
  {
    col: 'F',
    field: 'IPO Status',
    type: 'Dropdown: Pending / Allotted / Rejected',
    detail: 'Defaults to Pending; Validation list ("Pending,Allotted,Rejected")',
  },
  {
    col: 'G',
    field: 'Sell Price / Lot',
    type: 'Amount (₹)',
    detail: 'Manual selling price per lot',
  },
  {
    col: 'H',
    field: 'Buy/Sell Diff / Lot',
    type: 'Formula',
    detail:
      '=IF(OR(B2="",F2="Pending"),"",IF(F2="Rejected",0,IF(ISNUMBER(G2),G2-INDEX(\'IPO Details\'!$D$2:$D$200,MATCH(B2,\'IPO Details\'!$A$2:$A$200,0)),"")))',
  },
  {
    col: 'I',
    field: 'Total Profit',
    type: 'Formula',
    detail:
      '=IF(OR(B2="",F2="Pending"),"",IF(F2="Rejected",0,IF(ISNUMBER(H2),H2*INDEX(\'IPO Details\'!$C$2:$C$200,MATCH(B2,\'IPO Details\'!$A$2:$A$200,0)),"")))',
  },
  {
    col: 'J',
    field: '50% Partnership',
    type: 'Formula',
    detail:
      '=IF(OR(B2="",F2="Pending"),"",IF(A2="Me","-",IF(F2="Rejected",0,IF(ISNUMBER(I2),I2*0.5,""))))',
  },
  {
    col: 'K',
    field: 'Return Total Amount',
    type: 'Formula',
    detail:
      '=IF(OR(B2="",F2="Pending"),"",IF(F2="Rejected",INDEX(\'IPO Details\'!$B$2:$B$200,MATCH(B2,\'IPO Details\'!$A$2:$A$200,0)),IF(ISNUMBER(I2),INDEX(\'IPO Details\'!$B$2:$B$200,MATCH(B2,\'IPO Details\'!$A$2:$A$200,0))+IF(A2="Other",J2,I2),"")))',
  },
  {
    col: 'L',
    field: 'Outstanding Balance',
    type: 'Formula',
    detail: '=IF(OR(B2="",F2="Pending",K2=""),"",IF(E2="Done",0,K2))',
  },
  {
    col: 'M',
    field: 'Notes',
    type: 'Long text',
    detail: 'Additional details',
  },
];

export function ExcelSchemaView({
  theme,
  extraTemplateRows,
  onChangeExtraTemplateRows,
  onExportExcel,
  onImportExcel,
  onManualBackup,
  onRestoreSnapshot,
  onDownloadSnapshotExcel,
  onResetSample,
  onClearAll,
  snapshots,
  lastDailyBackupDate,
  ipoCount,
  recordCount,
  isExporting,
}: ExcelSchemaViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [schemaTab, setSchemaTab] = useState<SchemaSheetTab>('records');

  const kindLabel = (kind: BackupSnapshot['kind']) => {
    if (kind === 'manual') return 'Manual Backup';
    if (kind === 'daily') return 'Daily Auto-Backup';
    return 'Crash-Safe Checkpoint';
  };

  const kindTone = (kind: BackupSnapshot['kind']) => {
    if (kind === 'manual') return 'text-[var(--app-accent-text)] font-semibold';
    if (kind === 'daily') return 'text-emerald-700 dark:text-emerald-400 font-medium';
    return 'text-[var(--app-text-muted)]';
  };

  return (
    <div className="space-y-6">
      {/* Studio Header + 3-Metric Hairline Strip */}
      <section className="bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 px-6 py-5 border-b border-[var(--app-border)]">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="w-4 h-4 text-[var(--app-accent)]"
                aria-hidden="true"
              />
              <h2 className="text-base font-semibold text-[var(--app-text)]">
                Manual Backup & Recovery Vault
              </h2>
            </div>
            <p className="text-xs text-[var(--app-text-muted)] mt-1 max-w-2xl">
              Automatic crash-safe checkpoints protect every edit if your PC stops suddenly. Export themed Excel workbooks with live formulas or restore any saved daily or manual snapshot below.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isExporting}
              onClick={onManualBackup}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <HardDrive className="w-3.5 h-3.5" aria-hidden="true" />
              {isExporting ? 'Backing Up...' : 'Manual Backup Now (.xlsx)'}
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={onExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[var(--app-text)] bg-[var(--app-surface-muted)] hover:opacity-85 border border-[var(--app-border)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Standard Export
            </button>
          </div>
        </div>

        {/* Hairline 3-column protection & workbook status strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--app-border)]">
          <div className="px-6 py-4">
            <div className="text-xs font-medium text-[var(--app-text-muted)]">
              Daily Auto-Backup
            </div>
            <div className="mt-1 text-sm font-semibold font-mono tabular-nums text-[var(--app-text)]">
              {lastDailyBackupDate ?? 'Active today'}
            </div>
            <div className="mt-0.5 text-xs text-[var(--app-text-muted)]">
              Automated daily snapshot · Crash protection active
            </div>
          </div>

          <div className="px-6 py-4">
            <div className="text-xs font-medium text-[var(--app-text-muted)]">
              Active Workbook Scope
            </div>
            <div className="mt-1 text-sm font-semibold font-mono tabular-nums text-[var(--app-text)]">
              {ipoCount} IPOs · {recordCount} Records
            </div>
            <div className="mt-0.5 text-xs text-[var(--app-text-muted)]">
              Excel theme: {THEME_LABELS[theme]}
            </div>
          </div>

          <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-medium text-[var(--app-text-muted)]">
                Template Rows & Tools
              </div>
              <div className="mt-1 flex items-center gap-2">
                <select
                  aria-label="Template rows count"
                  value={extraTemplateRows}
                  onChange={(e) => onChangeExtraTemplateRows(Number(e.target.value))}
                  className="px-2 py-1 text-xs font-mono font-medium text-[var(--app-text)] bg-[var(--app-surface-muted)] border border-[var(--app-border)] rounded focus:outline-none focus:border-[var(--app-accent)]"
                >
                  <option value={0}>0 template rows</option>
                  <option value={25}>+25 template rows</option>
                  <option value={50}>+50 template rows</option>
                  <option value={100}>+100 template rows</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onImportExcel(file);
                    e.target.value = '';
                  }
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Import .xlsx workbook"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[var(--app-text)] bg-[var(--app-surface-muted)] border border-[var(--app-border)] hover:opacity-85 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Import
              </button>
              <button
                type="button"
                onClick={onResetSample}
                title="Load sample IPO data"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[var(--app-text)] bg-[var(--app-surface-muted)] border border-[var(--app-border)] hover:opacity-85 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Sample
              </button>
              <button
                type="button"
                onClick={onClearAll}
                title="Clear all rows"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 dark:text-red-400 bg-[var(--app-surface)] border border-red-200 dark:border-red-900 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Clear
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Checkpoint & Manual Backup Sheet */}
      <section className="bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--app-border)] bg-[var(--app-surface-muted)]">
          <div>
            <h3 className="text-sm font-semibold text-[var(--app-text)]">
              Saved Backup & Recovery Checkpoints
            </h3>
            <p className="text-xs text-[var(--app-text-muted)] mt-0.5">
              Restore any point-in-time snapshot into the workspace or download it directly as a themed Excel file.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[var(--app-text-muted)]">
            {snapshots.length} stored
          </span>
        </div>

        <div className="overflow-x-auto">
          {snapshots.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-[var(--app-text-muted)]">
              Automatic recovery checkpoints will appear here as you edit rows or create manual backups.
            </div>
          ) : (
            <table className="w-full border-collapse text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--app-border)] bg-[var(--app-table-head)] text-white">
                  <th className="px-4 py-2.5 font-semibold">Checkpoint Type</th>
                  <th className="px-4 py-2.5 font-semibold">Saved Timestamp</th>
                  <th className="px-4 py-2.5 font-semibold text-right">IPOs</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Records</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--app-border)]">
                {snapshots.slice(0, 10).map((snap) => (
                  <tr
                    key={snap.id}
                    className="hover:bg-[var(--app-surface-muted)]/60 transition-colors"
                  >
                    <td className={`px-4 py-2.5 ${kindTone(snap.kind)}`}>
                      {kindLabel(snap.kind)}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-[var(--app-text-muted)]">
                      {new Date(snap.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--app-text)]">
                      {snap.ipoCount}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--app-text)]">
                      {snap.recordCount}
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onDownloadSnapshotExcel(snap)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--app-text)] bg-[var(--app-surface-muted)] border border-[var(--app-border)] hover:opacity-85 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Download className="w-3 h-3" aria-hidden="true" />
                          .xlsx
                        </button>
                        <button
                          type="button"
                          onClick={() => onRestoreSnapshot(snap)}
                          className="px-2.5 py-1 text-xs font-medium text-[var(--app-accent-text)] bg-[var(--app-accent-soft)] border border-[var(--app-accent-soft-border)] rounded hover:opacity-90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Restore
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Segmented Excel Workbook Schema Inspector */}
      <section className="bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-3.5 border-b border-[var(--app-border)] bg-[var(--app-surface-muted)]">
          <div className="flex items-center gap-2">
            <FileSpreadsheet
              className="w-4 h-4 text-[var(--app-accent)]"
              aria-hidden="true"
            />
            <h3 className="text-sm font-semibold text-[var(--app-text)]">
              Excel Workbook Schema
            </h3>
            <span className="text-xs text-[var(--app-text-muted)]">
              · Live formulas & dropdown validations
            </span>
          </div>

          <div
            role="group"
            aria-label="Inspect Excel sheet schema"
            className="inline-flex items-center p-0.5 bg-[var(--app-surface)] border border-[var(--app-border)] rounded-md"
          >
            <button
              type="button"
              onClick={() => setSchemaTab('records')}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                schemaTab === 'records'
                  ? 'bg-[var(--app-accent)] text-white'
                  : 'text-[var(--app-text-muted)] hover:text-[var(--app-text)]'
              }`}
            >
              Investor Records (13)
            </button>
            <button
              type="button"
              onClick={() => setSchemaTab('ipo')}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                schemaTab === 'ipo'
                  ? 'bg-[var(--app-accent)] text-white'
                  : 'text-[var(--app-text-muted)] hover:text-[var(--app-text)]'
              }`}
            >
              IPO Details (7)
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          {schemaTab === 'ipo' ? (
            <table className="w-full border-collapse text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--app-border)] text-[var(--app-text-muted)] bg-[var(--app-surface)]">
                  <th className="px-4 py-2.5 font-semibold w-16">Col</th>
                  <th className="px-4 py-2.5 font-semibold">Field</th>
                  <th className="px-4 py-2.5 font-semibold">Type</th>
                  <th className="px-4 py-2.5 font-semibold">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--app-border)]">
                {IPO_DETAILS_SCHEMA.map((row) => (
                  <tr key={row.col}>
                    <td className="px-4 py-2.5 font-mono font-semibold text-[var(--app-text)]">
                      {row.col}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-[var(--app-text)]">
                      {row.field}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--app-text-muted)]">
                      {row.type}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--app-text-muted)]">
                      {row.purpose}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full border-collapse text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--app-border)] text-[var(--app-text-muted)] bg-[var(--app-surface)]">
                  <th className="px-4 py-2.5 font-semibold w-16">Col</th>
                  <th className="px-4 py-2.5 font-semibold">Field</th>
                  <th className="px-4 py-2.5 font-semibold">Type</th>
                  <th className="px-4 py-2.5 font-semibold">Excel Formula / Validation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--app-border)]">
                {INVESTOR_RECORDS_SCHEMA.map((row) => {
                  const isFormula = row.type === 'Formula';
                  return (
                    <tr
                      key={row.col}
                      className={isFormula ? 'bg-[var(--app-formula-cell)]' : ''}
                    >
                      <td className="px-4 py-2.5 font-mono font-semibold text-[var(--app-text)]">
                        {row.col}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-[var(--app-text)] whitespace-nowrap">
                        {row.field}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--app-text-muted)] whitespace-nowrap">
                        {row.type}
                      </td>
                      <td
                        className={`px-4 py-2.5 ${
                          isFormula
                            ? 'font-mono text-[11px] text-[var(--app-accent-text)] break-all'
                            : 'text-[var(--app-text-muted)]'
                        }`}
                      >
                        {row.detail}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
