/* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow */
import React from 'react';
import { RefreshControl } from 'react-native';

import { act, fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components/native';

import lightTheme from '@themes/lightTheme';
import { Accounts } from '@screens/Accounts';

const mockSyncAccounts = jest.fn();
const mockRefetchAccounts = jest.fn();
const mockRefetchTransactions = jest.fn();
let mockIsSyncing = false;

jest.mock('expo-router', () => ({
  useRouter: () => ({ navigate: jest.fn() }),
}));

jest.mock('react-hook-form', () => ({
  useForm: () => ({
    control: {},
    watch: () => '',
    reset: jest.fn(),
  }),
}));

jest.mock('react-native-gifted-charts', () => ({
  LineChart: () => null,
}));

jest.mock('@hooks/useScreenTrace', () => ({
  useScreenTrace: () => undefined,
}));
jest.mock('@hooks/useBottomTabBarHeight', () => ({
  useBottomTabBarHeight: () => 0,
}));
jest.mock('@hooks/useSyncAccounts', () => ({
  useSyncAccounts: () => ({
    mutate: mockSyncAccounts,
    isPending: mockIsSyncing,
  }),
}));
jest.mock('@hooks/useAccountsQuery', () => ({
  useAccountsQuery: () => ({
    data: mockAccounts,
    isLoading: false,
    refetch: mockRefetchAccounts,
    isRefetching: false,
  }),
}));
jest.mock('@hooks/useTransactionsQuery', () => ({
  useTransactionsQuery: () => ({
    data: [],
    isLoading: false,
    refetch: mockRefetchTransactions,
    isRefetching: false,
  }),
}));

jest.mock('@stores/userStorage', () => ({
  useUser: () => ({ id: 'user-1' }),
}));
jest.mock('@stores/quotesStorage', () => ({
  useQuotes: () => ({}),
}));
jest.mock('@stores/userConfigsStorage', () => ({
  useUserConfigs: () => ({
    hideAmount: false,
    setHideAmount: jest.fn(),
    sortingOption: 'name-asc',
    setSortingOption: jest.fn(),
    baseCurrency: { id: 1, name: 'Real', code: 'BRL', symbol: 'R$' },
  }),
}));
jest.mock('@stores/selectedPeriodStorage', () => ({
  useSelectedPeriod: () => ({
    selectedPeriod: { id: 'month', name: 'Mês', period: 'month' },
  }),
}));
jest.mock('@stores/currentAccountSelectedStorage', () => ({
  useCurrentAccountSelected: () => ({
    setAccountId: jest.fn(),
    setAccountName: jest.fn(),
    setAccountType: jest.fn(),
    setAccountSubType: jest.fn(),
    setAccountCurrency: jest.fn(),
    setAccountBalance: jest.fn(),
    setAccountCreditData: jest.fn(),
  }),
}));
jest.mock('@stores/currentInstitutionSelectedStorage', () => ({
  useCurrentInstitutionSelected: () => ({
    setInstitutionId: jest.fn(),
    setInstitutionName: jest.fn(),
  }),
}));

jest.mock('@database/database', () => ({
  storageConfig: { set: jest.fn() },
  DATABASE_CONFIGS: 'config',
}));
jest.mock('@api/api', () => ({
  __esModule: true,
  default: { patch: jest.fn() },
}));

jest.mock('@utils/convertCurrency', () => ({
  convertCurrency: ({ amount }: { amount: number }) => amount,
}));
jest.mock('@utils/filterItemsByQuery', () => ({
  filterItemsByQuery: (items: any[]) => items,
}));
jest.mock('@utils/buildNetWorthEvolution', () => ({
  buildNetWorthEvolution: () => [],
}));
jest.mock('@utils/calculateRealizedTotalAssets', () => ({
  calculateRealizedTotalAssets: () => 50,
}));

jest.mock('@components/Screen', () => {
  const { View } = require('react-native');
  return {
    Screen: ({ children }: any) => <View>{children}</View>,
  };
});
jest.mock('@components/Gradient', () => ({ Gradient: () => null }));
jest.mock('@components/InstitutionCard', () => ({ InstitutionCard: () => null }));
jest.mock('@components/AccountListItem', () => ({ AccountListItem: () => null }));
jest.mock('@components/CreditCardListItem', () => ({
  CreditCardListItem: () => null,
}));
jest.mock('@components/AddAccountButton', () => ({ AddAccountButton: () => null }));
jest.mock('@components/SortFilterButton', () => ({ SortFilterButton: () => null }));
jest.mock('@components/ListEmptyComponent', () => ({ ListEmptyComponent: () => null }));
jest.mock('@components/SkeletonAccountsScreen', () => ({
  SkeletonAccountsScreen: () => null,
}));
jest.mock('@components/SearchBar', () => ({ SearchBar: () => null }));
jest.mock('@components/Modals/ModalViewSelection', () => ({
  ModalViewSelection: () => null,
}));
jest.mock('@components/Modals/ModalView', () => {
  const { Pressable, Text } = require('react-native');
  return {
    ModalView: ({ closeModal }: any) => (
      <Pressable testID='close-account-modal' onPress={closeModal}>
        <Text>Fechar</Text>
      </Pressable>
    ),
  };
});
jest.mock('@screens/RegisterAccount', () => ({ RegisterAccount: () => null }));
jest.mock('@screens/ChartPeriodSelect', () => ({ ChartPeriodSelect: () => null }));

const brl = { id: 1, name: 'Real', code: 'BRL', symbol: 'R$' };
const mockAccounts = [
  {
    id: 1,
    name: 'Conta corrente',
    type: 'BANK',
    subtype: 'CHECKING_ACCOUNT',
    balance: 100,
    initialAmount: null,
    currency: brl,
    institution: null,
    bankingIntegration: null,
    hide: false,
    isVirtual: false,
    isDefault: true,
  },
  {
    id: 2,
    name: 'Cartão',
    type: 'CREDIT',
    subtype: 'CREDIT_CARD',
    balance: -50,
    initialAmount: null,
    currency: brl,
    institution: null,
    bankingIntegration: null,
    hide: false,
    isVirtual: false,
    isDefault: false,
  },
];

function renderAccounts() {
  return render(
    <ThemeProvider theme={lightTheme}>
      <Accounts />
    </ThemeProvider>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockIsSyncing = false;
});

describe('Accounts provider refresh', () => {
  it('CAB-07: both refresh controls start hybrid sync instead of local-only refetches', () => {
    const screen = renderAccounts();
    const controls = screen.UNSAFE_getAllByType(RefreshControl);

    expect(controls).toHaveLength(2);
    expect(controls.map((control) => control.props.refreshing)).toEqual([
      false,
      false,
    ]);

    act(() => {
      controls[0].props.onRefresh();
    });
    expect(mockSyncAccounts).toHaveBeenCalledTimes(1);

    act(() => {
      controls[1].props.onRefresh();
    });
    expect(mockSyncAccounts).toHaveBeenCalledTimes(2);
    expect(mockRefetchAccounts).not.toHaveBeenCalled();
    expect(mockRefetchTransactions).not.toHaveBeenCalled();
  });

  it('CAB-07: pending state reaches both controls and blocks duplicate requests', () => {
    mockIsSyncing = true;
    const screen = renderAccounts();
    const controls = screen.UNSAFE_getAllByType(RefreshControl);

    expect(controls.map((control) => control.props.refreshing)).toEqual([
      true,
      true,
    ]);

    act(() => {
      controls[0].props.onRefresh();
      controls[1].props.onRefresh();
    });

    expect(mockSyncAccounts).not.toHaveBeenCalled();
    expect(mockRefetchAccounts).not.toHaveBeenCalled();
    expect(mockRefetchTransactions).not.toHaveBeenCalled();
  });

  it('CAB-07: closing the account modal retains the direct accounts refetch', () => {
    const screen = renderAccounts();

    fireEvent.press(screen.getByTestId('close-account-modal'));

    expect(mockRefetchAccounts).toHaveBeenCalledTimes(1);
    expect(mockSyncAccounts).not.toHaveBeenCalled();
  });
});
