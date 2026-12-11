import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { IPOStatus, MoneyStatus } from '../types/ipo';
import { calculateRecordMetrics, formatINR } from '../utils/calculations';

export function CalculationLogicView() {
  const [issuePrice, setIssuePrice] = useState(15000);
  const [sellPrice, setSellPrice] = useState(18000);
  const [lotsCount, setLotsCount] = useState(2);
  const [ipoStatus, setIpoStatus] = useState<IPOStatus>('Allotted');
  const [getMoney, setGetMoney] = useState<MoneyStatus>('Pending');

  const totalInvestment = issuePrice * lotsCount;

  const mockIpo = [
    {
      id: 'sim_ipo',
      ipoName: 'Sample IPO',
      totalInvestment,
      lotsCount,
      issuePricePerLot: issuePrice,
      allotmentDate: '',
      listingDate: '',
      notes: '',
    },
  ];

  const otherMetrics = calculateRecordMetrics(
    {
      id: 'sim_other',
      investorType: 'Other',
      ipoName: 'Sample IPO',
      person: 'Partner',
      postMoney: 'Done',
      getMoney,
      ipoStatus,
      sellPricePerLot: sellPrice,
      notes: '',
    },
    mockIpo
  );

  const meMetrics = calculateRecordMetrics(
    {
      id: 'sim_me',
      investorType: 'Me',
      ipoName: 'Sample IPO',
      person: 'Self',
      postMoney: 'Done',
      getMoney,
      ipoStatus,
      sellPricePerLot: sellPrice,
      notes: '',
    },
    mockIpo
  );

  const resetExample = () => {
    setIssuePrice(15000);
    setSellPrice(18000);
    setLotsCount(2);
    setIpoStatus('Allotted');
    setGetMoney('Pending');
  };

  const displayCell = (val: number | '-' | null) => {
    if (val === null) return <span className="text-[var(--app-text-muted)]">Blank</span>;
    if (val === '-') return '-';
    return formatINR(val);
  };

  return (
    <div className="space-y-6">
      <section className="bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 border-b border-[var(--app-border)]">
          <div>
            <h2 className="text-base font-semibold text-[var(--app-text)]">
              Calculation Logic Simulator
            </h2>
            <p className="text-xs text-[var(--app-text-muted)] mt-0.5">
              Test how Issue Price, Sell Price, Lots Count, IPO Status, and GET Money affect Me vs Other returns.
            </p>
          </div>
          <button
            type="button"
            onClick={resetExample}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--app-text)] bg-[var(--app-surface-muted)] hover:opacity-80 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset to ₹15,000 / ₹18,000 Example
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--app-border)]">
          <div className="lg:col-span-5 p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-[var(--app-text-muted)]">
                  Issue Price / Lot (₹)
                </span>
                <input
                  type="number"
                  min={0}
                  value={issuePrice}
                  onChange={(e) => setIssuePrice(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums bg-[var(--app-surface-muted)] border border-[var(--app-border)] rounded-md text-[var(--app-text)] focus:outline-none focus:border-[var(--app-accent)]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[var(--app-text-muted)]">
                  Sell Price / Lot (₹)
                </span>
                <input
                  type="number"
                  min={0}
                  value={sellPrice}
                  onChange={(e) => setSellPrice(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums bg-[var(--app-surface-muted)] border border-[var(--app-border)] rounded-md text-[var(--app-text)] focus:outline-none focus:border-[var(--app-accent)]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[var(--app-text-muted)]">
                  Lots Count
                </span>
                <input
                  type="number"
                  min={1}
                  value={lotsCount}
                  onChange={(e) => setLotsCount(Math.max(1, Number(e.target.value) || 1))}
                  className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums bg-[var(--app-surface-muted)] border border-[var(--app-border)] rounded-md text-[var(--app-text)] focus:outline-none focus:border-[var(--app-accent)]"
                />
              </label>

              <div>
                <span className="text-xs font-medium text-[var(--app-text-muted)]">
                  Total Investment
                </span>
                <div className="mt-1 px-3 py-2 text-sm font-mono tabular-nums font-semibold bg-[var(--app-surface-muted)] border border-[var(--app-border)] rounded-md text-[var(--app-text)]">
                  {formatINR(totalInvestment)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <span className="text-xs font-medium text-[var(--app-text-muted)] block mb-1.5">
                  IPO Status
                </span>
                <div className="inline-flex w-full p-0.5 bg-[var(--app-surface-muted)] border border-[var(--app-border)] rounded-md">
                  {(['Pending', 'Allotted', 'Rejected'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setIpoStatus(status)}
                      className={`flex-1 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        ipoStatus === status
                          ? 'bg-[var(--app-surface)] text-[var(--app-text)] shadow-xs'
                          : 'text-[var(--app-text-muted)] hover:text-[var(--app-text)]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-xs font-medium text-[var(--app-text-muted)] block mb-1.5">
                  GET Money
                </span>
                <div className="inline-flex w-full p-0.5 bg-[var(--app-surface-muted)] border border-[var(--app-border)] rounded-md">
                  {(['Pending', 'Done'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setGetMoney(status)}
                      className={`flex-1 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        getMoney === status
                          ? 'bg-[var(--app-surface)] text-[var(--app-text)] shadow-xs'
                          : 'text-[var(--app-text-muted)] hover:text-[var(--app-text)]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--app-border)] bg-[var(--app-surface-muted)] text-xs text-[var(--app-text-muted)]">
                  <th className="px-5 py-3 text-left font-semibold">Calculated Field</th>
                  <th className="px-5 py-3 text-right font-semibold">Other (50% Share)</th>
                  <th className="px-5 py-3 text-right font-semibold">Me (100% Profit)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--app-border)]">
                <tr>
                  <td className="px-5 py-3 text-[var(--app-text)]">
                    Buy/Sell Diff / Lot
                    <span className="block text-xs text-[var(--app-text-muted)]">
                      Sell Price − Issue Price per Lot
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-[var(--app-text)]">
                    {displayCell(otherMetrics.buySellDiffPerLot)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-[var(--app-text)]">
                    {displayCell(meMetrics.buySellDiffPerLot)}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-3 text-[var(--app-text)]">
                    Total Profit
                    <span className="block text-xs text-[var(--app-text-muted)]">
                      Difference × Lots Count
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums font-medium text-emerald-700 dark:text-emerald-400">
                    {displayCell(otherMetrics.totalProfit)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums font-medium text-emerald-700 dark:text-emerald-400">
                    {displayCell(meMetrics.totalProfit)}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-3 text-[var(--app-text)]">
                    50% Partnership
                    <span className="block text-xs text-[var(--app-text-muted)]">
                      Other = 50% of profit · Me = dash
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-[var(--app-text)]">
                    {displayCell(otherMetrics.partnership50)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-[var(--app-text)]">
                    {displayCell(meMetrics.partnership50)}
                  </td>
                </tr>
                <tr className="bg-[var(--app-formula-cell)]">
                  <td className="px-5 py-3 font-semibold text-[var(--app-text)]">
                    Return Total Amount
                    <span className="block text-xs font-normal text-[var(--app-text-muted)]">
                      Total Investment + applicable profit
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums font-semibold text-[var(--app-text)]">
                    {displayCell(otherMetrics.returnTotalAmount)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums font-semibold text-[var(--app-text)]">
                    {displayCell(meMetrics.returnTotalAmount)}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-medium text-[var(--app-text)]">
                    Outstanding Balance
                    <span className="block text-xs font-normal text-[var(--app-text-muted)]">
                      Return Total Amount if GET Money is Pending · ₹0 if Done
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-400">
                    {displayCell(otherMetrics.outstandingBalance)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-400">
                    {displayCell(meMetrics.outstandingBalance)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg p-5">
          <h3 className="text-sm font-semibold text-[var(--app-text)]">IPO Status Rules</h3>
          <dl className="mt-3 space-y-2.5 text-xs">
            <div>
              <dt className="font-semibold text-amber-700 dark:text-amber-400">
                Pending (Default)
              </dt>
              <dd className="text-[var(--app-text-muted)] mt-0.5">
                Profit and return fields remain blank until allotment is decided.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-emerald-700 dark:text-emerald-400">
                Allotted
              </dt>
              <dd className="text-[var(--app-text-muted)] mt-0.5">
                Calculates Buy/Sell Diff, Total Profit, 50% Partnership, and Return Total Amount.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-red-700 dark:text-red-400">
                Rejected
              </dt>
              <dd className="text-[var(--app-text-muted)] mt-0.5">
                Profit is zero; returns original Total Investment from IPO Details.
              </dd>
            </div>
          </dl>
        </div>

        <div className="bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg p-5">
          <h3 className="text-sm font-semibold text-[var(--app-text)]">
            Investor Type Rules
          </h3>
          <dl className="mt-3 space-y-2.5 text-xs">
            <div>
              <dt className="font-semibold text-[var(--app-text)]">Other (Default)</dt>
              <dd className="text-[var(--app-text-muted)] mt-0.5">
                You share 50% of profit with the investor. Return Total Amount equals Total Investment + 50% of profit.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--app-text)]">Me</dt>
              <dd className="text-[var(--app-text-muted)] mt-0.5">
                You receive 100% of profit. The 50% Partnership column displays a dash (-).
              </dd>
            </div>
          </dl>
        </div>

        <div className="bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg p-5">
          <h3 className="text-sm font-semibold text-[var(--app-text)]">
            Money Status Rules
          </h3>
          <dl className="mt-3 space-y-2.5 text-xs">
            <div>
              <dt className="font-semibold text-[var(--app-text)]">POST Money</dt>
              <dd className="text-[var(--app-text-muted)] mt-0.5">
                Done means investment funds have been sent; Pending means transfer is awaited.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--app-text)]">GET Money</dt>
              <dd className="text-[var(--app-text-muted)] mt-0.5">
                Pending keeps Return Total Amount in Outstanding Balance. Done sets Outstanding Balance to ₹0. Tracks Pending/Done only, not partial payments.
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
}
