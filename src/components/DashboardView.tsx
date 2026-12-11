import { useMemo } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { IPODetail, InvestorRecord, PortfolioSummary } from '../types/ipo';
import { calculateRecordMetrics, formatINR } from '../utils/calculations';
import { PortfolioStrip } from './PortfolioStrip';

interface DashboardViewProps {
  summary: PortfolioSummary;
  ipoDetails: IPODetail[];
  investorRecords: InvestorRecord[];
  onNavigateTab: (tab: 'records' | 'ipos' | 'logic' | 'schema') => void;
  onMarkGetMoneyDone: (recordId: string) => void;
}

export function DashboardView({
  summary,
  ipoDetails,
  investorRecords,
  onNavigateTab,
  onMarkGetMoneyDone,
}: DashboardViewProps) {
  const ipoBreakdown = useMemo(() => {
    return ipoDetails.map((ipo) => {
      const matching = investorRecords.filter(
        (r) => r.ipoName.trim().toLowerCase() === ipo.ipoName.trim().toLowerCase()
      );
      let allotted = 0;
      let pending = 0;
      let rejected = 0;
      let totalProfit = 0;
      let totalReturn = 0;
      let totalOutstanding = 0;

      for (const rec of matching) {
        if (rec.ipoStatus === 'Allotted') allotted++;
        else if (rec.ipoStatus === 'Pending') pending++;
        else if (rec.ipoStatus === 'Rejected') rejected++;

        const m = calculateRecordMetrics(rec, ipoDetails);
        if (m.totalProfit !== null) totalProfit += m.totalProfit;
        if (m.returnTotalAmount !== null) totalReturn += m.returnTotalAmount;
        if (m.outstandingBalance !== null) totalOutstanding += m.outstandingBalance;
      }

      return {
        ipo,
        recordCount: matching.length,
        allotted,
        pending,
        rejected,
        totalProfit,
        totalReturn,
        totalOutstanding,
      };
    });
  }, [ipoDetails, investorRecords]);

  const investorTypeSplit = useMemo(() => {
    const groups = {
      Me: { count: 0, invested: 0, profit: 0, partnerShare: 0, returnTotal: 0, outstanding: 0 },
      Other: { count: 0, invested: 0, profit: 0, partnerShare: 0, returnTotal: 0, outstanding: 0 },
    };

    for (const rec of investorRecords) {
      const bucket = groups[rec.investorType];
      const m = calculateRecordMetrics(rec, ipoDetails);
      bucket.count++;
      if (m.ipo) bucket.invested += m.ipo.totalInvestment;
      if (m.totalProfit !== null) bucket.profit += m.totalProfit;
      if (typeof m.partnership50 === 'number') bucket.partnerShare += m.partnership50;
      if (m.returnTotalAmount !== null) bucket.returnTotal += m.returnTotalAmount;
      if (m.outstandingBalance !== null) bucket.outstanding += m.outstandingBalance;
    }

    return groups;
  }, [investorRecords, ipoDetails]);

  const pendingSettlements = useMemo(() => {
    return investorRecords
      .map((rec) => ({
        record: rec,
        metrics: calculateRecordMetrics(rec, ipoDetails),
      }))
      .filter(
        ({ record, metrics }) =>
          record.getMoney === 'Pending' &&
          record.ipoStatus !== 'Pending' &&
          metrics.outstandingBalance !== null &&
          metrics.outstandingBalance > 0
      );
  }, [investorRecords, ipoDetails]);

  return (
    <div className="space-y-6">
      <PortfolioStrip summary={summary} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Pending GET Money Settlements */}
        <section className="lg:col-span-7 bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[var(--app-border)]">
            <div>
              <h2 className="text-sm font-semibold text-[var(--app-text)]">
                Pending Settlements (GET Money)
              </h2>
              <p className="text-xs text-[var(--app-text-muted)] mt-0.5">
                Allotted or rejected entries awaiting return settlement
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('records')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--app-accent-text)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Investor Records
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {pendingSettlements.length === 0 ? (
            <div className="py-10 px-5 text-center text-xs text-[var(--app-text-muted)]">
              No pending GET Money settlements right now.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs text-left">
                <thead>
                  <tr className="border-b border-[var(--app-border)] bg-[var(--app-surface-muted)] text-[var(--app-text-muted)]">
                    <th className="px-4 py-2.5 font-semibold">Person</th>
                    <th className="px-4 py-2.5 font-semibold">IPO Name</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                    <th className="px-4 py-2.5 font-semibold text-right">
                      Outstanding
                    </th>
                    <th className="px-4 py-2.5 font-semibold text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--app-border)]">
                  {pendingSettlements.map(({ record, metrics }) => (
                    <tr
                      key={record.id}
                      className="hover:bg-[var(--app-surface-muted)]/60"
                    >
                      <td className="px-4 py-2.5 font-medium text-[var(--app-text)]">
                        {record.person || 'Unnamed'}
                        <span className="ml-1.5 text-[var(--app-text-muted)] font-normal">
                          · {record.investorType}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-[var(--app-text)]">
                        {record.ipoName}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--app-text-muted)]">
                        {record.ipoStatus}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-400">
                        {formatINR(metrics.outstandingBalance)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onMarkGetMoneyDone(record.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--app-accent-text)] bg-[var(--app-accent-soft)] border border-[var(--app-accent-soft-border)] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Mark Done
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Me vs Other Split */}
        <section className="lg:col-span-5 bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--app-border)]">
            <h2 className="text-sm font-semibold text-[var(--app-text)]">
              Investor Type Breakdown
            </h2>
            <p className="text-xs text-[var(--app-text-muted)] mt-0.5">
              100% profit for Me vs. 50% partnership for Other
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--app-border)] bg-[var(--app-surface-muted)] text-[var(--app-text-muted)]">
                  <th className="px-4 py-2.5 font-semibold">Metric</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Me</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Other</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--app-border)]">
                <tr>
                  <td className="px-4 py-2.5 text-[var(--app-text-muted)]">Records</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--app-text)]">
                    {investorTypeSplit.Me.count}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--app-text)]">
                    {investorTypeSplit.Other.count}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[var(--app-text-muted)]">
                    Capital Applied
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--app-text)]">
                    {formatINR(investorTypeSplit.Me.invested) || '₹0'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--app-text)]">
                    {formatINR(investorTypeSplit.Other.invested) || '₹0'}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[var(--app-text-muted)]">
                    Total Profit
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatINR(investorTypeSplit.Me.profit) || '₹0'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatINR(investorTypeSplit.Other.profit) || '₹0'}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[var(--app-text-muted)]">
                    50% Partnership
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--app-text-muted)]">
                    -
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--app-text)]">
                    {formatINR(investorTypeSplit.Other.partnerShare) || '₹0'}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-[var(--app-text)]">
                    Return Total
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums font-semibold text-[var(--app-text)]">
                    {formatINR(investorTypeSplit.Me.returnTotal) || '₹0'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums font-semibold text-[var(--app-text)]">
                    {formatINR(investorTypeSplit.Other.returnTotal) || '₹0'}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-[var(--app-text)]">
                    Outstanding
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-400">
                    {formatINR(investorTypeSplit.Me.outstanding) || '₹0'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-400">
                    {formatINR(investorTypeSplit.Other.outstanding) || '₹0'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Per-IPO Summary Table */}
      <section className="bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[var(--app-border)]">
          <div>
            <h2 className="text-sm font-semibold text-[var(--app-text)]">
              IPO-Wise Summary
            </h2>
            <p className="text-xs text-[var(--app-text-muted)] mt-0.5">
              Aggregated investor rows, allotment status, profit, and outstanding balance per IPO
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('ipos')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--app-accent-text)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Manage IPO Details
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {ipoBreakdown.length === 0 ? (
          <div className="py-10 px-5 text-center text-xs text-[var(--app-text-muted)]">
            No IPO entries found. Add IPOs in the IPO Details tab.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--app-border)] bg-[var(--app-surface-muted)] text-[var(--app-text-muted)]">
                  <th className="px-4 py-2.5 font-semibold">IPO Name</th>
                  <th className="px-4 py-2.5 font-semibold text-right">
                    Issue / Lot
                  </th>
                  <th className="px-4 py-2.5 font-semibold text-right">Lots</th>
                  <th className="px-4 py-2.5 font-semibold text-right">
                    Investor Rows
                  </th>
                  <th className="px-4 py-2.5 font-semibold">Status Split</th>
                  <th className="px-4 py-2.5 font-semibold text-right">
                    Total Profit
                  </th>
                  <th className="px-4 py-2.5 font-semibold text-right">
                    Return Total
                  </th>
                  <th className="px-4 py-2.5 font-semibold text-right">
                    Outstanding
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--app-border)]">
                {ipoBreakdown.map((row) => (
                  <tr
                    key={row.ipo.id}
                    className="hover:bg-[var(--app-surface-muted)]/60"
                  >
                    <td className="px-4 py-2.5 font-medium text-[var(--app-text)]">
                      {row.ipo.ipoName}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--app-text)]">
                      {formatINR(row.ipo.issuePricePerLot)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--app-text)]">
                      {row.ipo.lotsCount}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--app-text)]">
                      {row.recordCount}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--app-text-muted)] whitespace-nowrap">
                      {row.allotted} allotted · {row.pending} pending ·{' '}
                      {row.rejected} rejected
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-mono tabular-nums font-medium ${
                        row.totalProfit > 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : row.totalProfit < 0
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-[var(--app-text)]'
                      }`}
                    >
                      {formatINR(row.totalProfit) || '₹0'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums font-medium text-[var(--app-text)]">
                      {formatINR(row.totalReturn) || '₹0'}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-mono tabular-nums font-semibold ${
                        row.totalOutstanding > 0
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {formatINR(row.totalOutstanding) || '₹0'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
