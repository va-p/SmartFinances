import { AccountProps } from '@interfaces/accounts';
import { CurrencyCodes } from '@interfaces/currencies';
import { TransactionProps } from '@interfaces/transactions';

import { calculateCashFlowTotals } from '../cashFlow';
import { processTransactions } from '../processTransactions';

const brl = { id: 1, name: 'Brazilian Real', code: 'BRL', symbol: 'R$' } as const;
const usd = { id: 5, name: 'US Dollar', code: 'USD', symbol: 'US$' } as const;
const eth = { id: 4, name: 'Ethereum', code: 'ETH', symbol: 'Ξ' } as const;

const quotes = {
  brlQuoteBtc: { price: 0.000003 },
  brlQuoteEur: { price: 0.16 },
  brlQuoteUsd: { price: 0.2 },
  btcQuoteBrl: { price: 300000 },
  btcQuoteEur: { price: 48000 },
  btcQuoteUsd: { price: 60000 },
  eurQuoteBrl: { price: 6.25 },
  eurQuoteBtc: { price: 0.00002 },
  eurQuoteUsd: { price: 1.25 },
  usdQuoteBrl: { price: 5 },
  usdQuoteBtc: { price: 0.000016 },
  usdQuoteEur: { price: 0.8 },
};

const bankAccount: AccountProps = {
  id: 1,
  name: 'Conta corrente',
  type: 'BANK',
  currency: brl,
  balance: 0,
  initialAmount: null,
};

const connectedCreditCardAccount: AccountProps = {
  ...bankAccount,
  id: 2,
  name: 'Cartão OpenI',
  type: 'CREDIT',
  bankingIntegrationId: 'integration-1',
};

const foodCategory = {
  id: 'food',
  name: 'Alimentação',
  icon: { id: 'icon-food', name: 'fork-knife' },
  color: { id: 'color-food', color_code: '#111111' },
};

const makeTransaction = (
  overrides: Partial<TransactionProps> = {}
): TransactionProps => ({
  id: 1,
  created_at: '2026-08-18T12:00:00.000Z',
  description: 'Transaction',
  amount: -100,
  amount_formatted: -100,
  currency: brl,
  type: 'DEBIT',
  account: bankAccount,
  category: foodCategory,
  tags: [],
  user_id: 'user-1',
  ...overrides,
});

const calculate = (
  transactions: TransactionProps[],
  baseCurrencyCode: CurrencyCodes = 'BRL'
) =>
  calculateCashFlowTotals({
    transactions,
    baseCurrencyCode,
    quotes,
  });

const acceptanceTransactions = (
  cardPurchaseAmount: number,
  cardCreditAmount: number
): TransactionProps[] => [
  makeTransaction({ id: 1, type: 'CREDIT', amount: 1000 }),
  makeTransaction({ id: 2, type: 'DEBIT', amount: -200 }),
  makeTransaction({ id: 3, type: 'CREDIT', amount: 50 }),
  makeTransaction({ id: 4, type: 'TRANSFER_DEBIT', amount: -999 }),
  makeTransaction({
    id: 5,
    account: connectedCreditCardAccount,
    type: 'DEBIT',
    amount: cardPurchaseAmount,
    amount_in_account_currency: 300,
  }),
  makeTransaction({
    id: 6,
    account: connectedCreditCardAccount,
    type: 'CREDIT',
    amount: cardCreditAmount,
    amount_in_account_currency: 100,
  }),
];

describe('calculateCashFlowTotals', () => {
  it.each([
    { variant: 'canonical', purchase: -300, credit: 100 },
    { variant: 'inverted', purchase: 300, credit: -100 },
  ])(
    'returns 1150 revenue, 500 expenses and 650 cash flow with $variant OpenI card signs',
    ({ purchase, credit }) => {
      const transactions = acceptanceTransactions(purchase, credit);
      const result = calculate(transactions);

      expect(result).toEqual({
        revenues: 1150,
        expenses: 500,
        cashFlow: 650,
      });

      const homeResult = processTransactions(
        transactions,
        'months',
        new Date(2026, 7, 15),
        quotes
      );
      expect(homeResult.currentCashFlowValue).toBe(650);
      expect(homeResult.cashFlowChartData.map((item) => item.value)).toEqual([
        1150, 500,
      ]);
    }
  );

  it('returns zero totals when every transaction is a transfer', () => {
    const result = calculate([
      makeTransaction({ id: 1, type: 'TRANSFER_DEBIT', amount: -500 }),
      makeTransaction({ id: 2, type: 'TRANSFER_CREDIT', amount: 500 }),
    ]);

    expect(result).toEqual({ revenues: 0, expenses: 0, cashFlow: 0 });
  });

  it('converts amount_in_account_currency before calculating the totals', () => {
    const result = calculate(
      [
        makeTransaction({
          amount: -100,
          currency: usd,
          amount_in_account_currency: -50,
        }),
      ],
      'USD'
    );

    expect(result).toEqual({ revenues: 0, expenses: 10, cashFlow: -10 });
  });

  it('skips only rows without an account or with an unsupported currency', () => {
    const unsupportedAccount = {
      ...bankAccount,
      currency: eth,
    } as unknown as AccountProps;
    const missingAccount = makeTransaction({ id: 2, amount: -200 });
    Object.assign(missingAccount, { account: undefined });

    const result = calculate([
      makeTransaction({ id: 1, type: 'CREDIT', amount: 100 }),
      missingAccount,
      makeTransaction({ id: 3, account: unsupportedAccount, amount: -70 }),
    ]);

    expect(result).toEqual({ revenues: 100, expenses: 0, cashFlow: 100 });
  });
});
