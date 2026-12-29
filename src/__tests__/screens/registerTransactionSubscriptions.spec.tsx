import React from 'react';

import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components/native';

import lightTheme from '@themes/lightTheme';
import { RegisterTransaction } from '@screens/RegisterTransaction';
import { useTransactionDetailQuery } from '@hooks/useTransactionDetailQuery';

import { TransactionProps } from '@interfaces/transactions';
import { AccountProps } from '@interfaces/accounts';

/* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow */
const mockCreateTransaction = jest.fn();
const mockUpdateTransaction = jest.fn();
const mockRecurrenceModal = { present: jest.fn(), dismiss: jest.fn() };
const mockAccountModal = { present: jest.fn(), dismiss: jest.fn() };
const mockAccountDestinationModal = { present: jest.fn(), dismiss: jest.fn() };
let mockAccountSelectProps: any[] = [];
let mockTransactionData: TransactionProps | undefined;
let mockRecurrenceSelectProps: any;
let mockAccountState: any;
let mockAccounts: AccountProps[] = [];
const mockEmptyTransactions: TransactionProps[] = [];

jest.mock('@hooks/useTransactionMutations', () => ({
  useCreateTransactionMutation: () => ({
    mutate: mockCreateTransaction,
    isPending: false,
  }),
  useUpdateTransactionMutation: () => ({
    mutate: mockUpdateTransaction,
    isPending: false,
  }),
  useDeleteTransactionMutation: () => ({ mutate: jest.fn(), isPending: false }),
}));
jest.mock('@hooks/useTagsQuery', () => ({
  useTagsQuery: () => ({ data: mockEmptyTransactions, isLoading: false }),
}));
jest.mock('@hooks/useScreenTrace', () => ({ useScreenTrace: jest.fn() }));
jest.mock('@hooks/useAccountsQuery', () => ({
  useAccountsQuery: () => ({ data: mockAccounts }),
}));
jest.mock('@hooks/useBulkTransactionsQuery', () => ({
  useBulkTransactionsQuery: () => ({
    data: mockEmptyTransactions,
    isLoading: false,
  }),
}));
jest.mock('@hooks/useTransactionDetailQuery', () => ({
  useTransactionDetailQuery: jest.fn(),
}));
jest.mock('@hooks/useTransferDirection', () => ({
  useTransferDirection: () => ({
    transferDirection: 'destination',
    initConversionDirection: jest.fn(),
    toggleTransferDirection: jest.fn(),
  }),
}));

jest.mock('@stores/userStorage', () => ({
  useUser: () => ({ id: 'user-1' }),
}));
jest.mock('@stores/quotesStorage', () => ({
  useQuotes: () => ({
    brlQuoteBtc: { price: 1 },
    brlQuoteEur: { price: 1 },
    brlQuoteUsd: { price: 1 },
    btcQuoteBrl: { price: 1 },
    btcQuoteEur: { price: 1 },
    btcQuoteUsd: { price: 1 },
    eurQuoteBrl: { price: 1 },
    eurQuoteBtc: { price: 1 },
    eurQuoteUsd: { price: 1 },
    usdQuoteBrl: { price: 1 },
    usdQuoteBtc: { price: 1 },
    usdQuoteEur: { price: 1 },
  }),
}));
jest.mock('@stores/userConfigsStorage', () => ({
  useUserConfigs: (selector: any) => selector({ darkMode: false }),
}));
jest.mock('@stores/currentAccountSelectedStorage', () => ({
  useCurrentAccountSelected: () => ({
    accountId: mockAccountState.accountId,
    accountName: mockAccountState.accountName,
    accountCurrency: mockAccountState.accountCurrency,
    accountType: mockAccountState.accountType,
    accountInitialAmount: mockAccountState.accountInitialAmount,
    accountBankingIntegration: mockAccountState.accountBankingIntegration,
    setAccountBankingIntegration: (value: any) => {
      mockAccountState.accountBankingIntegration = value;
    },
    setAccountId: (value: any) => {
      mockAccountState.accountId = value;
    },
    setAccountName: (value: any) => {
      mockAccountState.accountName = value;
    },
    setAccountCurrency: (value: any) => {
      mockAccountState.accountCurrency = value;
    },
    setAccountType: (value: any) => {
      mockAccountState.accountType = value;
    },
    setAccountInitialAmount: (value: any) => {
      mockAccountState.accountInitialAmount = value;
    },
  }),
}));
jest.mock('@stores/useTransactionsStore', () => ({
  useClearSelection: () => jest.fn(),
}));
jest.mock('@api/api', () => ({
  __esModule: true,
  default: { patch: jest.fn() },
}));

jest.mock('@components/Screen', () => {
  const React = require('react');
  const { View } = require('react-native');
  return { Screen: ({ children }: any) => <View>{children}</View> };
});
jest.mock('@components/Gradient', () => ({ Gradient: () => null }));
jest.mock('@components/Accordion', () => ({
  Accordion: ({ children }: any) => children,
}));
jest.mock('@components/ButtonToggle', () => {
  const React = require('react');
  const { Text, TouchableOpacity } = require('react-native');
  return {
    ButtonToggle: ({ title, value, onValueChange }: any) => (
      <TouchableOpacity testID={`toggle-${title}`} onPress={onValueChange}>
        <Text testID={`toggle-${title}-value`}>{String(value)}</Text>
      </TouchableOpacity>
    ),
  };
});
jest.mock('@components/Button', () => {
  const React = require('react');
  const { TouchableOpacity } = require('react-native');
  return {
    Button: {
      Root: ({ onPress }: any) => (
        <TouchableOpacity testID='submit-transaction' onPress={onPress} />
      ),
      Text: () => null,
    },
  };
});
jest.mock('@components/SelectButton', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return { SelectButton: ({ title }: any) => <Text>{title}</Text> };
});
jest.mock('@components/Form/ControlledInputValue', () => {
  const React = require('react');
  const { TextInput } = require('react-native');
  const { Controller } = require('react-hook-form');
  return {
    ControlledInputValue: ({ control, name }: any) => (
      <Controller
        control={control}
        name={name}
        render={({ field: { onChange, value } }) => (
          <TextInput
            testID={`input-${name}`}
            onChangeText={onChange}
            value={value}
          />
        )}
      />
    ),
  };
});
jest.mock('@components/Form/ControlledInputWithIcon', () => {
  const React = require('react');
  const { TextInput } = require('react-native');
  const { Controller } = require('react-hook-form');
  return {
    ControlledInputWithIcon: ({ control, name }: any) => (
      <Controller
        control={control}
        name={name}
        render={({ field: { onChange, value } }) => (
          <TextInput
            testID={`input-${name}`}
            onChangeText={onChange}
            value={value}
          />
        )}
      />
    ),
  };
});
jest.mock(
  '@screens/RegisterTransaction/components/CurrencySelectButton',
  () => {
    const React = require('react');
    const { Text } = require('react-native');
    return {
      CurrencySelectButton: ({ title }: any) => (
        <Text testID={`currency-button-${title}`}>{title}</Text>
      ),
    };
  }
);
jest.mock(
  '@screens/RegisterTransaction/components/CategorySelectButton',
  () => ({ CategorySelectButton: () => null })
);
jest.mock(
  '@components/TransactionListItem/components/TransactionTypeButton',
  () => {
    const React = require('react');
    const { Text, TouchableOpacity } = require('react-native');
    return {
      TransactionTypeButton: ({ buttons, setSelectedTab }: any) => (
        <>
          {buttons.map((button: any, index: number) => (
            <TouchableOpacity
              key={button.title}
              testID={`transaction-type-tab-${index}`}
              onPress={() => setSelectedTab(index)}
            >
              <Text>{button.title}</Text>
            </TouchableOpacity>
          ))}
        </>
      ),
    };
  }
);
jest.mock(
  '@screens/RegisterTransaction/components/TagListItemRegisterTransaction',
  () => ({ TagListItemRegisterTransaction: () => null })
);
jest.mock('@screens/CategorySelect', () => {
  const React = require('react');
  const { TouchableOpacity } = require('react-native');
  return {
    CategorySelect: ({ setCategory, closeSelectCategory }: any) => (
      <TouchableOpacity
        testID='select-category'
        onPress={() => {
          setCategory({
            id: 'cat-1',
            name: 'Streaming',
            icon: { id: 'icon-1', name: 'play' },
            color: { id: 'color-1', color_code: '#FFAA29' },
          });
          closeSelectCategory();
        }}
      />
    ),
  };
});
jest.mock('@screens/CurrencySelect', () => ({ CurrencySelect: () => null }));
jest.mock('@screens/TransactionSelect', () => ({ TransactionSelect: () => null }));

jest.mock('@screens/RecurrenceSelect', () => {
  const React = require('react');
  const { TouchableOpacity, View } = require('react-native');
  return {
    RecurrenceSelect: (props: any) => {
      const { onSave } = props;
      mockRecurrenceSelectProps = props;
      return (
        <View>
          <TouchableOpacity
            testID='save-recurrence-daily'
            onPress={() => onSave({ interval: 1, period: 'DAILY' })}
          />
          <TouchableOpacity
            testID='save-recurrence-weekly'
            onPress={() => onSave({ interval: 1, period: 'WEEKLY' })}
          />
        </View>
      );
    },
  };
});
jest.mock('@screens/AccountSelect', () => {
  const React = require('react');
  const { TouchableOpacity } = require('react-native');
  return {
    AccountSelect: (props: any) => {
      mockAccountSelectProps.push(props);
      const { account, setAccount, closeSelectAccount } = props;
      return (
        <TouchableOpacity
          testID={
            account.name === ''
              ? 'select-destination-account'
              : 'select-synced-account'
          }
          onPress={() => {
            setAccount(mockSyncedAccount);
            closeSelectAccount();
          }}
        />
      );
    },
  };
});
jest.mock('@components/Modals/ModalViewSelection', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    ModalViewSelection: ({ bottomSheetRef, children, title }: any) => {
      let methods = { present: jest.fn(), dismiss: jest.fn() };
      if (title === 'Recorrência') {
        methods = mockRecurrenceModal;
      }
      if (title === 'Selecione a conta') {
        methods = mockAccountModal;
      }
      if (title === 'Selecione a conta de destino') {
        methods = mockAccountDestinationModal;
      }
      React.useImperativeHandle(bottomSheetRef, () => methods, [methods]);
      return <View>{children}</View>;
    },
  };
});
jest.mock('react-native-image-viewing', () => () => null);
jest.mock('@react-native-community/datetimepicker', () => () => null);
jest.mock('expo-image-picker', () => ({}));
/* eslint-enable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow */

const mockUseTransactionDetailQuery = useTransactionDetailQuery as jest.Mock;
const brl = { id: 1, name: 'Real', code: 'BRL' as const, symbol: 'R$' };
const integration = {
  id: 1,
  createdAt: 0,
  userId: 1,
  provider: 'OPENI',
  providerIntegrationId: 'provider-1',
  lastSyncDate: '2026-10-01T12:00:00.000Z',
  status: 'SYNCED' as const,
  connectorId: 'connector-1',
  bankName: 'Banco',
  access_status: 'ACTIVE' as const,
};
const mockSyncedAccount = {
  id: 1,
  name: 'Conta sincronizada',
  currency: brl,
  type: 'BANK' as const,
  balance: 0,
  initialAmount: 0,
  bankingIntegration: integration,
};

const makeTransaction = (
  overrides: Partial<TransactionProps> = {}
): TransactionProps => ({
  id: 42,
  created_at: '2026-10-01T12:00:00.000Z',
  transaction_date: '2026-10-01T12:00:00.000Z',
  description: 'Netflix',
  amount: -55.9,
  amount_formatted: 'R$ -55,90',
  amount_in_account_currency: -55.9,
  exchange_rate: null,
  currency: brl,
  type: 'DEBIT',
  account: {
    ...mockSyncedAccount,
    bankingIntegration: null,
  },
  category: {
    id: 'cat-1',
    name: 'Streaming',
    icon: { id: 'icon-1', name: 'play' },
    color: { id: 'color-1', color_code: '#FFAA29' },
  },
  tags: [],
  user_id: 'user-1',
  is_recurring: false,
  recurrence_interval: null,
  recurrence_period: null,
  is_subscription: false,
  ...overrides,
});

const syncedTransaction = (overrides: Partial<TransactionProps> = {}) =>
  makeTransaction({
    account: { ...mockSyncedAccount },
    ...overrides,
  });

const renderEditor = () =>
  render(
    <ThemeProvider theme={lightTheme}>
      <RegisterTransaction
        id={mockTransactionData ? '42' : ''}
        resetId={jest.fn()}
        closeRegisterTransaction={jest.fn()}
        initiallyOpenAdvancedSelectors
      />
    </ThemeProvider>
  );

const toggleValue = (screen: ReturnType<typeof renderEditor>, title: string) =>
  screen.getByTestId(`toggle-${title}-value`).props.children;

beforeEach(() => {
  jest.clearAllMocks();
  mockTransactionData = undefined;
  mockRecurrenceSelectProps = undefined;
  mockAccountSelectProps = [];
  mockAccounts = [];
  mockAccountState = {
    accountId: null,
    accountName: null,
    accountCurrency: brl,
    accountType: 'BANK',
    accountInitialAmount: 0,
    accountBankingIntegration: undefined,
  };
  mockUseTransactionDetailQuery.mockImplementation(() => ({
    data: mockTransactionData,
    isLoading: false,
  }));
});

describe('RegisterTransaction synced subscription editing (SSI-02/SSI-03/SSI-09)', () => {
  it('turns synced designation on without recurrence or RecurrenceSelect', async () => {
    mockTransactionData = syncedTransaction();
    const screen = renderEditor();
    await waitFor(() => expect(toggleValue(screen, 'Assinatura')).toBe('false'));

    fireEvent.press(screen.getByTestId('toggle-Assinatura'));

    expect(toggleValue(screen, 'Assinatura')).toBe('true');
    expect(toggleValue(screen, 'Recorrente')).toBe('false');
    expect(mockRecurrenceSelectProps.initialPeriod).toBe('DAILY');
    expect(mockRecurrenceModal.present).not.toHaveBeenCalled();
  });

  it('turns synced designation off without changing independent recurrence', async () => {
    mockTransactionData = syncedTransaction({
      is_subscription: true,
      is_recurring: true,
      recurrence_interval: 1,
      recurrence_period: 'WEEKLY',
    });
    const screen = renderEditor();
    await waitFor(() => expect(toggleValue(screen, 'Assinatura')).toBe('true'));

    fireEvent.press(screen.getByTestId('toggle-Assinatura'));

    expect(toggleValue(screen, 'Assinatura')).toBe('false');
    expect(toggleValue(screen, 'Recorrente')).toBe('true');
    expect(mockRecurrenceSelectProps.initialPeriod).toBe('WEEKLY');
    expect(mockRecurrenceModal.present).not.toHaveBeenCalled();
  });

  it('preserves synced designation when recurrence is turned off', async () => {
    mockTransactionData = syncedTransaction({
      is_subscription: true,
      is_recurring: true,
      recurrence_interval: 1,
      recurrence_period: 'MONTHLY',
    });
    const screen = renderEditor();
    await waitFor(() => expect(toggleValue(screen, 'Recorrente')).toBe('true'));

    fireEvent.press(screen.getByTestId('toggle-Recorrente'));

    expect(toggleValue(screen, 'Recorrente')).toBe('false');
    expect(toggleValue(screen, 'Assinatura')).toBe('true');
  });

  it.each(['daily', 'weekly'] as const)(
    'preserves synced designation after a %s recurrence save',
    async (period) => {
      mockTransactionData = syncedTransaction({
        is_subscription: true,
        is_recurring: true,
        recurrence_interval: 1,
        recurrence_period: 'MONTHLY',
      });
      const screen = renderEditor();
      await waitFor(() => expect(toggleValue(screen, 'Assinatura')).toBe('true'));

      fireEvent.press(screen.getByTestId(`save-recurrence-${period}`));

      expect(toggleValue(screen, 'Assinatura')).toBe('true');
      expect(mockRecurrenceSelectProps.initialPeriod).toBe(period.toUpperCase());
    }
  );

  it('hydrates synced recurrence only from is_recurring', async () => {
    mockTransactionData = syncedTransaction({
      is_subscription: true,
      is_recurring: false,
      recurrence_period: null,
    });
    const screen = renderEditor();

    await waitFor(() => expect(toggleValue(screen, 'Assinatura')).toBe('true'));
    expect(toggleValue(screen, 'Recorrente')).toBe('false');
    expect(mockRecurrenceSelectProps.initialPeriod).toBe('DAILY');
    expect(mockRecurrenceModal.present).not.toHaveBeenCalled();
  });

  it('keeps manual subscription toggles coupled to MONTHLY recurrence', async () => {
    mockTransactionData = makeTransaction();
    const screen = renderEditor();
    await waitFor(() => expect(toggleValue(screen, 'Assinatura')).toBe('false'));

    fireEvent.press(screen.getByTestId('toggle-Assinatura'));

    expect(toggleValue(screen, 'Assinatura')).toBe('true');
    expect(toggleValue(screen, 'Recorrente')).toBe('true');
    expect(mockRecurrenceSelectProps.initialPeriod).toBe('MONTHLY');
    expect(mockRecurrenceModal.present).toHaveBeenCalledTimes(1);
  });

  it('reuses AccountSelect for the counterpart and closes its modal once (ASEL-07/08)', () => {
    const screen = renderEditor();

    fireEvent.press(screen.getByTestId('select-destination-account'));

    expect(
      mockAccountSelectProps.some(
        ({ account }) => account === mockSyncedAccount
      )
    ).toBe(true);
    expect(mockAccountDestinationModal.dismiss).toHaveBeenCalledTimes(1);
    expect(mockAccountModal.dismiss).not.toHaveBeenCalled();
  });

  it('uses synced account selection on the next subscription toggle', async () => {
    const screen = renderEditor();

    fireEvent.press(screen.getByTestId('select-synced-account'));
    fireEvent.press(screen.getByTestId('toggle-Assinatura'));

    expect(mockAccountState.accountId).toBe('1');
    expect(mockAccountState.accountName).toBe('Conta sincronizada');
    expect(mockAccountState.accountBankingIntegration).toEqual(integration);
    expect(toggleValue(screen, 'Assinatura')).toBe('true');
    expect(toggleValue(screen, 'Recorrente')).toBe('false');
    expect(mockAccountModal.dismiss).toHaveBeenCalledTimes(1);
    expect(mockAccountDestinationModal.dismiss).not.toHaveBeenCalled();
    expect(mockRecurrenceModal.present).not.toHaveBeenCalled();
  });

  it('saves explicit synced designation without changing stored recurrence', async () => {
    mockTransactionData = syncedTransaction({
      is_subscription: true,
      is_recurring: false,
      recurrence_interval: null,
      recurrence_period: null,
    });
    const screen = renderEditor();
    await waitFor(() => expect(toggleValue(screen, 'Assinatura')).toBe('true'));

    fireEvent.press(screen.getByTestId('submit-transaction'));

    await waitFor(() => expect(mockUpdateTransaction).toHaveBeenCalledTimes(1));
    expect(mockUpdateTransaction.mock.calls[0][0]).toMatchObject({
      transaction_id: '42',
      is_subscription: true,
      is_recurring: false,
      recurrence_interval: null,
      recurrence_period: null,
    });
  });
});

describe('RegisterTransaction imported transaction currency', () => {
  it('ITC-06 preserves original USD, inferred rate, and converted BRL over a different live quote', async () => {
    mockTransactionData = syncedTransaction({
      amount: -40,
      amount_formatted: 'US$ 40,00',
      amount_in_account_currency: -233.6,
      exchange_rate: null,
      currency: { id: 2, name: 'US Dollar', code: 'USD', symbol: 'US$' },
    });
    const screen = renderEditor();

    await waitFor(() =>
      expect(screen.getByTestId('input-exchangeRate').props.value).toBe(5.84)
    );

    expect(screen.getByTestId('input-amount').props.value).toBe(-40);
    expect(screen.getByText('= 1 USD')).toBeTruthy();
    expect(
      screen.getByTestId('input-amountInAccountCurrency').props.value
    ).toBe(-233.6);
    expect(screen.getByTestId('currency-button-R$')).toBeTruthy();
  });

  it('ITC-07 displays an unknown code without a fallback or conversion row', async () => {
    mockTransactionData = syncedTransaction({
      amount: -40,
      amount_in_account_currency: undefined,
      exchange_rate: null,
      currency: { id: 1, name: 'CHF', code: 'CHF', symbol: 'CHF' },
    });
    const screen = renderEditor();

    await waitFor(() => expect(screen.getByText('= 1 CHF')).toBeTruthy());

    expect(screen.getByTestId('currency-button-CHF')).toBeTruthy();
    expect(screen.queryByText('= 1 BRL')).toBeNull();
    expect(screen.queryByTestId('input-amountInAccountCurrency')).toBeNull();
    expect(screen.queryByTestId('currency-button-R$')).toBeNull();
  });

  it('ITC-09 includes the effective code on plain create and keeps no-conversion fields null', async () => {
    const screen = renderEditor();
    fireEvent.press(screen.getByTestId('transaction-type-tab-0'));
    fireEvent.changeText(screen.getByTestId('input-description'), 'Cinema');
    fireEvent.changeText(screen.getByTestId('input-amount'), '40');
    fireEvent.press(screen.getByTestId('select-synced-account'));
    fireEvent.press(screen.getByTestId('select-category'));

    expect(screen.queryByTestId('input-exchangeRate')).toBeNull();
    expect(screen.queryByTestId('input-amountInAccountCurrency')).toBeNull();
    fireEvent.press(screen.getByTestId('submit-transaction'));

    await waitFor(() => expect(mockCreateTransaction).toHaveBeenCalledTimes(1));
    expect(mockCreateTransaction.mock.calls[0][0]).toMatchObject({
      amount: 40,
      amount_in_account_currency: null,
      exchange_rate: null,
      currency_id: 1,
      currency_code: 'BRL',
    });
  });

  it('ITC-09 preserves an unknown code and bank financial values on plain edit', async () => {
    mockTransactionData = syncedTransaction({
      amount: -40,
      amount_in_account_currency: -233.6,
      exchange_rate: 5.84,
      currency: { id: 1, name: 'CHF', code: 'CHF', symbol: 'CHF' },
    });
    const screen = renderEditor();
    await waitFor(() =>
      expect(screen.getByTestId('input-exchangeRate').props.value).toBe(5.84)
    );

    fireEvent.press(screen.getByTestId('submit-transaction'));

    await waitFor(() => expect(mockUpdateTransaction).toHaveBeenCalledTimes(1));
    expect(mockUpdateTransaction.mock.calls[0][0]).toMatchObject({
      amount: -40,
      amount_in_account_currency: -233.6,
      exchange_rate: 5.84,
      currency_id: 1,
      currency_code: 'CHF',
    });
  });
});

describe('RegisterTransaction default account banking integration', () => {
  it('AC-5 shows bank and account names when the default account is synced', async () => {
    mockAccounts = [{ ...mockSyncedAccount, isDefault: true }];
    const screen = renderEditor();

    await screen.findByText('Banco • Conta sincronizada');

    expect(mockAccountState.accountBankingIntegration).toEqual(integration);
  });

  it('AC-5 shows only the account name when the default account has no bank', async () => {
    mockAccounts = [
      {
        ...mockSyncedAccount,
        name: 'Conta manual',
        isDefault: true,
        bankingIntegration: null,
      },
    ];
    const screen = renderEditor();

    await screen.findByText('Conta manual');

    expect(screen.queryByText('Banco • Conta manual')).toBeNull();
    expect(mockAccountState.accountBankingIntegration).toBeNull();
  });
});
