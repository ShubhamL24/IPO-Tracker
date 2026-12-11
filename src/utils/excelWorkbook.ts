import ExcelJS from 'exceljs';
import {
  IPODetail,
  IPOStatus,
  InvestorRecord,
  InvestorType,
  MoneyStatus,
} from '../types/ipo';
import {
  calculatePortfolioSummary,
  calculateRecordMetrics,
  generateId,
} from './calculations';

import { AppTheme } from './backupStorage';

export interface ExportOptions {
  extraTemplateRows?: number;
  filename?: string;
  theme?: AppTheme;
  backupLabel?: string;
}

const INR_FORMAT = '"₹"#,##0;-"₹"#,##0;"₹0"';
const DATE_FORMAT = 'dd-mmm-yyyy';

interface ExcelThemePalette {
  name: string;
  headerPrimary: string;
  headerFormula: string;
  sectionFill: string;
  zebraFill: string;
  formulaCellFill: string;
  formulaFont: string;
  border: string;
}

const EXCEL_THEME_PALETTES: Record<AppTheme, ExcelThemePalette> = {
  slate: {
    name: 'Crisp Slate',
    headerPrimary: 'FF0F172A',
    headerFormula: 'FF065F46',
    sectionFill: 'FFF1F5F9',
    zebraFill: 'FFF8FAFC',
    formulaCellFill: 'FFF0FDF4',
    formulaFont: 'FF064E3B',
    border: 'FFE2E8F0',
  },
  ivory: {
    name: 'Warm Ivory',
    headerPrimary: 'FF292524',
    headerFormula: 'FF115E59',
    sectionFill: 'FFF5F2EC',
    zebraFill: 'FFFAF8F5',
    formulaCellFill: 'FFF0FDFA',
    formulaFont: 'FF134E4A',
    border: 'FFE5DFD5',
  },
  cobalt: {
    name: 'Sapphire',
    headerPrimary: 'FF1E293B',
    headerFormula: 'FF1E40AF',
    sectionFill: 'FFEAF0F8',
    zebraFill: 'FFF4F7FB',
    formulaCellFill: 'FFEFF6FF',
    formulaFont: 'FF1E3A8A',
    border: 'FFD7E1EE',
  },
  mint: {
    name: 'Mint Reserve',
    headerPrimary: 'FF143322',
    headerFormula: 'FF166534',
    sectionFill: 'FFE8F3EB',
    zebraFill: 'FFF4F9F5',
    formulaCellFill: 'FFF0FDF4',
    formulaFont: 'FF14532D',
    border: 'FFD4E6D9',
  },
  rosewood: {
    name: 'Rosewood',
    headerPrimary: 'FF31141C',
    headerFormula: 'FF881337',
    sectionFill: 'FFF5EBEB',
    zebraFill: 'FFFBF7F7',
    formulaCellFill: 'FFFFF1F2',
    formulaFont: 'FF881337',
    border: 'FFEADADA',
  },
  amber: {
    name: 'Saffron Gold',
    headerPrimary: 'FF2D2010',
    headerFormula: 'FF92400E',
    sectionFill: 'FFF5F0E4',
    zebraFill: 'FFFBF9F4',
    formulaCellFill: 'FFFFFBEB',
    formulaFont: 'FF78350F',
    border: 'FFE8DEC8',
  },
  violet: {
    name: 'Royal Indigo',
    headerPrimary: 'FF1E1B4B',
    headerFormula: 'FF3730A3',
    sectionFill: 'FFECEFF9',
    zebraFill: 'FFF6F7FC',
    formulaCellFill: 'FFEEF2FF',
    formulaFont: 'FF312E81',
    border: 'FFDBE0F2',
  },
  midnight: {
    name: 'Midnight Dark',
    headerPrimary: 'FF0B1120',
    headerFormula: 'FF047857',
    sectionFill: 'FFE2E8F0',
    zebraFill: 'FFF8FAFC',
    formulaCellFill: 'FFECFDF5',
    formulaFont: 'FF065F46',
    border: 'FFCBD5E1',
  },
  graphite: {
    name: 'Graphite Dark',
    headerPrimary: 'FF111216',
    headerFormula: 'FF0369A1',
    sectionFill: 'FFE5E7EB',
    zebraFill: 'FFF9FAFB',
    formulaCellFill: 'FFF0F9FF',
    formulaFont: 'FF075985',
    border: 'FFD1D5DB',
  },
  forest: {
    name: 'Evergreen Dark',
    headerPrimary: 'FF071410',
    headerFormula: 'FF065F46',
    sectionFill: 'FFE6F2EC',
    zebraFill: 'FFF4FBF7',
    formulaCellFill: 'FFECFDF5',
    formulaFont: 'FF064E3B',
    border: 'FFCDE2D6',
  },
};

function parseDateValue(dateStr: string): Date | string {
  if (!dateStr) return '';
  const parts = dateStr.split('-').map(Number);
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  }
  return dateStr;
}

function formatDateToISO(val: unknown): string {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const year = val.getUTCFullYear();
    const month = String(val.getUTCMonth() + 1).padStart(2, '0');
    const day = String(val.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  if (typeof val === 'string') {
    return val.trim();
  }
  return '';
}

function extractCellPrimitive(cell: ExcelJS.Cell): unknown {
  const val = cell.value;
  if (val === null || val === undefined) return null;
  if (typeof val === 'object' && 'result' in val) {
    return (val as { result?: unknown }).result ?? null;
  }
  if (typeof val === 'object' && 'text' in val) {
    return (val as { text?: string }).text ?? '';
  }
  return val;
}

export async function buildIpoWorkbookBuffer(
  ipoDetails: IPODetail[],
  investorRecords: InvestorRecord[],
  options: ExportOptions = {}
): Promise<Uint8Array> {
  const extraTemplateRows = options.extraTemplateRows ?? 25;
  const palette = EXCEL_THEME_PALETTES[options.theme ?? 'slate'];
  const HEADER_FILL_PRIMARY: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: palette.headerPrimary },
  };
  const HEADER_FILL_FORMULA: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: palette.headerFormula },
  };
  const SECTION_FILL: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: palette.sectionFill },
  };
  const ZEBRA_FILL: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: palette.zebraFill },
  };
  const FORMULA_CELL_FILL: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: palette.formulaCellFill },
  };
  const THIN_BORDER: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: palette.border } },
    left: { style: 'thin', color: { argb: palette.border } },
    bottom: { style: 'thin', color: { argb: palette.border } },
    right: { style: 'thin', color: { argb: palette.border } },
  };

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'IPO Ledger';
  workbook.created = new Date();
  workbook.calcProperties.fullCalcOnLoad = true;

  // =========================================================================
  // SHEET 1: IPO Details
  // =========================================================================
  const ipoSheet = workbook.addWorksheet('IPO Details', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  ipoSheet.columns = [
    { header: 'IPO Name', key: 'ipoName', width: 28 },
    { header: 'Total Investment', key: 'totalInvestment', width: 20 },
    { header: 'Lots Count', key: 'lotsCount', width: 14 },
    { header: 'Issue Price / Lot', key: 'issuePricePerLot', width: 20 },
    { header: 'Allotment Date', key: 'allotmentDate', width: 17 },
    { header: 'Listing Date', key: 'listingDate', width: 17 },
    { header: 'Notes', key: 'notes', width: 42 },
  ];

  const ipoHeaderRow = ipoSheet.getRow(1);
  ipoHeaderRow.height = 28;
  ipoHeaderRow.eachCell((cell) => {
    cell.fill = HEADER_FILL_PRIMARY;
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    cell.border = THIN_BORDER;
  });
  ipoHeaderRow.getCell(2).alignment = { vertical: 'middle', horizontal: 'right' };
  ipoHeaderRow.getCell(3).alignment = { vertical: 'middle', horizontal: 'right' };
  ipoHeaderRow.getCell(4).alignment = { vertical: 'middle', horizontal: 'right' };

  ipoSheet.autoFilter = 'A1:G1';

  const totalIpoRows = Math.max(ipoDetails.length + extraTemplateRows, 20);
  for (let i = 0; i < totalIpoRows; i++) {
    const rowNum = i + 2;
    const item = ipoDetails[i];
    const row = ipoSheet.getRow(rowNum);
    row.height = 22;

    if (item) {
      row.getCell(1).value = item.ipoName;
      row.getCell(2).value = item.totalInvestment;
      row.getCell(3).value = item.lotsCount;
      row.getCell(4).value = item.issuePricePerLot;
      row.getCell(5).value = parseDateValue(item.allotmentDate);
      row.getCell(6).value = parseDateValue(item.listingDate);
      row.getCell(7).value = item.notes || '';
    }

    row.getCell(2).numFmt = INR_FORMAT;
    row.getCell(3).numFmt = '#,##0';
    row.getCell(4).numFmt = INR_FORMAT;
    row.getCell(5).numFmt = DATE_FORMAT;
    row.getCell(6).numFmt = DATE_FORMAT;

    for (let col = 1; col <= 7; col++) {
      const cell = row.getCell(col);
      cell.font = { name: 'Calibri', size: 10.5, color: { argb: 'FF0F172A' } };
      cell.border = THIN_BORDER;
      if (i % 2 === 1) {
        cell.fill = ZEBRA_FILL;
      }
      if (col === 2 || col === 3 || col === 4) {
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
      } else if (col === 5 || col === 6) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else if (col === 7) {
        cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      }
    }
  }

  // =========================================================================
  // SHEET 2: Investor Records
  // =========================================================================
  const recordsSheet = workbook.addWorksheet('Investor Records', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  recordsSheet.columns = [
    { header: 'Investor Type', key: 'investorType', width: 10 },
    { header: 'IPO Name', key: 'ipoName', width: 28 },
    { header: 'Person', key: 'person', width: 22 },
    { header: 'POST Money', key: 'postMoney', width: 14 },
    { header: 'GET Money', key: 'getMoney', width: 14 },
    { header: 'IPO Status', key: 'ipoStatus', width: 14 },
    { header: 'Sell Price / Lot', key: 'sellPricePerLot', width: 18 },
    { header: 'Buy/Sell Diff / Lot', key: 'buySellDiffPerLot', width: 20 },
    { header: 'Total Profit', key: 'totalProfit', width: 18 },
    { header: '50% Partnership', key: 'partnership50', width: 18 },
    { header: 'Return Total Amount', key: 'returnTotalAmount', width: 22 },
    { header: 'Outstanding Balance', key: 'outstandingBalance', width: 22 },
    { header: 'Notes', key: 'notes', width: 38 },
  ];

  const recordsHeaderRow = recordsSheet.getRow(1);
  recordsHeaderRow.height = 28;
  recordsHeaderRow.eachCell((cell, colNumber) => {
    const isFormulaCol = colNumber >= 8 && colNumber <= 12;
    cell.fill = isFormulaCol ? HEADER_FILL_FORMULA : HEADER_FILL_PRIMARY;
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.border = THIN_BORDER;
    cell.alignment = {
      vertical: 'middle',
      horizontal: colNumber >= 7 && colNumber <= 12 ? 'right' : 'left',
    };
  });

  recordsSheet.autoFilter = 'A1:M1';

  const totalRecordRows = Math.max(investorRecords.length + extraTemplateRows, 25);

  for (let i = 0; i < totalRecordRows; i++) {
    const rowNum = i + 2;
    const record = investorRecords[i];
    const row = recordsSheet.getRow(rowNum);
    row.height = 22;

    if (record) {
      row.getCell(1).value = record.investorType;
      row.getCell(2).value = record.ipoName;
      row.getCell(3).value = record.person;
      row.getCell(4).value = record.postMoney;
      row.getCell(5).value = record.getMoney;
      row.getCell(6).value = record.ipoStatus;
      row.getCell(7).value =
        record.sellPricePerLot !== null && !Number.isNaN(record.sellPricePerLot)
          ? record.sellPricePerLot
          : null;
      row.getCell(13).value = record.notes || '';
    }

    const metrics = record ? calculateRecordMetrics(record, ipoDetails) : null;

    // Formula H: Buy/Sell Diff / Lot
    row.getCell(8).value = {
      formula: `IF(OR(B${rowNum}="",F${rowNum}="Pending"),"",IF(F${rowNum}="Rejected",0,IF(ISNUMBER(G${rowNum}),G${rowNum}-INDEX('IPO Details'!$D$2:$D$200,MATCH(B${rowNum},'IPO Details'!$A$2:$A$200,0)),"")))`,
      result: metrics?.buySellDiffPerLot ?? '',
    };

    // Formula I: Total Profit
    row.getCell(9).value = {
      formula: `IF(OR(B${rowNum}="",F${rowNum}="Pending"),"",IF(F${rowNum}="Rejected",0,IF(ISNUMBER(H${rowNum}),H${rowNum}*INDEX('IPO Details'!$C$2:$C$200,MATCH(B${rowNum},'IPO Details'!$A$2:$A$200,0)),"")))`,
      result: metrics?.totalProfit ?? '',
    };

    // Formula J: 50% Partnership
    row.getCell(10).value = {
      formula: `IF(OR(B${rowNum}="",F${rowNum}="Pending"),"",IF(A${rowNum}="Me","-",IF(F${rowNum}="Rejected",0,IF(ISNUMBER(I${rowNum}),I${rowNum}*0.5,""))))`,
      result: metrics?.partnership50 ?? '',
    };

    // Formula K: Return Total Amount
    row.getCell(11).value = {
      formula: `IF(OR(B${rowNum}="",F${rowNum}="Pending"),"",IF(F${rowNum}="Rejected",INDEX('IPO Details'!$B$2:$B$200,MATCH(B${rowNum},'IPO Details'!$A$2:$A$200,0)),IF(ISNUMBER(I${rowNum}),INDEX('IPO Details'!$B$2:$B$200,MATCH(B${rowNum},'IPO Details'!$A$2:$A$200,0))+IF(A${rowNum}="Other",J${rowNum},I${rowNum}),"")))`,
      result: metrics?.returnTotalAmount ?? '',
    };

    // Formula L: Outstanding Balance
    row.getCell(12).value = {
      formula: `IF(OR(B${rowNum}="",F${rowNum}="Pending",K${rowNum}=""),"",IF(E${rowNum}="Done",0,K${rowNum}))`,
      result: metrics?.outstandingBalance ?? '',
    };

    // Dropdown Data Validations
    row.getCell(1).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ['"Me,Other"'],
      showErrorMessage: true,
      errorTitle: 'Invalid Investor Type',
      error: 'Please choose Me or Other.',
    };
    row.getCell(2).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ["='IPO Details'!$A$2:$A$200"],
      showErrorMessage: true,
      errorTitle: 'IPO Not Found',
      error: 'Please select an IPO from the IPO Details sheet.',
    };
    row.getCell(4).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ['"Pending,Done"'],
      showErrorMessage: true,
      errorTitle: 'Invalid Status',
      error: 'Please choose Pending or Done.',
    };
    row.getCell(5).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ['"Pending,Done"'],
      showErrorMessage: true,
      errorTitle: 'Invalid Status',
      error: 'Please choose Pending or Done.',
    };
    row.getCell(6).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ['"Pending,Allotted,Rejected"'],
      showErrorMessage: true,
      errorTitle: 'Invalid IPO Status',
      error: 'Please choose Pending, Allotted, or Rejected.',
    };

    for (let col = 1; col <= 13; col++) {
      const cell = row.getCell(col);
      const isFormulaCol = col >= 8 && col <= 12;
      const isInvestorTypeCol = col === 1 && Boolean(record);
      const isStatusCol = (col === 4 || col === 5 || col === 6) && Boolean(record);
      const isMe = record?.investorType === 'Me';

      let statusFontArgb: string | null = null;
      let statusFillArgb: string | null = null;
      if (isStatusCol && record) {
        const val =
          col === 4 ? record.postMoney : col === 5 ? record.getMoney : record.ipoStatus;
        if (val === 'Done' || val === 'Allotted') {
          statusFontArgb = 'FF065F46';
          statusFillArgb = 'FFECFDF5';
        } else if (val === 'Rejected') {
          statusFontArgb = 'FF991B1B';
          statusFillArgb = 'FFFEF2F2';
        } else {
          statusFontArgb = 'FF92400E';
          statusFillArgb = 'FFFFFBEB';
        }
      }

      cell.font = {
        name: 'Calibri',
        size: 10.5,
        bold: col === 11 || col === 12 || isInvestorTypeCol || isStatusCol,
        color: {
          argb: isInvestorTypeCol
            ? isMe
              ? 'FF3730A3'
              : 'FF075985'
            : statusFontArgb
              ? statusFontArgb
              : isFormulaCol
                ? palette.formulaFont
                : 'FF0F172A',
        },
      };
      cell.border = THIN_BORDER;
      if (isInvestorTypeCol) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: isMe ? 'FFEEF2FF' : 'FFF0F9FF' },
        };
      } else if (statusFillArgb) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: statusFillArgb },
        };
      } else if (isFormulaCol) {
        cell.fill = FORMULA_CELL_FILL;
      } else if (i % 2 === 1) {
        cell.fill = ZEBRA_FILL;
      }

      if (col >= 7 && col <= 12) {
        cell.numFmt = INR_FORMAT;
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
      } else if (col === 1 || col === 4 || col === 5 || col === 6) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else if (col === 13) {
        cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      }
    }
  }

  // =========================================================================
  // SHEET 3: Calculation Logic
  // =========================================================================
  const logicSheet = workbook.addWorksheet('Calculation Logic');
  logicSheet.columns = [
    { width: 34 },
    { width: 24 },
    { width: 58 },
  ];

  const summary = calculatePortfolioSummary(investorRecords, ipoDetails);

  // Title Banner
  logicSheet.mergeCells('A1:C1');
  const titleCell = logicSheet.getCell('A1');
  titleCell.value = 'IPO Tracker — Portfolio Summary & Calculation Logic';
  titleCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = HEADER_FILL_PRIMARY;
  titleCell.alignment = { vertical: 'middle', horizontal: 'left' };
  logicSheet.getRow(1).height = 30;

  // Section 1: Portfolio Totals (Live Formulas)
  logicSheet.getRow(3).getCell(1).value = 'Portfolio Metric';
  logicSheet.getRow(3).getCell(2).value = 'Value';
  logicSheet.getRow(3).getCell(3).value = 'Formula Basis';
  logicSheet.getRow(3).eachCell((cell) => {
    cell.fill = SECTION_FILL;
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
    cell.border = THIN_BORDER;
  });

  const portfolioRows: Array<{
    label: string;
    formula: string;
    result: number;
    note: string;
    isCurrency: boolean;
  }> = [
    {
      label: 'Total Investor Records',
      formula: `COUNTA('Investor Records'!B2:B200)`,
      result: summary.totalRecords,
      note: 'Count of rows with an IPO selected in Investor Records',
      isCurrency: false,
    },
    {
      label: 'Allotted Records',
      formula: `COUNTIF('Investor Records'!F2:F200,"Allotted")`,
      result: summary.allottedCount,
      note: 'Profit and return calculated using Sell Price / Lot',
      isCurrency: false,
    },
    {
      label: 'Pending Records',
      formula: `COUNTIF('Investor Records'!F2:F200,"Pending")`,
      result: summary.pendingCount,
      note: 'Profit and return remain blank until allotment',
      isCurrency: false,
    },
    {
      label: 'Rejected Records',
      formula: `COUNTIF('Investor Records'!F2:F200,"Rejected")`,
      result: summary.rejectedCount,
      note: 'Profit is zero; original investment is returned',
      isCurrency: false,
    },
    {
      label: 'Total Realized Profit',
      formula: `SUM('Investor Records'!I2:I200)`,
      result: summary.totalRealizedProfit,
      note: 'Sum of Total Profit across all Investor Records',
      isCurrency: true,
    },
    {
      label: 'Total 50% Partnership Share',
      formula: `SUM('Investor Records'!J2:J200)`,
      result: summary.totalPartnershipShare,
      note: 'Sum of 50% Partnership for Other investors',
      isCurrency: true,
    },
    {
      label: 'Total Return Amount',
      formula: `SUM('Investor Records'!K2:K200)`,
      result: summary.totalReturnAmount,
      note: 'Total capital + applicable profit to be returned',
      isCurrency: true,
    },
    {
      label: 'Total Outstanding Balance',
      formula: `SUM('Investor Records'!L2:L200)`,
      result: summary.totalOutstandingBalance,
      note: 'Return Total Amount where GET Money = Pending',
      isCurrency: true,
    },
  ];

  portfolioRows.forEach((item, idx) => {
    const r = 4 + idx;
    const row = logicSheet.getRow(r);
    row.height = 22;
    row.getCell(1).value = item.label;
    row.getCell(2).value = { formula: item.formula, result: item.result };
    row.getCell(3).value = item.note;
    row.getCell(2).numFmt = item.isCurrency ? INR_FORMAT : '#,##0';
    row.getCell(2).alignment = { vertical: 'middle', horizontal: 'right' };
    for (let c = 1; c <= 3; c++) {
      row.getCell(c).border = THIN_BORDER;
      row.getCell(c).font = {
        name: 'Calibri',
        size: 10.5,
        bold: c === 2 && idx >= 4,
        color: { argb: 'FF0F172A' },
      };
    }
  });

  // Section 2: Worked Reference Example (from Prompt Section 3)
  const exHeaderRow = logicSheet.getRow(14);
  exHeaderRow.getCell(1).value = 'Worked Calculation Example';
  exHeaderRow.getCell(2).value = 'Amount';
  exHeaderRow.getCell(3).value = 'Rule / Formula';
  exHeaderRow.eachCell((cell) => {
    cell.fill = SECTION_FILL;
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
    cell.border = THIN_BORDER;
  });

  const exampleInputs: Array<{
    label: string;
    value: number | { formula: string; result: number };
    numFmt: string;
    rule: string;
  }> = [
    { label: 'Issue Price / Lot', value: 15000, numFmt: INR_FORMAT, rule: 'Input from IPO Details' },
    { label: 'Sell Price / Lot', value: 18000, numFmt: INR_FORMAT, rule: 'Manual entry on listing' },
    { label: 'Lots Count', value: 2, numFmt: '#,##0', rule: 'Input from IPO Details' },
    {
      label: 'Total Investment',
      value: { formula: 'B15*B17', result: 30000 },
      numFmt: INR_FORMAT,
      rule: 'Issue Price / Lot × Lots Count',
    },
    {
      label: 'Buy/Sell Diff / Lot',
      value: { formula: 'B16-B15', result: 3000 },
      numFmt: INR_FORMAT,
      rule: 'Sell Price / Lot − Issue Price / Lot',
    },
    {
      label: 'Total Profit',
      value: { formula: 'B19*B17', result: 6000 },
      numFmt: INR_FORMAT,
      rule: 'Buy/Sell Diff / Lot × Lots Count',
    },
    {
      label: '50% Partnership (Other)',
      value: { formula: 'B20*0.5', result: 3000 },
      numFmt: INR_FORMAT,
      rule: '50% of Total Profit (Me = dash "-")',
    },
    {
      label: 'Return Total Amount (Other)',
      value: { formula: 'B18+B21', result: 33000 },
      numFmt: INR_FORMAT,
      rule: 'Total Investment + 50% Partnership',
    },
    {
      label: 'Return Total Amount (Me)',
      value: { formula: 'B18+B20', result: 36000 },
      numFmt: INR_FORMAT,
      rule: 'Total Investment + 100% Total Profit',
    },
  ];

  exampleInputs.forEach((item, idx) => {
    const r = 15 + idx;
    const row = logicSheet.getRow(r);
    row.height = 22;
    row.getCell(1).value = item.label;
    row.getCell(2).value = item.value;
    row.getCell(3).value = item.rule;
    row.getCell(2).numFmt = item.numFmt;
    row.getCell(2).alignment = { vertical: 'middle', horizontal: 'right' };
    for (let c = 1; c <= 3; c++) {
      row.getCell(c).border = THIN_BORDER;
      row.getCell(c).font = { name: 'Calibri', size: 10.5, color: { argb: 'FF0F172A' } };
    }
  });

  // Section 3: Rules Summary
  const rulesHeaderRow = logicSheet.getRow(26);
  rulesHeaderRow.getCell(1).value = 'Rule Category';
  rulesHeaderRow.getCell(2).value = 'Value / Option';
  rulesHeaderRow.getCell(3).value = 'Behavior';
  rulesHeaderRow.eachCell((cell) => {
    cell.fill = SECTION_FILL;
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
    cell.border = THIN_BORDER;
  });

  const rulesList = [
    ['IPO Status', 'Pending', 'Profit and return remain blank.'],
    ['IPO Status', 'Allotted', 'Calculate profit and return based on Sell Price / Lot.'],
    ['IPO Status', 'Rejected', 'Profit is zero; return original investment.'],
    ['Investor Type', 'Me', 'You receive 100% of profit (50% Partnership displays "-").'],
    ['Investor Type', 'Other', 'You share 50% of profit with the investor.'],
    ['POST Money', 'Pending / Done', 'Tracks whether investment money has been sent.'],
    ['GET Money', 'Pending', 'Return Total Amount remains in Outstanding Balance.'],
    ['GET Money', 'Done', 'Money received; Outstanding Balance becomes zero (no partial payments).'],
  ];

  rulesList.forEach((ruleRow, idx) => {
    const r = 27 + idx;
    const row = logicSheet.getRow(r);
    row.height = 21;
    row.getCell(1).value = ruleRow[0];
    row.getCell(2).value = ruleRow[1];
    row.getCell(3).value = ruleRow[2];
    for (let c = 1; c <= 3; c++) {
      row.getCell(c).border = THIN_BORDER;
      row.getCell(c).font = { name: 'Calibri', size: 10.5, color: { argb: 'FF0F172A' } };
    }
  });

  // Section 4: Backup Stamp
  const backupHeaderRow = logicSheet.getRow(37);
  backupHeaderRow.getCell(1).value = 'Backup & Workbook Metadata';
  backupHeaderRow.getCell(2).value = 'Value';
  backupHeaderRow.getCell(3).value = 'Details';
  backupHeaderRow.eachCell((cell) => {
    cell.fill = SECTION_FILL;
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
    cell.border = THIN_BORDER;
  });

  const backupMeta = [
    ['Backup Mode', options.backupLabel ?? 'Standard Export', 'Generated from IPO Ledger'],
    ['Generated At', new Date().toLocaleString(), 'Local timestamp of Excel creation'],
    ['Workbook Theme', palette.name, 'Color palette synced with app theme'],
  ];

  backupMeta.forEach((metaRow, idx) => {
    const r = 38 + idx;
    const row = logicSheet.getRow(r);
    row.height = 21;
    row.getCell(1).value = metaRow[0];
    row.getCell(2).value = metaRow[1];
    row.getCell(3).value = metaRow[2];
    for (let c = 1; c <= 3; c++) {
      row.getCell(c).border = THIN_BORDER;
      row.getCell(c).font = { name: 'Calibri', size: 10.5, color: { argb: 'FF0F172A' } };
    }
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer);
}

export async function downloadIpoWorkbook(
  ipoDetails: IPODetail[],
  investorRecords: InvestorRecord[],
  options: ExportOptions = {}
): Promise<void> {
  const bytes = await buildIpoWorkbookBuffer(ipoDetails, investorRecords, options);
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = options.filename || 'IPO_Tracker_Workbook.xlsx';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export async function importIpoWorkbookFile(file: File): Promise<{
  ipoDetails: IPODetail[];
  investorRecords: InvestorRecord[];
}> {
  const arrayBuffer = await file.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(arrayBuffer);

  const ipoSheet = workbook.getWorksheet('IPO Details');
  const recordsSheet = workbook.getWorksheet('Investor Records');

  if (!ipoSheet || !recordsSheet) {
    throw new Error(
      'Workbook must contain "IPO Details" and "Investor Records" sheets.'
    );
  }

  const parsedIpos: IPODetail[] = [];
  ipoSheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const nameVal = String(extractCellPrimitive(row.getCell(1)) ?? '').trim();
    if (!nameVal) return;

    const totalInv = Number(extractCellPrimitive(row.getCell(2)) ?? 0);
    const lotsCount = Number(extractCellPrimitive(row.getCell(3)) ?? 1);
    const issuePrice = Number(extractCellPrimitive(row.getCell(4)) ?? 0);
    const allotmentDate = formatDateToISO(extractCellPrimitive(row.getCell(5)));
    const listingDate = formatDateToISO(extractCellPrimitive(row.getCell(6)));
    const notes = String(extractCellPrimitive(row.getCell(7)) ?? '').trim();

    parsedIpos.push({
      id: generateId('ipo'),
      ipoName: nameVal,
      totalInvestment: Number.isFinite(totalInv) ? totalInv : 0,
      lotsCount: Number.isFinite(lotsCount) && lotsCount > 0 ? lotsCount : 1,
      issuePricePerLot: Number.isFinite(issuePrice) ? issuePrice : 0,
      allotmentDate,
      listingDate,
      notes,
    });
  });

  const parsedRecords: InvestorRecord[] = [];
  recordsSheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const ipoNameVal = String(extractCellPrimitive(row.getCell(2)) ?? '').trim();
    const personVal = String(extractCellPrimitive(row.getCell(3)) ?? '').trim();
    if (!ipoNameVal && !personVal) return;

    const rawType = String(extractCellPrimitive(row.getCell(1)) ?? 'Other').trim();
    const investorType: InvestorType = rawType === 'Me' ? 'Me' : 'Other';

    const rawPost = String(extractCellPrimitive(row.getCell(4)) ?? 'Pending').trim();
    const postMoney: MoneyStatus = rawPost === 'Done' ? 'Done' : 'Pending';

    const rawGet = String(extractCellPrimitive(row.getCell(5)) ?? 'Pending').trim();
    const getMoney: MoneyStatus = rawGet === 'Done' ? 'Done' : 'Pending';

    const rawStatus = String(extractCellPrimitive(row.getCell(6)) ?? 'Pending').trim();
    const ipoStatus: IPOStatus =
      rawStatus === 'Allotted'
        ? 'Allotted'
        : rawStatus === 'Rejected'
          ? 'Rejected'
          : 'Pending';

    const rawSell = extractCellPrimitive(row.getCell(7));
    const sellNum =
      rawSell !== null && rawSell !== '' && !Number.isNaN(Number(rawSell))
        ? Number(rawSell)
        : null;

    const notes = String(extractCellPrimitive(row.getCell(13)) ?? '').trim();

    parsedRecords.push({
      id: generateId('rec'),
      investorType,
      ipoName: ipoNameVal,
      person: personVal,
      postMoney,
      getMoney,
      ipoStatus,
      sellPricePerLot: sellNum,
      notes,
    });
  });

  return {
    ipoDetails: parsedIpos,
    investorRecords: parsedRecords,
  };
}
