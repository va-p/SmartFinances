import Decimal from 'decimal.js';

import { CurrencyCodes } from '@interfaces/currencies';
import { TransactionProps } from '@interfaces/transactions';

import { convertToBaseCurrency, Quotes } from '@utils/baseCurrency';
import { isHiddenAccountTransaction } from '@utils/hiddenAccounts';

export interface CashFlowTotals {
  revenues: number;
  expenses: number;
  cashFlow: number;
}

interface CalculateCashFlowTotalsProps {
  transactions: TransactionProps[];
  baseCurrencyCode: CurrencyCodes;
  quotes: Quotes;
}

export function getTransactionCashFlowContribution(
  transaction: TransactionProps,
  baseCurrencyCode: CurrencyCodes,
  quotes: Quotes
): Decimal | null {
  if (
    !transaction.account?.type ||
    !transaction.type ||
    transaction.type.toUpperCase().includes('TRANSFER')
  ) {
    return null;
  }

  if (transaction.type !== 'CREDIT' && transaction.type !== 'DEBIT') {
    return null;
  }

  const isConnectedCreditCard =
    transaction.account.type === 'CREDIT' &&
    Boolean(transaction.account.bankingIntegrationId);
  const amountInAccountCurrency =
    transaction.amount_in_account_currency ?? transaction.amount;
  const converted = convertToBaseCurrency(
    Number(amountInAccountCurrency),
    transaction.account.currency.code,
    baseCurrencyCode,
    quotes
  );

  if (converted === null) return null;

  // OpenI card rows can carry either raw sign. The backend uses `type` for
  // direction and stores the account-currency value as an absolute magnitude.
  if (isConnectedCreditCard) {
    const magnitude = new Decimal(converted).abs();
    return transaction.type === 'CREDIT' ? magnitude : magnitude.negated();
  }

  return new Decimal(converted);
}

export function calculateCashFlowTotals({
  transactions,
  baseCurrencyCode,
  quotes,
}: CalculateCashFlowTotalsProps): CashFlowTotals {
  let revenues = new Decimal(0);
  let expenses = new Decimal(0);

  transactions.forEach((transaction) => {
    if (isHiddenAccountTransaction(transaction)) return;

    const contribution = getTransactionCashFlowContribution(
      transaction,
      baseCurrencyCode,
      quotes
    );
    if (contribution === null) return;

    if (contribution.isPositive()) {
      revenues = revenues.plus(contribution);
    } else {
      expenses = expenses.minus(contribution);
    }
  });

  return {
    revenues: revenues.toNumber(),
    expenses: expenses.toNumber(),
    cashFlow: revenues.minus(expenses).toNumber(),
  };
}
