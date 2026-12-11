import {
  ComputedInvestorMetrics,
  IPODetail,
  InvestorRecord,
  PortfolioSummary,
} from '../types/ipo';

export function formatINR(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '';
  }
  const absFormatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
  return value < 0 ? `-₹${absFormatted}` : `₹${absFormatted}`;
}

export function formatNumberIN(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '';
  }
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(value);
}

export function calculateRecordMetrics(
  record: InvestorRecord,
  ipoDetails: IPODetail[]
): ComputedInvestorMetrics {
  const ipo = ipoDetails.find(
    (item) => item.ipoName.trim().toLowerCase() === record.ipoName.trim().toLowerCase()
  );

  if (!ipo || record.ipoStatus === 'Pending') {
    return {
      ipo,
      buySellDiffPerLot: null,
      totalProfit: null,
      partnership50: null,
      returnTotalAmount: null,
      outstandingBalance: null,
    };
  }

  if (record.ipoStatus === 'Rejected') {
    const returnTotalAmount = ipo.totalInvestment;
    const outstandingBalance = record.getMoney === 'Done' ? 0 : returnTotalAmount;

    return {
      ipo,
      buySellDiffPerLot: 0,
      totalProfit: 0,
      partnership50: record.investorType === 'Me' ? '-' : 0,
      returnTotalAmount,
      outstandingBalance,
    };
  }

  // Status === 'Allotted'
  if (record.sellPricePerLot === null || Number.isNaN(record.sellPricePerLot)) {
    return {
      ipo,
      buySellDiffPerLot: null,
      totalProfit: null,
      partnership50: record.investorType === 'Me' ? '-' : null,
      returnTotalAmount: null,
      outstandingBalance: null,
    };
  }

  const buySellDiffPerLot = record.sellPricePerLot - ipo.issuePricePerLot;
  const totalProfit = buySellDiffPerLot * ipo.lotsCount;
  const partnership50: number | '-' =
    record.investorType === 'Me' ? '-' : totalProfit * 0.5;
  const applicableProfit =
    record.investorType === 'Me' ? totalProfit : totalProfit * 0.5;
  const returnTotalAmount = ipo.totalInvestment + applicableProfit;
  const outstandingBalance = record.getMoney === 'Done' ? 0 : returnTotalAmount;

  return {
    ipo,
    buySellDiffPerLot,
    totalProfit,
    partnership50,
    returnTotalAmount,
    outstandingBalance,
  };
}

export function calculatePortfolioSummary(
  records: InvestorRecord[],
  ipoDetails: IPODetail[]
): PortfolioSummary {
  let allottedCount = 0;
  let pendingCount = 0;
  let rejectedCount = 0;
  let totalInvested = 0;
  let totalRealizedProfit = 0;
  let totalPartnershipShare = 0;
  let totalReturnAmount = 0;
  let totalOutstandingBalance = 0;

  for (const record of records) {
    const metrics = calculateRecordMetrics(record, ipoDetails);
    if (record.ipoStatus === 'Allotted') allottedCount++;
    else if (record.ipoStatus === 'Pending') pendingCount++;
    else if (record.ipoStatus === 'Rejected') rejectedCount++;

    if (metrics.ipo) {
      totalInvested += metrics.ipo.totalInvestment;
    }
    if (metrics.totalProfit !== null) {
      totalRealizedProfit += metrics.totalProfit;
    }
    if (typeof metrics.partnership50 === 'number') {
      totalPartnershipShare += metrics.partnership50;
    }
    if (metrics.returnTotalAmount !== null) {
      totalReturnAmount += metrics.returnTotalAmount;
    }
    if (metrics.outstandingBalance !== null) {
      totalOutstandingBalance += metrics.outstandingBalance;
    }
  }

  return {
    totalRecords: records.length,
    allottedCount,
    pendingCount,
    rejectedCount,
    totalInvested,
    totalRealizedProfit,
    totalPartnershipShare,
    totalReturnAmount,
    totalOutstandingBalance,
    totalCollectedAmount: Math.max(0, totalReturnAmount - totalOutstandingBalance),
  };
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}
