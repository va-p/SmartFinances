import { TransactionProps } from '@interfaces/transactions';
import { CurrencyCodes } from '@interfaces/currencies';
import formatCurrency from '@utils/formatCurrency';
import { Quotes } from '@utils/baseCurrency';
import { calculateCashFlowTotals } from '@utils/cashFlow';
import { isHiddenAccountTransaction } from '@utils/hiddenAccounts';

export interface GroupedTransactionProps {
  title: string;
  /** Day total formatted in the base currency. */
  total: string;
  /** Exact numeric day total in the base currency - never re-parse `total`. */
  rawTotal: number;
  data: TransactionProps[];
}


function groupTransactionsByDate(
  transactions: TransactionProps[],
  quotes: Quotes,
  baseCurrencyCode: CurrencyCodes = 'BRL'
): GroupedTransactionProps[] {
  const groupsMap = transactions.reduce((acc, transaction) => {
    // HIDE-01 — hidden-account rows appear in no group.
    if (isHiddenAccountTransaction(transaction)) return acc;

    const dateKey = transaction.created_at;

    if (!acc.has(dateKey)) {
      acc.set(dateKey, {
        title: dateKey,
        data: [],
        rawTotal: 0,
      });
    }

    const group = acc.get(dateKey);
    group?.data.push(transaction);

    return acc;
  }, new Map<string, { title: string; data: TransactionProps[]; rawTotal: number }>());

  return Array.from(groupsMap.values()).map((group) => {
    const { cashFlow: rawTotal } = calculateCashFlowTotals({
      transactions: group.data,
      baseCurrencyCode,
      quotes,
    });

    return {
      ...group,
      rawTotal,
      total: formatCurrency(baseCurrencyCode, rawTotal),
    };
  });
}

export default groupTransactionsByDate;
