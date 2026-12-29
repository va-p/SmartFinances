import Decimal from 'decimal.js';

import { CategoryProps } from '@interfaces/categories';
import { CurrencyCodes } from '@interfaces/currencies';
import { TransactionProps } from '@interfaces/transactions';

import formatCurrency from '@utils/formatCurrency';
import { convertToBaseCurrency, Quotes } from '@utils/baseCurrency';

export interface OverviewCategoryData extends CategoryProps {
  total: number;
  totalFormatted: string;
  percent: string;
}

interface CalculateOverviewCategoryTotalsProps {
  transactions: TransactionProps[];
  categories: CategoryProps[];
  type: 'DEBIT' | 'CREDIT';
  baseCurrencyCode: CurrencyCodes;
  quotes: Quotes;
}

export function calculateOverviewCategoryTotals({
  transactions,
  categories,
  type,
  baseCurrencyCode,
  quotes,
}: CalculateOverviewCategoryTotalsProps): OverviewCategoryData[] {
  const totalsByCategory: OverviewCategoryData[] = [];
  let totalAmountSelectedPeriod = new Decimal(0);

  transactions
    .filter((t) => t.type === type)
    .forEach((t) => {
      // BC-21/BC-22 — convert the account-currency value before summing;
      // BC-23 — unsupported pairs skip.
      const converted = convertToBaseCurrency(
        Math.abs(Number(t.amount_in_account_currency ?? t.amount)),
        t.account.currency.code,
        baseCurrencyCode,
        quotes
      );
      if (converted === null) return;

      totalAmountSelectedPeriod = totalAmountSelectedPeriod.plus(converted);
    });

  categories.forEach((category) => {
    let categorySum = new Decimal(0);
    const categoryTransactions = transactions.filter(
      (t) =>
        t.category.id === category.id &&
        (t.type === type || (type === 'DEBIT' && t.type === 'CREDIT'))
    );

    let hasConvertedDebit = false;
    categoryTransactions.forEach((t) => {
      // BC-21/BC-22/BC-23 — same conversion as the denominator above.
      const converted = convertToBaseCurrency(
        Number(t.amount_in_account_currency ?? t.amount),
        t.account.currency.code,
        baseCurrencyCode,
        quotes
      );
      if (converted === null) return;
      if (t.type === 'DEBIT') hasConvertedDebit = true;

      const amount = new Decimal(converted);
      categorySum =
        t.account.type === 'CREDIT' && t.account.bankingIntegrationId // Credit card from banking integration (inverted logic)
          ? categorySum.minus(amount)
          : categorySum.plus(amount);
    });

    // Expense categories net same-category credits, but income-only
    // categories remain exclusive to the revenue breakdown.
    if (type === 'DEBIT' && !hasConvertedDebit) return;

    if (!categorySum.isZero()) {
      const percent = `${(
        (Math.abs(Number(categorySum)) / Number(totalAmountSelectedPeriod)) *
        100
      ).toFixed(2)}%`;
      const totalFormatted = formatCurrency(
        baseCurrencyCode,
        categorySum.toNumber(),
        false,
        true
      );
      const totalValue =
        categorySum.toNumber() * (type === 'DEBIT' ? -1 : 1);
      totalsByCategory.push({
        ...category,
        total: totalValue,
        totalFormatted,
        percent,
      });
    }
  });

  return totalsByCategory;
}
