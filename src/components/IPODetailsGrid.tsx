import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { IPODetail, InvestorRecord } from '../types/ipo';
import { formatINR } from '../utils/calculations';

interface IPODetailsGridProps {
  ipoDetails: IPODetail[];
  investorRecords: InvestorRecord[];
  onAddIPO: () => void;
  onUpdateIPO: (id: string, patch: Partial<IPODetail>) => void;
  onDeleteIPO: (id: string) => void;
}

export function IPODetailsGrid({
  ipoDetails,
  investorRecords,
  onAddIPO,
  onUpdateIPO,
  onDeleteIPO,
}: IPODetailsGridProps) {
  const [warningMessage, setWarningMessage] = useState<string | null>(null);

  const usageCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const rec of investorRecords) {
      const key = rec.ipoName.trim().toLowerCase();
      if (!key) continue;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [investorRecords]);

  const handleLotsOrPriceChange = (
    item: IPODetail,
    newLots: number,
    newIssuePrice: number
  ) => {
    const previousComputed = item.lotsCount * item.issuePricePerLot;
    const shouldSyncInvestment =
      item.totalInvestment === previousComputed || item.totalInvestment === 0;
    onUpdateIPO(item.id, {
      lotsCount: newLots,
      issuePricePerLot: newIssuePrice,
      ...(shouldSyncInvestment
        ? { totalInvestment: Math.max(0, newLots * newIssuePrice) }
        : {}),
    });
  };

  const handleTryDelete = (item: IPODetail) => {
    const linkedCount = usageCounts.get(item.ipoName.trim().toLowerCase()) ?? 0;
    if (linkedCount > 0) {
      setWarningMessage(
        `"${item.ipoName}" is referenced by ${linkedCount} Investor ${
          linkedCount === 1 ? 'Record' : 'Records'
        }. Remove or reassign those rows first.`
      );
      return;
    }
    setWarningMessage(null);
    onDeleteIPO(item.id);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--app-text)]">
            IPO Master Sheet
          </h2>
          <p className="text-xs text-[var(--app-text-muted)] mt-0.5">
            Enter each IPO once. Rows here populate the IPO Name dropdown in Investor Records.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setWarningMessage(null);
            onAddIPO();
          }}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          Add IPO Entry
        </button>
      </div>

      {warningMessage && (
        <div
          role="alert"
          className="flex items-center justify-between gap-4 px-4 py-2.5 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg text-xs text-amber-900 dark:text-amber-200"
        >
          <span>{warningMessage}</span>
          <button
            type="button"
            onClick={() => setWarningMessage(null)}
            className="font-semibold hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg overflow-hidden">
        {ipoDetails.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <h3 className="text-base font-semibold text-[var(--app-text)]">
              No IPOs registered
            </h3>
            <p className="mt-1.5 text-sm text-[var(--app-text-muted)] max-w-md mx-auto">
              Add your first IPO with lots count, issue price per lot, and allotment/listing dates.
            </p>
            <button
              type="button"
              onClick={onAddIPO}
              className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add First IPO
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--app-border)] bg-[var(--app-table-head)] text-white">
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap min-w-[220px]">
                    A · IPO Name
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap text-right min-w-[150px]">
                    B · Total Investment (₹)
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap text-right min-w-[110px]">
                    C · Lots Count
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap text-right min-w-[150px]">
                    D · Issue Price / Lot (₹)
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap min-w-[140px]">
                    E · Allotment Date
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap min-w-[140px]">
                    F · Listing Date
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap min-w-[240px]">
                    G · Notes
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap text-right">
                    Linked · Delete
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--app-border)]">
                {ipoDetails.map((item) => {
                  const linkedCount =
                    usageCounts.get(item.ipoName.trim().toLowerCase()) ?? 0;
                  const duplicateNameCount = ipoDetails.filter(
                    (other) =>
                      other.ipoName.trim().toLowerCase() ===
                      item.ipoName.trim().toLowerCase()
                  ).length;

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-[var(--app-surface-muted)]/60 transition-colors"
                    >
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          aria-label="IPO Name"
                          value={item.ipoName}
                          onChange={(e) =>
                            onUpdateIPO(item.id, { ipoName: e.target.value })
                          }
                          placeholder="e.g. Acme Corp IPO"
                          className={`w-full px-2 py-1.5 text-xs font-medium bg-[var(--app-surface)] border rounded focus:outline-none focus:border-[var(--app-accent)] ${
                            duplicateNameCount > 1
                              ? 'border-red-400 text-red-600 dark:text-red-400'
                              : 'border-[var(--app-border)] text-[var(--app-text)]'
                          }`}
                        />
                        {duplicateNameCount > 1 && (
                          <div className="mt-0.5 text-[11px] text-red-600 dark:text-red-400">
                            Duplicate IPO name — keep unique
                          </div>
                        )}
                      </td>

                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          aria-label="Total Investment"
                          value={item.totalInvestment}
                          min={0}
                          onChange={(e) =>
                            onUpdateIPO(item.id, {
                              totalInvestment: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs text-right font-mono tabular-nums font-semibold bg-[var(--app-surface)] border border-[var(--app-border)] rounded text-[var(--app-text)] focus:outline-none focus:border-[var(--app-accent)]"
                        />
                      </td>

                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          aria-label="Lots Count"
                          value={item.lotsCount}
                          min={1}
                          onChange={(e) =>
                            handleLotsOrPriceChange(
                              item,
                              Math.max(1, Number(e.target.value) || 1),
                              item.issuePricePerLot
                            )
                          }
                          className="w-full px-2 py-1.5 text-xs text-right font-mono tabular-nums bg-[var(--app-surface)] border border-[var(--app-border)] rounded text-[var(--app-text)] focus:outline-none focus:border-[var(--app-accent)]"
                        />
                      </td>

                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          aria-label="Issue Price per Lot"
                          value={item.issuePricePerLot}
                          min={0}
                          onChange={(e) =>
                            handleLotsOrPriceChange(
                              item,
                              item.lotsCount,
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="w-full px-2 py-1.5 text-xs text-right font-mono tabular-nums bg-[var(--app-surface)] border border-[var(--app-border)] rounded text-[var(--app-text)] focus:outline-none focus:border-[var(--app-accent)]"
                        />
                      </td>

                      <td className="px-2 py-1.5">
                        <input
                          type="date"
                          aria-label="Allotment Date"
                          value={item.allotmentDate}
                          onChange={(e) =>
                            onUpdateIPO(item.id, { allotmentDate: e.target.value })
                          }
                          className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-[var(--app-surface)] border border-[var(--app-border)] rounded text-[var(--app-text)] focus:outline-none focus:border-[var(--app-accent)]"
                        />
                      </td>

                      <td className="px-2 py-1.5">
                        <input
                          type="date"
                          aria-label="Listing Date"
                          value={item.listingDate}
                          onChange={(e) =>
                            onUpdateIPO(item.id, { listingDate: e.target.value })
                          }
                          className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-[var(--app-surface)] border border-[var(--app-border)] rounded text-[var(--app-text)] focus:outline-none focus:border-[var(--app-accent)]"
                        />
                      </td>

                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          aria-label="Notes"
                          value={item.notes}
                          onChange={(e) =>
                            onUpdateIPO(item.id, { notes: e.target.value })
                          }
                          placeholder="Category, GMP, notes..."
                          className="w-full px-2 py-1.5 text-xs bg-[var(--app-surface)] border border-[var(--app-border)] rounded text-[var(--app-text)] placeholder:text-[var(--app-text-muted)] focus:outline-none focus:border-[var(--app-accent)]"
                        />
                      </td>

                      <td className="px-3 py-1.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2.5">
                          <span className="text-xs text-[var(--app-text-muted)] font-mono tabular-nums">
                            {linkedCount} {linkedCount === 1 ? 'row' : 'rows'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleTryDelete(item)}
                            title="Delete IPO"
                            aria-label={`Delete ${item.ipoName}`}
                            className="p-1.5 text-[var(--app-text-muted)] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-[var(--app-border)] bg-[var(--app-surface-muted)] text-xs font-semibold text-[var(--app-text)]">
                  <td className="px-3 py-2.5">
                    {ipoDetails.length} {ipoDetails.length === 1 ? 'IPO' : 'IPOs'}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                    {formatINR(
                      ipoDetails.reduce((sum, i) => sum + i.totalInvestment, 0)
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                    {ipoDetails.reduce((sum, i) => sum + i.lotsCount, 0)}
                  </td>
                  <td
                    colSpan={5}
                    className="px-3 py-2.5 text-[var(--app-text-muted)] font-normal"
                  >
                    Total Investment auto-updates when Lots Count or Issue Price changes (unless manually overridden)
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
