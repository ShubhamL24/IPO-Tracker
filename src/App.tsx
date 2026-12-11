import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, HardDrive, Palette } from 'lucide-react';
import { CalculationLogicView } from './components/CalculationLogicView';
import { DashboardView } from './components/DashboardView';
import { ExcelSchemaView } from './components/ExcelSchemaView';
import { IPODetailsGrid } from './components/IPODetailsGrid';
import { InvestorRecordsGrid } from './components/InvestorRecordsGrid';
import { SAMPLE_INVESTOR_RECORDS, SAMPLE_IPO_DETAILS } from './data/sampleData';
import { IPODetail, InvestorRecord } from './types/ipo';
import {
  AppTheme,
  BackupSnapshot,
  THEME_OPTIONS,
  applyTheme,
  getLastDailyBackupDate,
  getTodayDateKey,
  listBackupSnapshots,
  loadSavedTheme,
  markSessionCleanlyClosed,
  markSessionStarted,
  saveBackupSnapshot,
  shouldRunDailyBackup,
} from './utils/backupStorage';
import { calculatePortfolioSummary, generateId } from './utils/calculations';
import {
  downloadIpoWorkbook,
  importIpoWorkbookFile,
} from './utils/excelWorkbook';

type ActiveTab = 'dashboard' | 'records' | 'ipos' | 'logic' | 'schema';

const STORAGE_KEY = 'ipo_ledger_workbook_v1';

interface StoredState {
  ipoDetails: IPODetail[];
  investorRecords: InvestorRecord[];
}

function loadInitialState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredState>;
      if (
        Array.isArray(parsed.ipoDetails) &&
        Array.isArray(parsed.investorRecords)
      ) {
        return {
          ipoDetails: parsed.ipoDetails,
          investorRecords: parsed.investorRecords,
        };
      }
    }
  } catch {
    // Fall back to sample data if storage is unavailable or corrupted
  }
  return {
    ipoDetails: SAMPLE_IPO_DETAILS,
    investorRecords: SAMPLE_INVESTOR_RECORDS,
  };
}

export default function App() {
  const initialState = useMemo(() => loadInitialState(), []);
  const [ipoDetails, setIpoDetails] = useState<IPODetail[]>(
    initialState.ipoDetails
  );
  const [investorRecords, setInvestorRecords] = useState<InvestorRecord[]>(
    initialState.investorRecords
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('records');
  const [theme, setTheme] = useState<AppTheme>(() => loadSavedTheme());
  const [extraTemplateRows, setExtraTemplateRows] = useState<number>(25);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [snapshots, setSnapshots] = useState<BackupSnapshot[]>([]);
  const [lastDailyDate, setLastDailyDate] = useState<string | null>(() =>
    getLastDailyBackupDate()
  );
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  // Detect unclean previous shutdown and run daily auto-backup if due
  useEffect(() => {
    const wasUnclean = markSessionStarted();

    const initRecovery = async () => {
      if (shouldRunDailyBackup()) {
        await saveBackupSnapshot('daily', ipoDetails, investorRecords);
        setLastDailyDate(getTodayDateKey());
      }
      const existing = await listBackupSnapshots();
      setSnapshots(existing);

      if (wasUnclean && existing.length > 0) {
        setRecoveryNotice(
          'Previous session closed unexpectedly. Your latest edits were preserved in local recovery storage.'
        );
      }
    };

    void initRecovery();

    const handleBeforeUnload = () => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ ipoDetails, investorRecords })
        );
      } catch {
        // ignore
      }
      markSessionCleanlyClosed();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Atomic crash-safe persistence on every state change
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ipoDetails, investorRecords })
      );
    } catch {
      // Ignore storage quota errors
    }

    const timer = window.setTimeout(() => {
      void (async () => {
        await saveBackupSnapshot('auto-crash-safe', ipoDetails, investorRecords);
        if (shouldRunDailyBackup()) {
          await saveBackupSnapshot('daily', ipoDetails, investorRecords);
          setLastDailyDate(getTodayDateKey());
        }
        const list = await listBackupSnapshots();
        setSnapshots(list);
      })();
    }, 350);

    return () => window.clearTimeout(timer);
  }, [ipoDetails, investorRecords]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 5000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const summary = useMemo(
    () => calculatePortfolioSummary(investorRecords, ipoDetails),
    [investorRecords, ipoDetails]
  );

  const handleAddIPO = () => {
    const newIndex = ipoDetails.length + 1;
    const newIPO: IPODetail = {
      id: generateId('ipo'),
      ipoName: `New IPO ${newIndex}`,
      totalInvestment: 15000,
      lotsCount: 1,
      issuePricePerLot: 15000,
      allotmentDate: '',
      listingDate: '',
      notes: '',
    };
    setIpoDetails((prev) => [...prev, newIPO]);
  };

  const handleUpdateIPO = (id: string, patch: Partial<IPODetail>) => {
    setIpoDetails((prev) => {
      const target = prev.find((item) => item.id === id);
      if (!target) return prev;

      const oldName = target.ipoName;
      const nextName = patch.ipoName;

      if (typeof nextName === 'string' && nextName !== oldName) {
        setInvestorRecords((recs) =>
          recs.map((r) =>
            r.ipoName === oldName ? { ...r, ipoName: nextName } : r
          )
        );
      }

      return prev.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      );
    });
  };

  const handleDeleteIPO = (id: string) => {
    setIpoDetails((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddRecord = () => {
    const defaultIpoName = ipoDetails[0]?.ipoName ?? '';
    const newRec: InvestorRecord = {
      id: generateId('rec'),
      investorType: 'Other',
      ipoName: defaultIpoName,
      person: '',
      postMoney: 'Pending',
      getMoney: 'Pending',
      ipoStatus: 'Pending',
      sellPricePerLot: null,
      notes: '',
    };
    setInvestorRecords((prev) => [...prev, newRec]);
  };

  const handleDuplicateRecord = (id: string) => {
    setInvestorRecords((prev) => {
      const idx = prev.findIndex((r) => r.id === id);
      if (idx === -1) return prev;
      const copy: InvestorRecord = {
        ...prev[idx],
        id: generateId('rec'),
      };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
  };

  const handleUpdateRecord = (id: string, patch: Partial<InvestorRecord>) => {
    setInvestorRecords((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleDeleteRecord = (id: string) => {
    setInvestorRecords((prev) => prev.filter((item) => item.id !== id));
  };

  const handleExportExcel = async () => {
    try {
      setIsExporting(true);
      await downloadIpoWorkbook(ipoDetails, investorRecords, {
        extraTemplateRows,
        filename: 'IPO_Tracker_Workbook.xlsx',
        theme,
        backupLabel: 'Standard Export',
      });
      setFeedback({
        type: 'success',
        message:
          'Generated IPO_Tracker_Workbook.xlsx with IPO Details, Investor Records, and Calculation Logic.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? `Failed to export workbook: ${err.message}`
            : 'Failed to export Excel workbook.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleManualBackup = useCallback(async () => {
    try {
      setIsExporting(true);
      await saveBackupSnapshot('manual', ipoDetails, investorRecords);
      const list = await listBackupSnapshots();
      setSnapshots(list);
      const dateKey = getTodayDateKey();
      await downloadIpoWorkbook(ipoDetails, investorRecords, {
        extraTemplateRows,
        filename: `IPO_Tracker_Backup_${dateKey}.xlsx`,
        theme,
        backupLabel: 'Manual Backup',
      });
      setFeedback({
        type: 'success',
        message: `Manual backup saved to recovery history and downloaded as IPO_Tracker_Backup_${dateKey}.xlsx.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? `Backup failed: ${err.message}`
            : 'Manual backup failed.',
      });
    } finally {
      setIsExporting(false);
    }
  }, [ipoDetails, investorRecords, extraTemplateRows, theme]);

  const handleDownloadSnapshotExcel = useCallback(
    async (snap: BackupSnapshot) => {
      try {
        setIsExporting(true);
        await downloadIpoWorkbook(snap.ipoDetails, snap.investorRecords, {
          extraTemplateRows,
          filename: `IPO_Tracker_Snapshot_${snap.dateKey}.xlsx`,
          theme,
          backupLabel: `Snapshot (${new Date(snap.createdAt).toLocaleString()})`,
        });
      } finally {
        setIsExporting(false);
      }
    },
    [extraTemplateRows, theme]
  );

  const handleRestoreSnapshot = (snap: BackupSnapshot) => {
    setIpoDetails(snap.ipoDetails);
    setInvestorRecords(snap.investorRecords);
    setRecoveryNotice(null);
    setFeedback({
      type: 'success',
      message: `Restored checkpoint from ${new Date(snap.createdAt).toLocaleString()}.`,
    });
  };

  const handleImportExcel = async (file: File) => {
    try {
      const imported = await importIpoWorkbookFile(file);
      setIpoDetails(imported.ipoDetails);
      setInvestorRecords(imported.investorRecords);
      setActiveTab('records');
      setFeedback({
        type: 'success',
        message: `Imported ${imported.ipoDetails.length} IPOs and ${imported.investorRecords.length} investor records from ${file.name}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Could not read the selected Excel file.',
      });
    }
  };

  const handleResetSample = () => {
    setIpoDetails(SAMPLE_IPO_DETAILS);
    setInvestorRecords(SAMPLE_INVESTOR_RECORDS);
    setFeedback({
      type: 'success',
      message: 'Sample IPO Details and Investor Records restored.',
    });
  };

  const handleClearAll = () => {
    setIpoDetails([]);
    setInvestorRecords([]);
    setFeedback({
      type: 'success',
      message: 'Cleared all IPO and Investor rows.',
    });
  };

  const navTabs: Array<{ id: ActiveTab; label: string }> = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'records', label: 'Investor Records' },
    { id: 'ipos', label: 'IPO Details' },
    { id: 'logic', label: 'Calculation Logic' },
    { id: 'schema', label: 'Backup & Schema' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--app-bg)] text-[var(--app-text)]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-[var(--app-surface)] border-b border-[var(--app-border)]">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('records');
            }}
            className="text-lg font-bold tracking-tight text-[var(--app-text)] whitespace-nowrap shrink-0"
          >
            IPO Ledger
          </a>

          <nav
            aria-label="Workbook Sheets"
            className="flex items-center gap-6 overflow-x-auto"
          >
            {navTabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[var(--app-accent)] text-[var(--app-text)]'
                      : 'border-transparent text-[var(--app-text-muted)] hover:text-[var(--app-text)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[var(--app-text)] bg-[var(--app-surface-muted)] border border-[var(--app-border)] rounded-md whitespace-nowrap shrink-0">
              <Palette
                className="w-3.5 h-3.5 text-[var(--app-text-muted)] shrink-0"
                aria-hidden="true"
              />
              <select
                aria-label="Select theme"
                value={theme}
                onChange={(e) => setTheme(e.target.value as AppTheme)}
                className="bg-transparent text-xs font-medium text-[var(--app-text)] focus:outline-none cursor-pointer pr-1"
              >
                {THEME_OPTIONS.map((opt) => (
                  <option
                    key={opt.id}
                    value={opt.id}
                    className="bg-[var(--app-surface)] text-[var(--app-text)]"
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              disabled={isExporting}
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-accent)] focus-visible:ring-offset-2"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              {isExporting ? 'Generating...' : 'Export Excel (.xlsx)'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-5 space-y-4">
        {/* Workspace Utility Toolbar: Daily & Manual Backup */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg text-xs">
          <span className="text-[var(--app-text-muted)] whitespace-nowrap">
            Daily backup: {lastDailyDate ?? 'Active'} · Crash protection enabled
          </span>

          <button
            type="button"
            disabled={isExporting}
            onClick={handleManualBackup}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--app-text)] bg-[var(--app-surface-muted)] hover:opacity-85 border border-[var(--app-border)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HardDrive className="w-3.5 h-3.5" aria-hidden="true" />
            Manual Backup
          </button>
        </div>

        {/* Unclean shutdown recovery notice */}
        {recoveryNotice && (
          <div
            role="status"
            className="flex items-center justify-between gap-4 px-4 py-2.5 rounded-lg border bg-[var(--app-accent-soft)] border-[var(--app-accent-soft-border)] text-[var(--app-accent-text)] text-xs"
          >
            <span>{recoveryNotice}</span>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('schema')}
                className="font-semibold hover:underline whitespace-nowrap cursor-pointer"
              >
                View Checkpoints
              </button>
              <button
                type="button"
                onClick={() => setRecoveryNotice(null)}
                className="font-semibold hover:underline whitespace-nowrap cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Feedback banner */}
        {feedback && (
          <div
            role="status"
            className={`flex items-center justify-between gap-4 px-4 py-2.5 rounded-lg border text-xs ${
              feedback.type === 'success'
                ? 'bg-[var(--app-accent-soft)] border-[var(--app-accent-soft-border)] text-[var(--app-accent-text)]'
                : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-900 text-red-900 dark:text-red-200'
            }`}
          >
            <span>{feedback.message}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="font-semibold hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Active Sheet Content */}
        {activeTab === 'dashboard' && (
          <DashboardView
            summary={summary}
            ipoDetails={ipoDetails}
            investorRecords={investorRecords}
            onNavigateTab={setActiveTab}
            onMarkGetMoneyDone={(id) =>
              handleUpdateRecord(id, { getMoney: 'Done' })
            }
          />
        )}

        {activeTab === 'records' && (
          <InvestorRecordsGrid
            records={investorRecords}
            ipoDetails={ipoDetails}
            onAddRecord={handleAddRecord}
            onDuplicateRecord={handleDuplicateRecord}
            onUpdateRecord={handleUpdateRecord}
            onDeleteRecord={handleDeleteRecord}
          />
        )}

        {activeTab === 'ipos' && (
          <IPODetailsGrid
            ipoDetails={ipoDetails}
            investorRecords={investorRecords}
            onAddIPO={handleAddIPO}
            onUpdateIPO={handleUpdateIPO}
            onDeleteIPO={handleDeleteIPO}
          />
        )}

        {activeTab === 'logic' && <CalculationLogicView />}

        {activeTab === 'schema' && (
          <ExcelSchemaView
            theme={theme}
            extraTemplateRows={extraTemplateRows}
            onChangeExtraTemplateRows={setExtraTemplateRows}
            onExportExcel={handleExportExcel}
            onImportExcel={handleImportExcel}
            onManualBackup={handleManualBackup}
            onRestoreSnapshot={handleRestoreSnapshot}
            onDownloadSnapshotExcel={handleDownloadSnapshotExcel}
            onResetSample={handleResetSample}
            onClearAll={handleClearAll}
            snapshots={snapshots}
            lastDailyBackupDate={lastDailyDate}
            ipoCount={ipoDetails.length}
            recordCount={investorRecords.length}
            isExporting={isExporting}
          />
        )}
      </main>
    </div>
  );
}
