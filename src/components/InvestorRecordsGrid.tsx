import { useMemo, useState } from 'react';
import { Copy, Plus, Search, Trash2 } from 'lucide-react';
import {
  IPODetail,
  IPOStatus,
  InvestorRecord,
  InvestorType,
  MoneyStatus,
} from '../types/ipo';
import { calculateRecordMetrics, formatINR } from '../utils/calculations';

interface InvestorRecordsGridProps {
  records: InvestorRecord[];
  ipoDetails: IPODetail[];
  onAddRecord: () => void;
  onDuplicateRecord: (id: string) => void;
  onUpdateRecord: (id: string, patch: Partial<InvestorRecord>) => void;
  onDeleteRecord: (id: string) => void;
}

export function InvestorRecordsGrid({
  records,
  ipoDetails,
  onAddRecord,
  onDuplicateRecord,
  onUpdateRecord,
  onDeleteRecord,
}: InvestorRecordsGridProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | InvestorType>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | IPOStatus>('All');
  const [getMoneyFilter, setGetMoneyFilter] = useState<'All' | MoneyStatus>('All');

  const ipoNames = useMemo(() => ipoDetails.map((d) => d.ipoName), [ipoDetails]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (typeFilter !== 'All' && rec.investorType !== typeFilter) return false;
      if (statusFilter !== 'All' && rec.ipoStatus !== statusFilter) return false;
      if (getMoneyFilter !== 'All' && rec.getMoney !== getMoneyFilter) return false;
      if (!q) return true;
      return (
        rec.ipoName.toLowerCase().includes(q) ||
        rec.person.toLowerCase().includes(q) ||
        rec.notes.toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, typeFilter, statusFilter, getMoneyFilter]);

  const statusTone = (status: IPOStatus) => {
    if (status === 'Allotted')
      return 'text-emerald-800 bg-emerald-50 border-emerald-200 dark:text-emerald-200 dark:bg-emerald-950/60 dark:border-emerald-800';
    if (status === 'Rejected')
      return 'text-red-800 bg-red-50 border-red-200 dark:text-red-200 dark:bg-red-950/60 dark:border-red-800';
    return 'text-amber-800 bg-amber-50 border-amber-200 dark:text-amber-200 dark:bg-amber-950/60 dark:border-amber-800';
  };

  const moneyTone = (status: MoneyStatus) => {
    return status === 'Done'
      ? 'text-emerald-800 bg-emerald-50 border-emerald-200 dark:text-emerald-200 dark:bg-emerald-950/60 dark:border-emerald-800'
      : 'text-amber-800 bg-amber-50 border-amber-200 dark:text-amber-200 dark:bg-amber-950/60 dark:border-amber-800';
  };

  const investorTypeTone = (type: InvestorType) => {
    return type === 'Me'
      ? 'text-indigo-800 bg-indigo-50 border-indigo-200 dark:text-indigo-200 dark:bg-indigo-950/60 dark:border-indigo-800'
      : 'text-sky-800 bg-sky-50 border-sky-200 dark:text-sky-200 dark:bg-sky-950/60 dark:border-sky-800';
  };

  return (
    <div className="space-y-4">
      {/* Toolbar & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 sm:flex-initial">
            <Search
              className="w-4 h-4 text-[var(--app-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search person, IPO, notes..."
              aria-label="Search investor records"
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-[var(--app-surface-muted)] border border-[var(--app-border)] rounded-md text-[var(--app-text)] placeholder:text-[var(--app-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--app-accent)]/25 focus:border-[var(--app-accent)]"
            />
          </div>

          {/* Investor Type segmented filter */}
          <div
            role="group"
            aria-label="Filter by investor type"
            className="inline-flex items-center p-0.5 bg-[var(--app-surface-muted)] rounded-md border border-[var(--app-border)]"
          >
            {(['All', 'Me', 'Other'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setTypeFilter(opt)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  typeFilter === opt
                    ? 'bg-[var(--app-surface)] text-[var(--app-text)] shadow-xs'
                    : 'text-[var(--app-text-muted)] hover:text-[var(--app-text)]'
                }`}
              >
                {opt === 'All' ? 'All Types' : opt}
              </button>
            ))}
          </div>

          {/* IPO Status segmented filter */}
          <div
            role="group"
            aria-label="Filter by IPO status"
            className="inline-flex items-center p-0.5 bg-[var(--app-surface-muted)] rounded-md border border-[var(--app-border)]"
          >
            {(['All', 'Pending', 'Allotted', 'Rejected'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setStatusFilter(opt)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === opt
                    ? 'bg-[var(--app-surface)] text-[var(--app-text)] shadow-xs'
                    : 'text-[var(--app-text-muted)] hover:text-[var(--app-text)]'
                }`}
              >
                {opt === 'All' ? 'All Statuses' : opt}
              </button>
            ))}
          </div>

          {/* GET Money filter */}
          <select
            aria-label="Filter by GET Money status"
            value={getMoneyFilter}
            onChange={(e) => setGetMoneyFilter(e.target.value as 'All' | MoneyStatus)}
            className="px-2.5 py-1.5 text-xs font-medium bg-[var(--app-surface-muted)] border border-[var(--app-border)] rounded-md text-[var(--app-text)] focus:outline-none focus:border-[var(--app-accent)] whitespace-nowrap shrink-0"
          >
            <option value="All">GET Money: All</option>
            <option value="Pending">GET Money: Pending</option>
            <option value="Done">GET Money: Done</option>
          </select>
        </div>

        <button
          type="button"
          onClick={onAddRecord}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-accent)] focus-visible:ring-offset-2"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          Add Investor Row
        </button>
      </div>

      {/* Spreadsheet Grid */}
      <div className="bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg overflow-hidden">
        {records.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <h3 className="text-base font-semibold text-[var(--app-text)]">
              No investor records yet
            </h3>
            <p className="mt-1.5 text-sm text-[var(--app-text-muted)] max-w-md mx-auto">
              Add one row for each investor and IPO to track POST/GET money status,
              50% partnership splits, and outstanding balances.
            </p>
            <button
              type="button"
              onClick={onAddRecord}
              className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add First Investor Row
            </button>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <h3 className="text-sm font-semibold text-[var(--app-text)]">
              No matching records
            </h3>
            <p className="mt-1 text-xs text-[var(--app-text-muted)]">
              Try clearing your search or status filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setTypeFilter('All');
                setStatusFilter('All');
                setGetMoneyFilter('All');
              }}
              className="mt-3 px-3 py-1.5 text-xs font-medium text-[var(--app-text)] bg-[var(--app-surface-muted)] hover:opacity-80 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--app-border)] bg-[var(--app-table-head)] text-white">
                  <th
                    title="Investor Type"
                    className="px-2 py-2.5 font-semibold whitespace-nowrap min-w-[86px] w-[86px] max-w-[86px]"
                  >
                    A · Type
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap min-w-[200px]">
                    B · IPO Name
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap min-w-[150px]">
                    C · Person
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">
                    D · POST Money
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">
                    E · GET Money
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">
                    F · IPO Status
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap text-right min-w-[125px]">
                    G · Sell Price / Lot
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap text-right bg-[var(--app-formula-head)]">
                    H · Diff / Lot
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap text-right bg-[var(--app-formula-head)]">
                    I · Total Profit
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap text-right bg-[var(--app-formula-head)]">
                    J · 50% Partner
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap text-right bg-[var(--app-formula-head)]">
                    K · Return Total
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap text-right bg-[var(--app-formula-head)]">
                    L · Outstanding
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap min-w-[200px]">
                    M · Notes
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--app-border)]">
                {filteredRecords.map((record) => {
                  const metrics = calculateRecordMetrics(record, ipoDetails);
                  const isPending = record.ipoStatus === 'Pending';
                  const isRejected = record.ipoStatus === 'Rejected';
                  const missingIpoMatch = record.ipoName.trim() !== '' && !metrics.ipo;

                  return (
                    <tr
                      key={record.id}
                      className="hover:bg-[var(--app-surface-muted)]/60 transition-colors"
                    >
                      {/* A: Investor Type */}
                      <td className="px-1.5 py-1.5 min-w-[86px] w-[86px] max-w-[86px]">
                        <select
                          aria-label="Investor Type"
                          value={record.investorType}
                          onChange={(e) =>
                            onUpdateRecord(record.id, {
                              investorType: e.target.value as InvestorType,
                            })
                          }
                          className={`w-full px-1.5 py-1.5 text-xs font-semibold border rounded focus:outline-none ${investorTypeTone(
                            record.investorType
                          )}`}
                        >
                          <option value="Other">Other</option>
                          <option value="Me">Me</option>
                        </select>
                      </td>

                      {/* B: IPO Name */}
                      <td className="px-2 py-1.5">
                        <select
                          aria-label="IPO Name"
                          value={record.ipoName}
                          onChange={(e) =>
                            onUpdateRecord(record.id, { ipoName: e.target.value })
                          }
                          className={`w-full px-2 py-1.5 text-xs font-medium bg-[var(--app-surface)] border rounded focus:outline-none focus:border-[var(--app-accent)] ${
                            missingIpoMatch
                              ? 'border-red-400 text-red-600 dark:text-red-400'
                              : 'border-[var(--app-border)] text-[var(--app-text)]'
                          }`}
                        >
                          <option value="">Select IPO...</option>
                          {ipoNames.map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                          {missingIpoMatch && (
                            <option value={record.ipoName}>
                              {record.ipoName} (Missing)
                            </option>
                          )}
                        </select>
                      </td>

                      {/* C: Person */}
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          aria-label="Person"
                          value={record.person}
                          onChange={(e) =>
                            onUpdateRecord(record.id, { person: e.target.value })
                          }
                          placeholder="Investor name"
                          className="w-full px-2 py-1.5 text-xs bg-[var(--app-surface)] border border-[var(--app-border)] rounded text-[var(--app-text)] placeholder:text-[var(--app-text-muted)] focus:outline-none focus:border-[var(--app-accent)]"
                        />
                      </td>

                      {/* D: POST Money */}
                      <td className="px-2 py-1.5">
                        <select
                          aria-label="POST Money"
                          value={record.postMoney}
                          onChange={(e) =>
                            onUpdateRecord(record.id, {
                              postMoney: e.target.value as MoneyStatus,
                            })
                          }
                          className={`w-full px-2 py-1.5 text-xs font-medium border rounded focus:outline-none ${moneyTone(
                            record.postMoney
                          )}`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Done">Done</option>
                        </select>
                      </td>

                      {/* E: GET Money */}
                      <td className="px-2 py-1.5">
                        <select
                          aria-label="GET Money"
                          value={record.getMoney}
                          onChange={(e) =>
                            onUpdateRecord(record.id, {
                              getMoney: e.target.value as MoneyStatus,
                            })
                          }
                          className={`w-full px-2 py-1.5 text-xs font-medium border rounded focus:outline-none ${moneyTone(
                            record.getMoney
                          )}`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Done">Done</option>
                        </select>
                      </td>

                      {/* F: IPO Status */}
                      <td className="px-2 py-1.5">
                        <select
                          aria-label="IPO Status"
                          value={record.ipoStatus}
                          onChange={(e) =>
                            onUpdateRecord(record.id, {
                              ipoStatus: e.target.value as IPOStatus,
                            })
                          }
                          className={`w-full px-2 py-1.5 text-xs font-medium border rounded focus:outline-none ${statusTone(
                            record.ipoStatus
                          )}`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Allotted">Allotted</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                      </td>

                      {/* G: Sell Price / Lot */}
                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          aria-label="Sell Price per Lot"
                          disabled={isPending || isRejected}
                          value={record.sellPricePerLot ?? ''}
                          onChange={(e) => {
                            const raw = e.target.value;
                            onUpdateRecord(record.id, {
                              sellPricePerLot: raw === '' ? null : Number(raw),
                            });
                          }}
                          placeholder={isPending || isRejected ? '—' : '₹0'}
                          className="w-full px-2 py-1.5 text-xs text-right font-mono tabular-nums bg-[var(--app-surface)] border border-[var(--app-border)] rounded text-[var(--app-text)] disabled:bg-[var(--app-surface-muted)] disabled:text-[var(--app-text-muted)] focus:outline-none focus:border-[var(--app-accent)]"
                        />
                      </td>

                      {/* H: Buy/Sell Diff / Lot */}
                      <td
                        className={`px-3 py-1.5 text-right font-mono tabular-nums bg-[var(--app-formula-cell)] whitespace-nowrap ${
                          metrics.buySellDiffPerLot !== null &&
                          metrics.buySellDiffPerLot < 0
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-[var(--app-text)]'
                        }`}
                      >
                        {formatINR(metrics.buySellDiffPerLot)}
                      </td>

                      {/* I: Total Profit */}
                      <td
                        className={`px-3 py-1.5 text-right font-mono tabular-nums font-medium bg-[var(--app-formula-cell)] whitespace-nowrap ${
                          metrics.totalProfit !== null && metrics.totalProfit > 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : metrics.totalProfit !== null && metrics.totalProfit < 0
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-[var(--app-text)]'
                        }`}
                      >
                        {formatINR(metrics.totalProfit)}
                      </td>

                      {/* J: 50% Partnership */}
                      <td className="px-3 py-1.5 text-right font-mono tabular-nums bg-[var(--app-formula-cell)] text-[var(--app-text)] whitespace-nowrap">
                        {metrics.partnership50 === '-'
                          ? '-'
                          : formatINR(metrics.partnership50)}
                      </td>

                      {/* K: Return Total Amount */}
                      <td className="px-3 py-1.5 text-right font-mono tabular-nums font-semibold bg-[var(--app-formula-cell)] text-[var(--app-text)] whitespace-nowrap">
                        {formatINR(metrics.returnTotalAmount)}
                      </td>

                      {/* L: Outstanding Balance */}
                      <td
                        className={`px-3 py-1.5 text-right font-mono tabular-nums font-semibold bg-[var(--app-formula-cell)] whitespace-nowrap ${
                          metrics.outstandingBalance !== null &&
                          metrics.outstandingBalance > 0
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {formatINR(metrics.outstandingBalance)}
                      </td>

                      {/* M: Notes */}
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          aria-label="Notes"
                          value={record.notes}
                          onChange={(e) =>
                            onUpdateRecord(record.id, { notes: e.target.value })
                          }
                          placeholder="Add notes..."
                          className="w-full px-2 py-1.5 text-xs bg-[var(--app-surface)] border border-[var(--app-border)] rounded text-[var(--app-text)] placeholder:text-[var(--app-text-muted)] focus:outline-none focus:border-[var(--app-accent)]"
                        />
                      </td>

                      {/* Actions */}
                      <td className="px-2 py-1.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onDuplicateRecord(record.id)}
                            title="Duplicate row"
                            aria-label="Duplicate investor row"
                            className="p-1.5 text-[var(--app-text-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-surface-muted)] rounded transition-colors cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRecord(record.id)}
                            title="Delete row"
                            aria-label="Delete investor row"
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
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
