import groupTransactionsByDate, {
  GroupedTransactionProps,
} from '@utils/groupTransactionsByDate';
import formatCurrency from '@utils/formatCurrency';
import { isDateInSelectedPeriod } from '@utils/isDateInSelectedPeriod';
import { Quotes } from '@utils/baseCurrency';
import {
  calculateCashFlowTotals,
  getTransactionCashFlowContribution,
} from '@utils/cashFlow';
import { excludeHiddenAccountTransactions } from '@utils/hiddenAccounts';

import { CurrencyCodes } from '@interfaces/currencies';

import Decimal from 'decimal.js';
import { ptBR } from 'date-fns/locale';
import { format, parse, parseISO, isValid } from 'date-fns';

import {
  CashFlowChartData,
  CashFLowData,
  TransactionProps,
} from '@interfaces/transactions';

import darkTheme from '@themes/darkTheme';

type PeriodType = 'weeks' | 'months' | 'years' | 'all';

interface ProcessTransactionsResult {
  cashFlows: CashFLowData[]; // CashFlows by weeks, months, years or all history
  cashFlowChartData: CashFlowChartData[];
  currentCashFlow: string; // Current CashFlow (by selected period), formatted in the base currency
  currentCashFlowValue: number; // Exact raw current CashFlow - never re-parse the formatted string
  groupedTransactions: any[]; // Transactions grouped by day with total of the day, to show on SectionList
}

// Accepts both raw API timestamps (ISO 8601 / Date / epoch) and the
// `dd/MM/yyyy` display strings produced by formatDatePtBr, so callers don't
// need to pre-format `created_at` before calling processTransactions.
const toTransactionDate = (createdAt: unknown): Date => {
  if (createdAt instanceof Date) return createdAt;
  if (typeof createdAt === 'number') return new Date(createdAt);
  const value = String(createdAt);
  const parsedFromIso = parseISO(value);
  return isValid(parsedFromIso)
    ? parsedFromIso
    : parse(value, 'dd/MM/yyyy', new Date());
};

export const processTransactions = (
  transactions: TransactionProps[],
  period: PeriodType,
  selectedDate: Date,
  quotes: Quotes,
  baseCurrencyCode: CurrencyCodes = 'BRL'
): ProcessTransactionsResult => {
  const cashFlowsMap: Record<string, CashFLowData> = {};

  // FUT-01/FUT-02: only realized transactions (created_at <= now) count
  // toward chart flows and the current cash flow total. Future rows stay in
  // groupedTransactions for planning visibility (FUT-03, BC-23 precedent).
  const now = new Date();

  const periodConfig = {
    weeks: {
      // ISO week-year + padded ISO week: lexicographically sortable and
      // parseable back by date-fns (e.g., '2026-33').
      groupKey: (date: Date) => format(date, 'R-II'),
      outputFormat: "'Sem' I '\n' R",
      parseFormat: 'R-II',
    },
    months: {
      groupKey: (date: Date) => format(date, 'yyyy-MM'),
      outputFormat: "MMM '\n' yyyy",
      parseFormat: 'yyyy-MM',
    },
    years: {
      groupKey: (date: Date) => format(date, 'yyyy'),
      outputFormat: 'yyyy',
      parseFormat: 'yyyy',
    },
    all: {
      groupKey: () => 'all',
      outputFormat: 'Todo o \n histórico',
      parseFormat: '',
    },
  };

  const config = periodConfig[period];

  // HIDE-01/HIDE-03: hidden-account rows leave every list and total.
  const visibleTransactions = excludeHiddenAccountTransactions(transactions);

  // Process transactions to chart
  visibleTransactions.forEach((item) => {
    // Ignore transfers
    if (!item.type || item.type.includes('TRANSFER')) return;

    const transactionDate = toTransactionDate(item.transaction_date ?? item.created_at);
    if (!isValid(transactionDate)) return;
    if (transactionDate > now) return;

    const groupKey = config.groupKey(transactionDate);

    const contribution = getTransactionCashFlowContribution(
      item,
      baseCurrencyCode,
      quotes
    );
    if (contribution === null) return;

    if (!cashFlowsMap[groupKey]) {
      cashFlowsMap[groupKey] = {
        date: groupKey,
        totalRevenuesByPeriod: new Decimal(0),
        totalExpensesByPeriod: new Decimal(0),
      };
    }

    if (contribution.isPositive()) {
      cashFlowsMap[groupKey].totalRevenuesByPeriod =
        cashFlowsMap[groupKey].totalRevenuesByPeriod.plus(contribution);
    } else {
      cashFlowsMap[groupKey].totalExpensesByPeriod =
        cashFlowsMap[groupKey].totalExpensesByPeriod.plus(contribution);
    }
  });

  // Format and order chart data
  const cashFlows = Object.values(cashFlowsMap)
    .map((group) => {
      let formattedDate = config.outputFormat;

      if (period !== 'all') {
        const parsedDate = parse(
          String(group.date),
          config.parseFormat,
          new Date()
        );
        formattedDate = format(parsedDate, config.outputFormat, {
          locale: ptBR,
        });
      }

      return {
        ...group,
        date: formattedDate,
      };
    })
    .sort((a, b) => {
      if (period === 'all') return 0;
      const dateA = parse(a.date, config.outputFormat, new Date(), {
        locale: ptBR,
      });
      const dateB = parse(b.date, config.outputFormat, new Date(), {
        locale: ptBR,
      });
      return dateB.getTime() - dateA.getTime();
    });

  const cashFlowChartData = cashFlows
    .map((group) => {
      const revenue = group.totalRevenuesByPeriod.toNumber();
      const expense = Math.abs(group.totalExpensesByPeriod.toNumber());

      const label = group.date.toString();

      const revenueData = {
        value: revenue || 0,
        label,
        spacing: 2,
        frontColor: darkTheme.colors.success_light,
      };

      const expenseData = {
        value: expense || 0,
        frontColor: darkTheme.colors.attention_light,
      };

      return [revenueData, expenseData];
    })
    .reverse()
    .flat();

  // Filter transactions by selected date and period, normalizing `created_at`
  // to `dd/MM/yyyy` so grouped day titles stay display-ready for every caller.
  // FUT-03: the display list keeps future rows; `realizedForCashFlow` feeds
  // the current cash flow total with past-only rows (instant check on the
  // original timestamp, matching the chart aggregation above).
  const realizedForCashFlow: TransactionProps[] = [];
  const filteredTransactions = visibleTransactions.reduce(
    (acc: TransactionProps[], item) => {
      const transactionDate = toTransactionDate(item.transaction_date ?? item.created_at);
      if (
        !isValid(transactionDate) ||
        !isDateInSelectedPeriod(transactionDate, selectedDate, period)
      ) {
        return acc;
      }
      const normalized = {
        ...item,
        created_at: format(transactionDate, 'dd/MM/yyyy'),
      };
      acc.push(normalized);
      if (transactionDate <= now) {
        realizedForCashFlow.push(normalized);
      }
      return acc;
    },
    []
  );

  // Group transactions by day and calc total of day (to use on section list)
  const groupedTransactions = groupTransactionsByDate(
    filteredTransactions,
    quotes,
    baseCurrencyCode
  ).sort((a: GroupedTransactionProps, b: GroupedTransactionProps) => {
    const firstDateParsed = parse(a.title, 'dd/MM/yyyy', new Date());
    const secondDateParsed = parse(b.title, 'dd/MM/yyyy', new Date());
    return secondDateParsed.getTime() - firstDateParsed.getTime();
  });

  // Future rows stay listed in groupedTransactions (FUT-03) but contribute
  // nothing to the realized total. Home, Overview, and day totals share the
  // same contribution and aggregation rule.
  const { cashFlow: currentCashFlowByPeriod } = calculateCashFlowTotals({
    transactions: realizedForCashFlow,
    baseCurrencyCode,
    quotes,
  });

  return {
    cashFlows, // CashFlows by weeks, months, years or all history
    cashFlowChartData, // CashFlows by months, years or 'all' to use on cash flow chart
    currentCashFlow: formatCurrency(baseCurrencyCode, currentCashFlowByPeriod), // Current CashFlow (by selected period)
    currentCashFlowValue: currentCashFlowByPeriod, // Exact raw current CashFlow
    groupedTransactions, // Transactions grouped by day with total of the day, to show on SectionList
  };
};
