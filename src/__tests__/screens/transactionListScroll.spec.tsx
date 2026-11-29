/* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow, max-classes-per-file, react/prefer-stateless-function, react/no-unused-class-component-methods */
import React from 'react';
import { ScrollView, SectionList } from 'react-native';

import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components/native';

import lightTheme from '@themes/lightTheme';
import { Home } from '@screens/Home';
import { Account } from '@screens/Account';
import { BudgetDetails } from '@screens/BudgetDetails';
import { TransactionsByCategory } from '@screens/TransactionsByCategory';

let mockFlashListInstances: any[] = [];
let mockLocalSearchParams: Record<string, string> = {};

jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const { Image, ScrollView, Text, View } = require('react-native');

  const createAnimatedComponent = (Component: any) =>
    class AnimatedComponent extends React.Component<any> {
      render() {
        return <Component {...this.props} />;
      }
    };

  const core = {
    __esModule: true,
    default: { Image, ScrollView, Text, View, createAnimatedComponent },
    Extrapolation: { CLAMP: 'clamp' },
    interpolate: (value: number) => value,
    useAnimatedScrollHandler: () => () => undefined,
    useAnimatedStyle: (updater: () => object) => updater(),
    useSharedValue: (value: unknown) => ({ value }),
    withSpring: (value: unknown) => value,
  };
  const inertAnimation = () => ({});
  const chainable: any = new Proxy(inertAnimation, {
    get: () => chainable,
    apply: () => chainable,
  });

  return new Proxy(core, {
    get(target, prop) {
      return prop in target
        ? target[prop as keyof typeof target]
        : chainable;
    },
  });
});

jest.mock('@shopify/flash-list', () => {
  const React = require('react');
  const { View } = require('react-native');

  class FlashList extends React.Component<any> {
    offset = 0;

    constructor(props: any) {
      super(props);
      mockFlashListInstances.push(this);
    }

    render() {
      const { data = [], renderItem } = this.props;
      return (
        <View>
          {data.map((item: any, index: number) => (
            <React.Fragment key={String(item.id ?? item.headerTitle ?? index)}>
              {renderItem({ item, index })}
            </React.Fragment>
          ))}
        </View>
      );
    }
  }

  return { FlashList };
});

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockLocalSearchParams,
  useRoute: () => ({ params: { categoryId: 1 } }),
  useRouter: () => ({ navigate: jest.fn(), setParams: jest.fn() }),
  useNavigation: () => ({ goBack: jest.fn() }),
}));

jest.mock('@hooks/useTransactionsQuery', () => ({
  useTransactionsQuery: () => ({
    data: [
      {
        id: 1,
        account: { id: 1 },
        category: { id: 1 },
        created_at: '2026-11-10T12:00:00.000Z',
      },
    ],
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  }),
}));
jest.mock('@hooks/useAcccountDetailQuery', () => ({
  useAccountDetailQuery: () => ({
    data: {
      id: 1,
      name: 'Conta principal',
      currency: { code: 'BRL' },
      balance: 100,
      type: 'CHECKING',
      subtype: null,
      creditData: null,
    },
    isLoading: false,
    isError: false,
  }),
}));
jest.mock('@hooks/useAccountsQuery', () => ({
  useAccountsQuery: () => ({ data: [], refetch: jest.fn() }),
}));
jest.mock('@hooks/useAccountMutations', () => ({
  useDeleteAccountMutation: () => ({ mutate: jest.fn() }),
}));
jest.mock('@hooks/useBudgetMutations', () => ({
  useDeleteBudgetMutation: () => ({ mutate: jest.fn() }),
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
    filteredTransactions: [{ id: '1', description: 'Transação teste' }],
  }),
}));
jest.mock('@hooks/useFormattedBudgets', () => ({
  useFormattedBudgetDetail: () => ({
    budget: {
      id: 'budget-1',
      name: 'Orçamento teste',
      amount: 1000,
      amount_spent: 200,
      current_end_date: new Date('2027-01-31T12:00:00.000Z'),
      formatted_start_date: '01/11/2026',
      formatted_end_date: '30/11/2026',
      currency: { code: 'BRL' },
      budget_transactions: [],
    },
    isLoading: false,
    isError: false,
    refetchBudget: jest.fn(),
  }),
}));

jest.mock('@stores/useTransactionsStore', () => ({
  useSelectedTransactions: () => [],
  useSelectedTransactionsCount: () => 0,
  useClearSelection: () => jest.fn(),
  useToggleTransaction: () => jest.fn(),
}));
jest.mock('@stores/userStorage', () => ({ useUser: () => ({ id: '1' }) }));
jest.mock('@stores/quotesStorage', () => ({ useQuotes: () => ({}) }));
jest.mock('@stores/selectedPeriodStorage', () => ({
  useSelectedPeriod: () => ({
    selectedPeriod: { id: '2', name: 'Meses', period: 'months' },
    selectedDate: new Date('2026-11-15T12:00:00.000Z'),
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
    accountGroupKey: null,
    accountGroupMemberIds: null,
    accountName: null,
    accountBalance: null,
  };
  const hook = (selector?: (value: any) => unknown) =>
    selector ? selector(state) : state;
  hook.setState = jest.fn();
  return { useCurrentAccountSelected: hook };
});
jest.mock('@database/database', () => ({
  storageConfig: { set: jest.fn() },
  DATABASE_CONFIGS: 'config',
}));
jest.mock('@api/api', () => ({ __esModule: true, default: { patch: jest.fn() } }));

jest.mock('@utils/processTransactions', () => ({
  processTransactions: () => ({
    groupedTransactions: [
      {
        title: '10/11/2026',
        total: 'R$ 0,00',
        data: [{ id: '1', description: 'Transação teste' }],
      },
    ],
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
jest.mock('@utils/filterSectionsByQuery', () => ({
  filterSectionsByQuery: () => [
    {
      title: '10/11/2026',
      total: 'R$ 0,00',
      data: [{ id: '1', description: 'Transação teste' }],
    },
  ],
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
  const { Text, View } = require('react-native');
  return {
    Header: {
      Root: ({ children }: any) => <View>{children}</View>,
      Title: ({ title }: any) => <Text>{title}</Text>,
      BackButton: () => null,
      SearchButton: () => null,
      Icon: () => null,
    },
  };
});
jest.mock('@components/SearchBar', () => ({ SearchBar: () => null }));
jest.mock('@components/FilterButton', () => ({ FilterButton: () => null }));
jest.mock('@components/SectionListHeader', () => ({
  SectionListHeader: () => null,
}));
jest.mock('@components/ListEmptyComponent', () => ({
  ListEmptyComponent: () => null,
}));
jest.mock('@components/AccountFilterButton', () => ({
  AccountFilterButton: () => null,
}));
jest.mock('@components/AccountListItem', () => ({ AccountListItem: () => null }));
jest.mock('@components/PeriodRuler', () => ({ PeriodRuler: () => null }));
jest.mock('@components/SkeletonHomeScreen', () => ({
  SkeletonHomeScreen: () => null,
}));
jest.mock('@components/SkeletonAccountsScreen', () => ({
  SkeletonAccountsScreen: () => null,
}));
jest.mock('@components/SkeletonBudgetsScreen', () => ({
  SkeletonBudgetsScreen: () => null,
}));
jest.mock('@components/TransactionListItem', () => {
  const { Button } = require('react-native');
  return {
    __esModule: true,
    default: ({ data, onPress }: any) => (
      <Button
        title={String(data.id)}
        testID={`transaction-${data.id}`}
        onPress={onPress}
      />
    ),
  };
});
jest.mock('@components/Modals/ModalViewWithoutHeader', () => {
  const { View } = require('react-native');
  return { ModalViewWithoutHeader: ({ children }: any) => <View>{children}</View> };
});
jest.mock('@components/Modals/ModalViewSelection', () => {
  const { View } = require('react-native');
  return { ModalViewSelection: ({ children }: any) => <View>{children}</View> };
});
jest.mock('@components/Modals/ModalView', () => {
  const { View } = require('react-native');
  return { ModalView: ({ children }: any) => <View>{children}</View> };
});
jest.mock('@components/InsightCard', () => {
  const { Text, View } = require('react-native');
  return {
    InsightCard: {
      Root: ({ children }: any) => <View>{children}</View>,
      Description: ({ description }: any) => <Text>{description}</Text>,
    },
  };
});
jest.mock('@components/BudgetListItem/styles', () => {
  const { Text, View } = require('react-native');
  return {
    PeriodContainer: ({ children }: any) => <View>{children}</View>,
    StartPeriod: ({ children }: any) => <Text>{children}</Text>,
    EndPeriod: ({ children }: any) => <Text>{children}</Text>,
  };
});
jest.mock('@components/BudgetListItem/components/BudgetPercentBar', () => ({
  BudgetPercentBar: () => null,
}));
jest.mock('@screens/Overview/styles', () => {
  const { Text } = require('react-native');
  return { SectionTitle: ({ children }: any) => <Text>{children}</Text> };
});
jest.mock('@screens/RegisterTransaction', () => {
  const { Button } = require('react-native');
  return {
    RegisterTransaction: ({ closeRegisterTransaction }: any) => (
      <Button
        title='Fechar transação'
        testID='close-register-transaction'
        onPress={closeRegisterTransaction}
      />
    ),
  };
});
jest.mock('@screens/RegisterAccount', () => ({ RegisterAccount: () => null }));
jest.mock('@screens/RegisterBudget', () => ({ RegisterBudget: () => null }));
jest.mock('@screens/ChartPeriodSelect', () => ({ ChartPeriodSelect: () => null }));
jest.mock('@screens/Home/components/PeriodRulerList', () => ({
  PeriodRulerList: () => null,
}));
jest.mock('@screens/BudgetDetails/components/BudgetHistoryChart', () => ({
  BudgetHistoryChart: () => null,
}));
jest.mock('react-native-gifted-charts', () => ({ BarChart: () => null }));

function renderWithTheme(ui: React.ReactElement) {
  return render(<ThemeProvider theme={lightTheme}>{ui}</ThemeProvider>);
}

function currentFlashList() {
  return mockFlashListInstances[mockFlashListInstances.length - 1];
}

beforeEach(() => {
  mockFlashListInstances = [];
  mockLocalSearchParams = {};
});

describe('transaction list scroll across RegisterTransaction (SCR-01..03)', () => {
  it('preserves the Home list instance and offset 480 while opening and closing', () => {
    const screen = renderWithTheme(<Home />);
    const list = currentFlashList();
    list.offset = 480;

    fireEvent.press(screen.getByTestId('transaction-1'));
    expect(currentFlashList() === list).toBe(true);
    expect(currentFlashList().offset).toBe(480);

    fireEvent.press(screen.getByTestId('close-register-transaction'));
    expect(currentFlashList() === list).toBe(true);
    expect(currentFlashList().offset).toBe(480);
  });

  it('preserves the Account list instance and offset 480 while opening and closing', () => {
    mockLocalSearchParams = { id: '1' };
    const screen = renderWithTheme(<Account />);
    const list = screen.UNSAFE_getByType(SectionList) as any;
    list.offset = 480;

    fireEvent.press(screen.getByTestId('transaction-1'));
    expect(screen.UNSAFE_getByType(SectionList) === list).toBe(true);
    expect(list.offset).toBe(480);

    fireEvent.press(screen.getByTestId('close-register-transaction'));
    expect(screen.UNSAFE_getByType(SectionList) === list).toBe(true);
    expect(list.offset).toBe(480);
  });

  it('preserves the TransactionsByCategory list instance and offset 480 while opening and closing', () => {
    const screen = renderWithTheme(
      <TransactionsByCategory navigation={{ goBack: jest.fn() }} />
    );
    const list = currentFlashList();
    list.offset = 480;

    fireEvent.press(screen.getByTestId('transaction-1'));
    expect(currentFlashList() === list).toBe(true);
    expect(currentFlashList().offset).toBe(480);

    fireEvent.press(screen.getByTestId('close-register-transaction'));
    expect(currentFlashList() === list).toBe(true);
    expect(currentFlashList().offset).toBe(480);
  });

  it('preserves the BudgetDetails scroll instance and offset 480 while opening and closing', () => {
    mockLocalSearchParams = { budgetID: 'budget-1' };
    const screen = renderWithTheme(<BudgetDetails />);
    const scroll = screen.UNSAFE_getByType(ScrollView) as any;
    scroll.offset = 480;

    fireEvent.press(screen.getByTestId('transaction-1'));
    expect(screen.UNSAFE_getByType(ScrollView) === scroll).toBe(true);
    expect(scroll.offset).toBe(480);

    fireEvent.press(screen.getByTestId('close-register-transaction'));
    expect(screen.UNSAFE_getByType(ScrollView) === scroll).toBe(true);
    expect(scroll.offset).toBe(480);
  });

  it('keeps a Home list already at offset 0 without displacement', () => {
    const screen = renderWithTheme(<Home />);
    const list = currentFlashList();
    list.offset = 0;

    fireEvent.press(screen.getByTestId('transaction-1'));
    fireEvent.press(screen.getByTestId('close-register-transaction'));

    expect(currentFlashList() === list).toBe(true);
    expect(currentFlashList().offset).toBe(0);
  });
});
