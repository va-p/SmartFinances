/* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow */
import React from 'react';
import { Alert } from 'react-native';

import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components';

import lightTheme from '@themes/lightTheme';
import { Home } from '@screens/Home';

let mockTransactions: any[] | undefined = [];
let mockFilteredTransactions: any[] = [];
let mockSearchQuery = '';
let mockIsLoading = false;
let mockIsError = false;
let mockUsage = { connections: 0 };
let mockLimits = { connections: 0 };

const mockNavigate = jest.fn();
const mockSetParams = jest.fn();
const mockPresent = jest.fn();
const mockDismiss = jest.fn();
const mockClearSelection = jest.fn();

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({}),
  useRouter: () => ({ navigate: mockNavigate, setParams: mockSetParams }),
}));

jest.mock('react-hook-form', () => ({
  useForm: () => ({
    control: {},
    watch: () => mockSearchQuery,
    reset: jest.fn(),
  }),
}));

jest.mock('@shopify/flash-list', () => {
  const React = require('react');
  const { View } = require('react-native');

  function renderListEmpty(ListEmptyComponent: any) {
    if (!ListEmptyComponent) return null;
    if (typeof ListEmptyComponent === 'function') {
      return <ListEmptyComponent />;
    }
    return ListEmptyComponent;
  }

  function FlashList({ data = [], ListEmptyComponent }: any) {
    return <View>{data.length === 0 ? renderListEmpty(ListEmptyComponent) : null}</View>;
  }

  return { FlashList };
});

jest.mock('@hooks/useTransactionsQuery', () => ({
  useTransactionsQuery: () => ({
    data: mockTransactions,
    isLoading: mockIsLoading,
    isError: mockIsError,
  }),
}));
jest.mock('@hooks/useSyncTransactions', () => ({
  useSyncTransactions: () => ({ mutate: jest.fn(), isPending: false }),
}));
jest.mock('@hooks/useBottomTabBarHeight', () => ({
  useBottomTabBarHeight: () => 0,
}));
jest.mock('@hooks/useDateNavigation', () => ({
  useDateNavigation: () => ({
    handleDateChange: jest.fn(),
    handlePressDate: jest.fn(),
  }),
}));
jest.mock('@hooks/useScreenTrace', () => ({
  useScreenTrace: () => undefined,
}));
jest.mock('@hooks/useTransactionFiltering', () => ({
  useTransactionFiltering: () => ({
    filteredTransactions: mockFilteredTransactions,
  }),
}));
jest.mock('@screens/Home/hooks/useHomeAnimations', () => ({
  useHomeAnimations: () => ({
    headerStyleAnimation: {},
    chartStyleAnimationOpacity: {},
    insightsStyleAnimationOpacity: {},
  }),
}));

jest.mock('@stores/useTransactionsStore', () => ({
  useSelectedTransactions: () => [],
  useSelectedTransactionsCount: () => 0,
  useClearSelection: () => mockClearSelection,
  useToggleTransaction: () => jest.fn(),
}));
jest.mock('@stores/userStorage', () => ({
  useUser: () => ({ id: 'user-1' }),
}));
jest.mock('@stores/quotesStorage', () => ({ useQuotes: () => ({}) }));
jest.mock('@stores/benefitsStorage', () => ({
  useBenefits: (selector: (state: any) => unknown) =>
    selector({ usage: mockUsage, limits: mockLimits }),
}));
jest.mock('@stores/selectedPeriodStorage', () => ({
  useSelectedPeriod: () => ({
    selectedPeriod: { id: '2', name: 'Meses', period: 'months' },
    selectedDate: new Date('2026-12-01T12:00:00.000Z'),
    setSelectedDate: jest.fn(),
  }),
}));
jest.mock('@stores/selectedAccountsFilterStorage', () => ({
  useSelectedAccountsFilter: (selector: (state: any) => unknown) =>
    selector({ selectedAccountsFilter: [] }),
}));
jest.mock('@stores/userConfigsStorage', () => {
  const state = {
    hideAmount: false,
    setHideAmount: jest.fn(),
    insights: false,
    baseCurrency: { code: 'BRL' },
  };
  return {
    useUserConfigs: (selector?: (value: any) => unknown) =>
      selector ? selector(state) : state,
  };
});
jest.mock('@stores/currentAccountSelectedStorage', () => {
  const state = {
    setAccountId: jest.fn(),
    setAccountName: jest.fn(),
  };
  return {
    useCurrentAccountSelected: (selector?: (value: any) => unknown) =>
      selector ? selector(state) : state,
  };
});
jest.mock('@database/database', () => ({
  storageConfig: { set: jest.fn() },
  DATABASE_CONFIGS: 'config',
}));
jest.mock('@api/api', () => ({
  __esModule: true,
  default: { patch: jest.fn() },
}));

jest.mock('@utils/processTransactions', () => ({
  processTransactions: () => ({
    groupedTransactions: [],
    currentCashFlow: 'R$ 0,00',
    currentCashFlowValue: 0,
    cashFlowChartData: [],
  }),
}));
jest.mock('@utils/formatTransactions', () => ({
  formatTransactions: (transactions: unknown) => transactions,
}));
jest.mock('@utils/accountsFilter', () => ({
  filterTransactionsByAccounts: (transactions: unknown) => transactions,
}));

jest.mock('@components/Screen', () => {
  const { View } = require('react-native');
  return { Screen: ({ children }: any) => <View>{children}</View> };
});
jest.mock('@components/Gradient', () => ({ Gradient: () => null }));
jest.mock('@components/SearchBar', () => ({ SearchBar: () => null }));
jest.mock('@components/FilterButton', () => ({ FilterButton: () => null }));
jest.mock('@components/SectionListHeader', () => ({
  SectionListHeader: () => null,
}));
jest.mock('@components/ListEmptyComponent', () => {
  const { Text } = require('react-native');
  return {
    ListEmptyComponent: ({ text }: any) => (
      <Text>{text ?? 'Não há transações neste período'}</Text>
    ),
  };
});
jest.mock('@components/AccountFilterButton', () => ({
  AccountFilterButton: () => null,
}));
jest.mock('@components/SkeletonHomeScreen', () => {
  const { Text } = require('react-native');
  return { SkeletonHomeScreen: () => <Text>home-loading</Text> };
});
jest.mock('@components/TransactionListItem', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('@components/Modals/ModalViewSelection', () => {
  const { View } = require('react-native');
  return { ModalViewSelection: ({ children }: any) => <View>{children}</View> };
});
jest.mock('@components/Modals/ModalViewWithoutHeader', () => {
  const React = require('react');
  const { View } = require('react-native');

  function ModalViewWithoutHeader({ children, bottomSheetRef }: any) {
    React.useImperativeHandle(bottomSheetRef, () => ({
      present: mockPresent,
      dismiss: mockDismiss,
    }));
    return <View>{children}</View>;
  }

  return { ModalViewWithoutHeader };
});
jest.mock('@screens/RegisterTransaction', () => {
  const { Text } = require('react-native');
  return {
    RegisterTransaction: ({ id }: any) => (
      <Text testID='register-transaction-mode'>
        {id === '' ? 'create-mode' : 'edit-mode'}
      </Text>
    ),
  };
});
jest.mock('@screens/ChartPeriodSelect', () => ({ ChartPeriodSelect: () => null }));
jest.mock('@screens/Home/components/PeriodRulerList', () => ({
  PeriodRulerList: () => null,
}));
jest.mock('react-native-gifted-charts', () => ({ BarChart: () => null }));

jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

function renderHome() {
  return render(
    <ThemeProvider theme={lightTheme}>
      <Home />
    </ThemeProvider>
  );
}

describe('Home actionable onboarding', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockTransactions = [];
    mockFilteredTransactions = [];
    mockSearchQuery = '';
    mockIsLoading = false;
    mockIsError = false;
    mockUsage = { connections: 0 };
    mockLimits = { connections: 0 };
  });

  it('ONB-12 replaces the generic empty text with both cards only for a successful global empty result', () => {
    const screen = renderHome();

    expect(screen.getByTestId('home-onboarding-empty-state')).toBeTruthy();
    expect(screen.getByText('Registre sua primeira transação')).toBeTruthy();
    expect(screen.getByText('Importar automaticamente')).toBeTruthy();
    expect(screen.queryByText('Não há transações neste período')).toBeNull();
  });

  it('ONB-18 keeps the generic period empty state for an active user with no filtered rows', () => {
    mockTransactions = [{ id: 1, description: 'Outro mês' }];
    const screen = renderHome();

    expect(screen.getByText('Não há transações neste período')).toBeTruthy();
    expect(screen.queryByTestId('home-onboarding-empty-state')).toBeNull();
  });

  it('ONB-19 keeps the query-specific empty message when search has no matches', () => {
    mockSearchQuery = 'mercado';
    const screen = renderHome();

    expect(
      screen.getByText('Nenhuma transação encontrada para "mercado".')
    ).toBeTruthy();
    expect(screen.queryByTestId('home-onboarding-empty-state')).toBeNull();
  });

  it('ONB-20 shows the skeleton instead of onboarding while the global query is loading', () => {
    mockTransactions = undefined;
    mockIsLoading = true;
    const screen = renderHome();

    expect(screen.getByText('home-loading')).toBeTruthy();
    expect(screen.queryByTestId('home-onboarding-empty-state')).toBeNull();
  });

  it('ONB-20 suppresses onboarding when the global query fails without data', () => {
    mockTransactions = undefined;
    mockIsError = true;
    const screen = renderHome();

    expect(screen.queryByTestId('home-onboarding-empty-state')).toBeNull();
    expect(screen.getByText('Não há transações neste período')).toBeTruthy();
  });

  it('ONB-14 opens a blank create transaction and clears selection from the manual card', () => {
    const screen = renderHome();

    fireEvent.press(screen.getByText('Adicionar Transação'));

    expect(mockPresent).toHaveBeenCalledTimes(1);
    expect(mockClearSelection).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('register-transaction-mode').props.children).toBe(
      'create-mode'
    );
  });

  it('ONB-16 sends a user without connection capacity to subscription', () => {
    const screen = renderHome();

    fireEvent.press(screen.getByText('Conectar instituição >'));

    expect(mockNavigate).toHaveBeenCalledWith('/options/subscription');
  });

  it('ONB-17 sends a user with available connection capacity to banking integrations', () => {
    mockUsage = { connections: 1 };
    mockLimits = { connections: 3 };
    const screen = renderHome();

    fireEvent.press(screen.getByText('Conectar instituição >'));

    expect(mockNavigate).toHaveBeenCalledWith('/accounts/bankingIntegrations');
  });

  it('ONB-12 follows the latest successful global result without treating prior activity as permanent', () => {
    mockTransactions = [{ id: 1, description: 'Existente' }];
    const screen = renderHome();
    expect(screen.queryByTestId('home-onboarding-empty-state')).toBeNull();

    mockTransactions = [];
    screen.rerender(
      <ThemeProvider theme={lightTheme}>
        <Home />
      </ThemeProvider>
    );

    expect(screen.getByTestId('home-onboarding-empty-state')).toBeTruthy();
  });
});
