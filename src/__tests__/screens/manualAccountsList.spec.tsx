import React from 'react';

import { render } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components/native';

import lightTheme from '@themes/lightTheme';
import { ManualAccountsList } from '@screens/ManualAccountsList';
import api from '@api/api';

import AccountsListRoute from '../../app/(app)/options/accountsList';

/* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow */
jest.mock('@api/api', () => ({
  __esModule: true,
  default: { get: jest.fn(), delete: jest.fn() },
}));

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    useFocusEffect: (callback: () => void) =>
      React.useEffect(() => callback(), [callback]),
    useNavigation: () => ({ goBack: jest.fn() }),
  };
});

jest.mock('@hooks/useBottomTabBarHeight', () => ({
  useBottomTabBarHeight: () => 0,
}));

jest.mock('@database/database', () => ({
  storageConfig: { set: jest.fn() },
  DATABASE_CONFIGS: 'config',
}));

jest.mock('@components/AccountListItem', () => {
  const { Text } = require('react-native');
  return {
    AccountListItem: ({ data }: any) => <Text>{data.name}</Text>,
  };
});

jest.mock('@components/Modals/ModalView', () => ({ ModalView: () => null }));
jest.mock('@components/SortFilterButton', () => ({ SortFilterButton: () => null }));
jest.mock('@components/SkeletonCategoriesAndTagsScreen', () => ({
  SkeletonCategoriesAndTagsScreen: () => null,
}));
jest.mock('@screens/RegisterAccount', () => ({ RegisterAccount: () => null }));
/* eslint-enable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow */

const mockGet = api.get as jest.Mock;

const brl = { id: 1, name: 'Real', code: 'BRL', symbol: 'R$' };
const manualAccount = {
  id: 1,
  name: 'Conta manual com instituição',
  currency: brl,
  type: 'BANK',
  balance: 100,
  initialAmount: null,
  institution: { id: 'institution-1', name: 'Instituição manual' },
  bankingIntegration: null,
};
const integratedAccount = {
  ...manualAccount,
  id: 2,
  name: 'Conta importada',
  institution: null,
  bankingIntegration: { id: 28, bankName: 'Banco integrado' },
};

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={lightTheme}>{ui}</ThemeProvider>);

beforeEach(() => {
  jest.clearAllMocks();
});

describe('ManualAccountsList', () => {
  // MAC-01 — only manual accounts are rendered; institution metadata does not
  // turn a manually created account into a banking integration.
  it('renders manual accounts and excludes banking-integrated accounts', async () => {
    mockGet.mockResolvedValue({ data: [manualAccount, integratedAccount] });

    const screen = renderWithTheme(<ManualAccountsList />);

    expect(
      await screen.findByText('Conta manual com instituição')
    ).toBeTruthy();
    expect(screen.queryByText('Conta importada')).toBeNull();
  });

  // MAC-01 edge case — an entirely integrated response preserves the empty state.
  it('shows the existing empty state when every account is integrated', async () => {
    mockGet.mockResolvedValue({ data: [integratedAccount] });

    const screen = renderWithTheme(<ManualAccountsList />);

    expect(
      await screen.findByText(
        'Nenhuma conta criada. Crie contas para visualizá-la aqui.'
      )
    ).toBeTruthy();
    expect(screen.queryByText('Conta importada')).toBeNull();
  });

  // MAC-01 — semantic component rename without a navigation path migration.
  it('keeps the existing accountsList route bound to ManualAccountsList', () => {
    expect(AccountsListRoute).toBe(ManualAccountsList);
  });
});
