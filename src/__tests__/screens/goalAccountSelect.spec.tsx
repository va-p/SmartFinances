import React from 'react';

import { fireEvent, render, within } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components/native';
import { CheckCircleIcon } from 'phosphor-react-native/src/icons/CheckCircle';

import lightTheme from '@themes/lightTheme';
import { GoalAccountSelect } from '@screens/GoalAccountSelect';
import { useAccountsQuery } from '@hooks/useAccountsQuery';
import { useUserConfigs } from '@stores/userConfigsStorage';
import { useQuotes } from '@stores/quotesStorage';
import { useGoalAccountsSelected } from '@stores/goalAccountsSelected';
import { InvestmentAccount } from '@utils/groupInvestments';

jest.mock('@hooks/useAccountsQuery', () => ({
  useAccountsQuery: jest.fn(),
}));
jest.mock('@stores/userConfigsStorage', () => ({
  useUserConfigs: jest.fn(),
}));
jest.mock('@stores/quotesStorage', () => ({
  useQuotes: jest.fn(),
}));
jest.mock('@screens/RegisterAccount', () => ({ RegisterAccount: () => null }));
jest.mock('@components/Modals/ModalView', () => ({ ModalView: () => null }));

const mockAccountsQuery = useAccountsQuery as jest.Mock;
const mockUserConfigs = useUserConfigs as unknown as jest.Mock;
const mockQuotes = useQuotes as unknown as jest.Mock;
const brl = { id: 1, name: 'Real', code: 'BRL', symbol: 'R$' } as const;
const investmentData = {
  investmentType: 'FIXED_INCOME',
  investmentSubtype: 'CDB',
  investmentStatus: 'ACTIVE',
  rate: '100',
  rateType: 'CDI',
  issuer: 'NU FINANCEIRA S.A.',
  currentGrossAmount: '750.10',
  amountOriginal: '700.00',
  amountProfit: '50.06',
  currentDate: '2026-11-14T00:00:00.000Z',
  issuedAt: null,
  expiresAt: '2028-12-01T00:00:00.000Z',
};
const accounts = [88, 89].map(
  (id): InvestmentAccount => ({
    id,
    name: 'CDB - NU FINANCEIRA S.A.',
    currency: brl,
    type: 'INVESTMENTS',
    balance: id === 88 ? 700.06 : 250.02,
    initialAmount: null,
    institution: { id: 'inst-1', name: 'Nubank' },
    investmentData: { ...investmentData },
  })
);
const groupTestID = 'account-select-group-inst-1:FIXED_INCOME|CDB|CDI|100';

function renderGoalSelect(data: InvestmentAccount[] = accounts) {
  mockAccountsQuery.mockReturnValue({
    data,
    isLoading: false,
    isRefetching: false,
    isError: false,
    refetch: jest.fn(),
  });
  return render(
    <ThemeProvider theme={lightTheme}>
      <GoalAccountSelect />
    </ThemeProvider>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  useGoalAccountsSelected.setState({ goalAccountsSelected: [accounts[1]] });
  mockUserConfigs.mockReturnValue({ hideAmount: false, baseCurrency: brl });
  mockQuotes.mockReturnValue({
    brlQuoteBtc: { price: 0 },
    brlQuoteEur: { price: 0 },
    brlQuoteUsd: { price: 0 },
    btcQuoteBrl: { price: 0 },
    btcQuoteEur: { price: 0 },
    btcQuoteUsd: { price: 0 },
    eurQuoteBrl: { price: 0 },
    eurQuoteBtc: { price: 0 },
    eurQuoteUsd: { price: 0 },
    usdQuoteBrl: { price: 5 },
    usdQuoteEur: { price: 0 },
    usdQuoteBtc: { price: 0 },
  });
});

describe('GoalAccountSelect grouped multi-selection (ASEL-05/06)', () => {
  it('toggles only the tapped member, shows its selection state and keeps the grouped list open', () => {
    const screen = renderGoalSelect();
    expect(screen.getByText('CDB · 100.00% CDI (2)')).toBeTruthy();

    fireEvent.press(screen.getByTestId(groupTestID));
    expect(
      useGoalAccountsSelected.getState().goalAccountsSelected.map(({ id }) => id)
    ).toEqual([89]);
    const selectedRow = screen.getByTestId('account-select-account-89');
    const unselectedRow = screen.getByTestId('account-select-account-88');
    expect(within(selectedRow).UNSAFE_getByType(CheckCircleIcon)).toBeTruthy();
    expect(within(unselectedRow).UNSAFE_queryByType(CheckCircleIcon)).toBeNull();

    fireEvent.press(unselectedRow);
    expect(
      useGoalAccountsSelected.getState().goalAccountsSelected.map(({ id }) => id)
    ).toEqual([89, 88]);
    expect(
      useGoalAccountsSelected.getState().goalAccountsSelected[1].balance
    ).toBe(700.06);
    expect(screen.getByTestId('account-select-account-88')).toBeTruthy();
    expect(screen.getByTestId('account-select-account-89')).toBeTruthy();

    fireEvent.press(screen.getByTestId('account-select-account-88'));
    expect(
      useGoalAccountsSelected.getState().goalAccountsSelected.map(({ id }) => id)
    ).toEqual([89]);
  });

  it('preserves the goal-specific empty message', () => {
    const screen = renderGoalSelect([]);

    expect(
      screen.getByText(
        'Nenhuma conta disponível. Crie contas antes de vinculá-las às suas metas.'
      )
    ).toBeTruthy();
  });
});
