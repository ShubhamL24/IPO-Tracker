import { PortfolioSummary } from '../types/ipo';
import { formatINR } from '../utils/calculations';

interface PortfolioStripProps {
  summary: PortfolioSummary;
}

export function PortfolioStrip({ summary }: PortfolioStripProps) {
  const items = [
    {
      label: 'Total Investment',
      value: formatINR(summary.totalInvested),
      subtext: `${summary.totalRecords} investor ${summary.totalRecords === 1 ? 'record' : 'records'}`,
      tone: 'text-[var(--app-text)]',
    },
    {
      label: 'Realized Profit',
      value: formatINR(summary.totalRealizedProfit),
      subtext: `${summary.allottedCount} allotted · ${summary.pendingCount} pending · ${summary.rejectedCount} rejected`,
      tone:
        summary.totalRealizedProfit > 0
          ? 'text-emerald-700 dark:text-emerald-400'
          : summary.totalRealizedProfit < 0
            ? 'text-red-600 dark:text-red-400'
            : 'text-[var(--app-text)]',
    },
    {
      label: '50% Partner Share',
      value: formatINR(summary.totalPartnershipShare),
      subtext: 'Applies to Other investor rows',
      tone: 'text-[var(--app-text)]',
    },
    {
      label: 'Return Total Amount',
      value: formatINR(summary.totalReturnAmount),
      subtext: `${formatINR(summary.totalCollectedAmount) || '₹0'} received`,
      tone: 'text-[var(--app-text)]',
    },
    {
      label: 'Outstanding Balance',
      value: formatINR(summary.totalOutstandingBalance),
      subtext:
        summary.totalOutstandingBalance === 0
          ? 'All settled'
          : 'Awaiting GET Money completion',
      tone:
        summary.totalOutstandingBalance > 0
          ? 'text-amber-700 dark:text-amber-400'
          : 'text-emerald-700 dark:text-emerald-400',
    },
  ];

  return (
    <section
      aria-label="Portfolio Summary"
      className="bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg overflow-hidden"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[var(--app-border)]">
        {items.map((item) => (
          <div key={item.label} className="px-5 py-4">
            <div className="text-xs font-medium text-[var(--app-text-muted)]">
              {item.label}
            </div>
            <div
              className={`mt-1 text-xl font-semibold font-mono tabular-nums tracking-tight ${item.tone}`}
            >
              {item.value || '₹0'}
            </div>
            <div className="mt-1 text-xs text-[var(--app-text-muted)] truncate">
              {item.subtext}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
