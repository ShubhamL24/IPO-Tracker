export type InvestorType = 'Me' | 'Other';
export type MoneyStatus = 'Pending' | 'Done';
export type IPOStatus = 'Pending' | 'Allotted' | 'Rejected';

export interface IPODetail {
  id: string;
  ipoName: string;
  totalInvestment: number;
  lotsCount: number;
  issuePricePerLot: number;
  allotmentDate: string;
  listingDate: string;
  notes: string;
}

export interface InvestorRecord {
  id: string;
  investorType: InvestorType;
  ipoName: string;
  person: string;
  postMoney: MoneyStatus;
  getMoney: MoneyStatus;
  ipoStatus: IPOStatus;
  sellPricePerLot: number | null;
  notes: string;
}

export interface ComputedInvestorMetrics {
  ipo: IPODetail | undefined;
  buySellDiffPerLot: number | null;
  totalProfit: number | null;
  partnership50: number | '-' | null;
  returnTotalAmount: number | null;
  outstandingBalance: number | null;
}

export interface PortfolioSummary {
  totalRecords: number;
  allottedCount: number;
  pendingCount: number;
  rejectedCount: number;
  totalInvested: number;
  totalRealizedProfit: number;
  totalPartnershipShare: number;
  totalReturnAmount: number;
  totalOutstandingBalance: number;
  totalCollectedAmount: number;
}
