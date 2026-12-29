import { AccountProps } from '@interfaces/accounts';
import { CategoryProps } from '@interfaces/categories';
import { CurrencyCodes } from '@interfaces/currencies';
import { TransactionProps } from '@interfaces/transactions';

import { calculateOverviewCategoryTotals } from '../calculateOverviewCategoryTotals';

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

const brl = { id: 1, name: 'Brazilian Real', code: 'BRL', symbol: 'R$' } as const;

const bankAccount: AccountProps = {
  id: 1,
  name: 'Conta corrente',
  type: 'BANK',
  currency: brl,
  balance: 0,
  initialAmount: null,
};

const manualCreditCardAccount: AccountProps = {
  ...bankAccount,
  id: 2,
  name: 'Cartão manual',
  type: 'CREDIT',
};

const syncedCreditCardAccount: AccountProps = {
  ...manualCreditCardAccount,
  id: 3,
  name: 'Cartão sincronizado',
  bankingIntegrationId: 'integration-1',
};

const foodCategory: CategoryProps = {
  id: 'food',
  name: 'Alimentação',
  icon: { id: 'icon-food', name: 'fork-knife' },
  color: { id: 'color-food', color_code: '#111111' },
};

const salaryCategory: CategoryProps = {
  id: 'salary',
  name: 'Salário',
  icon: { id: 'icon-salary', name: 'briefcase' },
  color: { id: 'color-salary', color_code: '#222222' },
};

const categories = [foodCategory, salaryCategory];

const makeTransaction = (
  overrides: Partial<TransactionProps> = {}
): TransactionProps => ({
  id: 1,
  created_at: '2026-12-01T12:00:00',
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
  type: 'DEBIT' | 'CREDIT',
  transactions: TransactionProps[],
  baseCurrencyCode: CurrencyCodes = 'BRL'
) =>
  calculateOverviewCategoryTotals({
    transactions,
    categories,
    type,
    baseCurrencyCode,
    quotes,
  });

describe('calculateOverviewCategoryTotals', () => {
  it('nets bank credits against debits in the same expense category', () => {
    const result = calculate('DEBIT', [
      makeTransaction({ id: 1, type: 'DEBIT', amount: -100 }),
      makeTransaction({ id: 2, type: 'CREDIT', amount: 25 }),
    ]);

    expect(result).toHaveLength(1);
    expect(result[0].total).toBe(75);
    expect(result[0].totalFormatted).toBe('-R$\u00a075,00');
    expect(result[0].percent).toBe('75.00%');
  });

  it('keeps income-only categories out of expenses', () => {
    const result = calculate('DEBIT', [
      makeTransaction({
        id: 1,
        type: 'CREDIT',
        amount: 500,
        category: salaryCategory,
      }),
    ]);

    expect(result).toEqual([]);
  });

  it('skips a credit-only converted category when its debit currency is unsupported', () => {
    const unsupportedAccount = {
      ...bankAccount,
      currency: { ...brl, code: 'ETH' },
    } as unknown as AccountProps;
    const result = calculate('DEBIT', [
      makeTransaction({
        id: 1,
        type: 'DEBIT',
        amount: -100,
        account: unsupportedAccount,
      }),
      makeTransaction({ id: 2, type: 'CREDIT', amount: 25 }),
    ]);

    expect(result).toEqual([]);
  });

  it('keeps revenue categories as gross credits without subtracting debits', () => {
    const result = calculate('CREDIT', [
      makeTransaction({ id: 1, type: 'DEBIT', amount: -100 }),
      makeTransaction({ id: 2, type: 'CREDIT', amount: 25 }),
      makeTransaction({
        id: 3,
        type: 'CREDIT',
        amount: 500,
        category: salaryCategory,
      }),
    ]);

    expect(result.map(({ id, total }) => ({ id, total }))).toEqual([
      { id: foodCategory.id, total: 25 },
      { id: salaryCategory.id, total: 500 },
    ]);
  });

  it('nets credits against debits on manual credit cards', () => {
    const result = calculate('DEBIT', [
      makeTransaction({
        id: 1,
        type: 'DEBIT',
        amount: -200,
        account: manualCreditCardAccount,
      }),
      makeTransaction({
        id: 2,
        type: 'CREDIT',
        amount: 50,
        account: manualCreditCardAccount,
      }),
    ]);

    expect(result).toHaveLength(1);
    expect(result[0].total).toBe(150);
  });

  it('preserves inverted synced-card signs while netting credits against debits', () => {
    const result = calculate('DEBIT', [
      makeTransaction({
        id: 1,
        type: 'DEBIT',
        amount: 200,
        account: syncedCreditCardAccount,
      }),
      makeTransaction({
        id: 2,
        type: 'CREDIT',
        amount: -50,
        account: syncedCreditCardAccount,
      }),
    ]);

    expect(result).toHaveLength(1);
    expect(result[0].total).toBe(150);
  });

  it('normalizes canonical synced-card signs and absolute account-currency values', () => {
    const result = calculate('DEBIT', [
      makeTransaction({
        id: 1,
        type: 'DEBIT',
        amount: -200,
        amount_in_account_currency: 200,
        account: syncedCreditCardAccount,
      }),
      makeTransaction({
        id: 2,
        type: 'CREDIT',
        amount: 50,
        amount_in_account_currency: 50,
        account: syncedCreditCardAccount,
      }),
    ]);

    expect(result).toHaveLength(1);
    expect(result[0].total).toBe(150);
    expect(result[0].totalFormatted).toBe('-R$\u00a0150,00');
    expect(result[0].percent).toBe('75.00%');
  });

  it('converts each amount to the base currency before netting the category', () => {
    const result = calculate(
      'DEBIT',
      [
        makeTransaction({ id: 1, type: 'DEBIT', amount: -100 }),
        makeTransaction({ id: 2, type: 'CREDIT', amount: 25 }),
      ],
      'USD'
    );

    expect(result).toHaveLength(1);
    expect(result[0].total).toBe(15);
    expect(result[0].totalFormatted).toBe('-US$\u00a015,00');
    expect(result[0].percent).toBe('75.00%');
  });
});
