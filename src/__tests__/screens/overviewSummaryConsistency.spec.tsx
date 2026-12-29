/* eslint-disable @typescript-eslint/no-var-requires */
import React from 'react';

import { render } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components/native';

import lightTheme from '@themes/lightTheme';
import { Overview } from '@screens/Overview';

import { AccountProps } from '@interfaces/accounts';
import { CategoryProps } from '@interfaces/categories';
import { TransactionProps } from '@interfaces/transactions';

const mockTabButtons = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ navigate: jest.fn() }),
}));

jest.mock('react-native-gifted-charts', () => ({
  LineChart: () => null,
  BarChart: () => null,
  PieChart: () => null,
}));

jest.mock('react-native-svg', () => ({
  Text: () => null,
}));

jest.mock('@hooks/useTransactionsQuery', () => ({
  useTransactionsQuery: () => ({
    data: mockTransactions,
    isLoading: false,
    refetch: jest.fn(),
    isRefetching: false,
  }),
}));

jest.mock('@hooks/useAccountsQuery', () => ({
  useAccountsQuery: () => ({
    data: mockAccounts,
    isLoading: false,
    refetch: jest.fn(),
    isRefetching: false,
  }),
}));

jest.mock('@hooks/useCategoriesQuery', () => ({
  useCategoriesQuery: () => ({
    data: mockCategories,
    isLoading: false,
    refetch: jest.fn(),
    isRefetching: false,
  }),
}));

jest.mock('@hooks/useDateNavigation', () => ({
  useDateNavigation: () => ({
    handleDateChange: jest.fn(),
    handlePressDate: jest.fn(),
  }),
}));

jest.mock('@stores/selectedPeriodStorage', () => ({
  useSelectedPeriod: () => ({
    selectedPeriod: { id: '2', name: 'Meses', period: 'months' },
    selectedDate: new Date(2026, 11, 15),
    setSelectedDate: jest.fn(),
  }),
}));

jest.mock('@stores/userConfigsStorage', () => ({
  useUserConfigs: (selector: (state: any) => unknown) =>
    selector({
      baseCurrency: { id: 1, name: 'Real', code: 'BRL', symbol: 'R$' },
    }),
}));

jest.mock('@stores/quotesStorage', () => ({
  useQuotes: () => ({
    brlQuoteBtc: { price: 0 },
    brlQuoteEur: { price: 0 },
    brlQuoteUsd: { price: 0 },
    btcQuoteBrl: { price: 0 },
    btcQuoteEur: { price: 0 },
    btcQuoteUsd: { price: 0 },
    eurQuoteBrl: { price: 0 },
    eurQuoteBtc: { price: 0 },
    eurQuoteUsd: { price: 0 },
    usdQuoteBrl: { price: 0 },
    usdQuoteBtc: { price: 0 },
    usdQuoteEur: { price: 0 },
  }),
}));

jest.mock('@utils/calculateRealizedTotalAssets', () => ({
  calculateRealizedTotalAssets: () => 0,
}));

jest.mock('@utils/buildNetWorthEvolution', () => ({
  buildNetWorthEvolution: () => [],
}));

jest.mock('@utils/buildPeriodRulerDates', () => ({
  buildPeriodRulerDates: () => [],
}));

jest.mock('@components/Screen', () => {
  const { View } = require('react-native');
  return { Screen: ({ children }: any) => <View>{children}</View> };
});

jest.mock('@components/Gradient', () => ({ Gradient: () => null }));

jest.mock('@components/Header', () => {
  const { View } = require('react-native');
  return {
    Header: {
      Root: ({ children }: any) => <View>{children}</View>,
      Title: () => null,
    },
  };
});

jest.mock('@components/HistoryCard', () => ({ HistoryCard: () => null }));
jest.mock('@components/PeriodRuler', () => ({ PeriodRuler: () => null }));
jest.mock('@components/FilterButton', () => ({ FilterButton: () => null }));
jest.mock('@components/TabButtons', () => ({
  TabButtons: (props: any) => {
    mockTabButtons(props);
    return null;
  },
}));
jest.mock('@components/Modals/ModalViewSelection', () => ({
  ModalViewSelection: () => null,
}));
jest.mock('@screens/ChartPeriodSelect', () => ({ ChartPeriodSelect: () => null }));

const brl = { id: 1, name: 'Real', code: 'BRL', symbol: 'R$' } as const;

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

const mockAccounts = [bankAccount, connectedCreditCardAccount];
const mockCategories = [foodCategory, salaryCategory];

const makeTransaction = (
  overrides: Partial<TransactionProps> = {}
): TransactionProps => ({
  id: 1,
  created_at: '2026-12-10T12:00:00.000Z',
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

const mockTransactions: TransactionProps[] = [
  makeTransaction({
    id: 1,
    type: 'CREDIT',
    amount: 1000,
    category: salaryCategory,
  }),
  makeTransaction({ id: 2, type: 'DEBIT', amount: -200 }),
  makeTransaction({ id: 3, type: 'CREDIT', amount: 50 }),
  makeTransaction({ id: 4, type: 'TRANSFER_DEBIT', amount: -999 }),
  makeTransaction({
    id: 5,
    account: connectedCreditCardAccount,
    type: 'DEBIT',
    amount: -300,
    amount_in_account_currency: 300,
  }),
  makeTransaction({
    id: 6,
    account: connectedCreditCardAccount,
    type: 'CREDIT',
    amount: 100,
    amount_in_account_currency: 100,
  }),
];

describe('Overview cash-flow summary consistency', () => {
  beforeEach(() => {
    mockTabButtons.mockClear();
  });

  it('shows revenues, expenses and cash flow from the same totals', () => {
    render(
      <ThemeProvider theme={lightTheme}>
        <Overview />
      </ThemeProvider>
    );

    const cashFlowButtons = mockTabButtons.mock.calls[0][0].buttons;
    const categoryButtons = mockTabButtons.mock.calls[1][0].buttons;

    expect(cashFlowButtons[1]).toEqual({
      title: 'R$\u00a0650,00',
      description: 'Fluxo de Caixa',
    });
    expect(categoryButtons).toEqual([
      { title: 'R$\u00a0500,00', description: 'Despesas' },
      { title: 'R$\u00a01.150,00', description: 'Receitas' },
    ]);
  });
});
