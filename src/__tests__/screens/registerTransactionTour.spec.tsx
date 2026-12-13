import React from 'react';
import { Platform } from 'react-native';

import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components/native';

import lightTheme from '@themes/lightTheme';
import { RegisterTransaction } from '@screens/RegisterTransaction';
import { REGISTER_TRANSACTION_TOUR_STEPS } from '@screens/RegisterTransaction/components/SpotlightWalkthrough/steps';
import {
  hasCompletedRegisterTransactionTour,
  markRegisterTransactionTourCompleted,
} from '@utils/onboardingStorage';

/* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow */
const mockCreateTransaction = jest.fn();
const mockScrollTo = jest.fn();
const mockScrollToEnd = jest.fn();
const mockClose = jest.fn();
let mockTourProps: any;
let mockAccountState: any;

jest.mock('@utils/onboardingStorage', () => ({
  hasCompletedRegisterTransactionTour: jest.fn(),
  markRegisterTransactionTourCompleted: jest.fn(),
}));

jest.mock(
  '@screens/RegisterTransaction/components/SpotlightWalkthrough',
  () => {
    const { View } = require('react-native');
    return {
      SpotlightWalkthrough: (props: any) => {
        const { visible } = props;
        mockTourProps = props;
        return visible ? <View testID='register-tour-overlay' /> : null;
      },
    };
  }
);

jest.mock('@gorhom/bottom-sheet', () => {
  const React = require('react');
  const { ScrollView, View } = require('react-native');

  const BottomSheetScrollView = React.forwardRef((props: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({
      scrollTo: mockScrollTo,
      scrollToEnd: mockScrollToEnd,
    }));
    return <ScrollView {...props} />;
  });
  function BottomSheetModal() {
    return null;
  }

  return {
    BottomSheetModal,
    BottomSheetScrollView,
    BottomSheetView: View,
    BottomSheetModalProvider: View,
  };
});

jest.mock('@hooks/useTransactionMutations', () => ({
  useCreateTransactionMutation: () => ({
    mutate: mockCreateTransaction,
    isPending: false,
  }),
  useUpdateTransactionMutation: () => ({ mutate: jest.fn(), isPending: false }),
  useDeleteTransactionMutation: () => ({ mutate: jest.fn(), isPending: false }),
}));
jest.mock('@hooks/useTagsQuery', () => ({
  useTagsQuery: () => ({ data: [], isLoading: false }),
}));
jest.mock('@hooks/useScreenTrace', () => ({ useScreenTrace: jest.fn() }));
jest.mock('@hooks/useAccountsQuery', () => ({
  useAccountsQuery: () => ({ data: [] }),
}));
jest.mock('@hooks/useBulkTransactionsQuery', () => ({
  useBulkTransactionsQuery: () => ({ data: [], isLoading: false }),
}));
jest.mock('@hooks/useTransactionDetailQuery', () => ({
  useTransactionDetailQuery: () => ({ data: undefined, isLoading: false }),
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
    accountBankingIntegration: undefined,
    setAccountBankingIntegration: jest.fn(),
    setAccountId: jest.fn(),
    setAccountName: jest.fn(),
    setAccountCurrency: jest.fn(),
    setAccountType: jest.fn(),
    setAccountInitialAmount: jest.fn(),
  }),
}));
jest.mock('@stores/useTransactionsStore', () => ({
  useClearSelection: () => jest.fn(),
}));
jest.mock('@api/api', () => ({
  __esModule: true,
  default: { post: jest.fn(), patch: jest.fn() },
}));

jest.mock('@components/Screen', () => {
  const { View } = require('react-native');
  return { Screen: ({ children }: any) => <View>{children}</View> };
});
jest.mock('@components/Gradient', () => ({ Gradient: () => null }));
jest.mock('@components/Accordion', () => ({
  Accordion: ({ children }: any) => children,
}));
jest.mock('@components/ButtonToggle', () => ({
  ButtonToggle: () => null,
}));
jest.mock('@components/Button', () => {
  const React = require('react');
  const { TouchableOpacity } = require('react-native');
  return {
    Button: {
      Root: ({ children, onPress }: any) => (
        <TouchableOpacity testID='submit-transaction' onPress={onPress}>
          {children}
        </TouchableOpacity>
      ),
      Text: () => null,
    },
  };
});
jest.mock('@components/SelectButton', () => {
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
        render={({ field: { onChange, value } }: any) => (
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
        render={({ field: { onChange, value } }: any) => (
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
    const { Text } = require('react-native');
    return { CurrencySelectButton: ({ title }: any) => <Text>{title}</Text> };
  }
);
jest.mock(
  '@screens/RegisterTransaction/components/CategorySelectButton',
  () => ({ CategorySelectButton: () => null })
);
jest.mock(
  '@components/TransactionListItem/components/TransactionTypeButton',
  () => ({ TransactionTypeButton: () => null })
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
            name: 'Alimentação',
            icon: { id: 'icon-1', name: 'restaurant' },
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
jest.mock('@screens/RecurrenceSelect', () => ({ RecurrenceSelect: () => null }));
jest.mock('@screens/AccountSelect', () => ({ AccountSelect: () => null }));
jest.mock('@components/Modals/ModalViewSelection', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    ModalViewSelection: ({ bottomSheetRef, children }: any) => {
      React.useImperativeHandle(bottomSheetRef, () => ({
        present: jest.fn(),
        dismiss: jest.fn(),
      }));
      return <View>{children}</View>;
    },
  };
});
jest.mock('react-native-image-viewing', () => () => null);
jest.mock('@react-native-community/datetimepicker', () => () => null);
jest.mock('expo-image-picker', () => ({}));
/* eslint-enable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow */

const hasCompletedMock = hasCompletedRegisterTransactionTour as jest.Mock;
const markCompletedMock = markRegisterTransactionTourCompleted as jest.Mock;
const brl = { id: 1, name: 'Real', code: 'BRL' as const, symbol: 'R$' };

function renderEditor({
  id = '',
  isBulkEdit = false,
}: {
  id?: string;
  isBulkEdit?: boolean;
} = {}) {
  return render(
    <ThemeProvider theme={lightTheme}>
      <RegisterTransaction
        id={id}
        resetId={jest.fn()}
        closeRegisterTransaction={mockClose}
        isBulkEdit={isBulkEdit}
        selectedTransactionIds={isBulkEdit ? [1] : []}
      />
    </ThemeProvider>
  );
}

describe('RegisterTransaction spotlight integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockTourProps = undefined;
    hasCompletedMock.mockReturnValue(false);
    mockAccountState = {
      accountId: '1',
      accountName: 'Carteira',
      accountCurrency: brl,
      accountType: 'WALLET',
      accountInitialAmount: 0,
    };
  });

  it('ONB-21 auto-starts create at the type step and scrolls its target into view', () => {
    renderEditor();

    expect(mockTourProps.visible).toBe(true);
    expect(mockTourProps.stepIndex).toBe(0);
    expect(REGISTER_TRANSACTION_TOUR_STEPS[mockTourProps.stepIndex].key).toBe(
      'type'
    );
    expect(mockScrollToEnd).toHaveBeenCalledWith({ animated: false });
  });

  it('ONB-22 does not auto-start create after completion', () => {
    hasCompletedMock.mockReturnValue(true);
    renderEditor();

    expect(mockTourProps.visible).toBe(false);
    expect(mockScrollToEnd).not.toHaveBeenCalled();
  });

  it('ONB-23 does not auto-start while editing', () => {
    renderEditor({ id: '42' });

    expect(mockTourProps.visible).toBe(false);
  });

  it('ONB-23 does not auto-start in bulk edit mode', () => {
    renderEditor({ id: 'bulk-edit', isBulkEdit: true });

    expect(mockTourProps.visible).toBe(false);
  });

  it('ONB-29 reopens a completed create tour from the header help icon', () => {
    hasCompletedMock.mockReturnValue(true);
    const screen = renderEditor();
    expect(mockTourProps.visible).toBe(false);

    fireEvent.press(screen.getByTestId('register-transaction-tour-help'));

    expect(mockTourProps.visible).toBe(true);
    expect(mockTourProps.stepIndex).toBe(0);
  });

  it('ONB-29 also allows manual replay while editing', () => {
    const screen = renderEditor({ id: '42' });
    expect(mockTourProps.visible).toBe(false);

    fireEvent.press(screen.getByTestId('register-transaction-tour-help'));

    expect(mockTourProps.visible).toBe(true);
    expect(mockTourProps.stepIndex).toBe(0);
  });

  it('ONB-24/28 walks all four real step keys and persists finish', () => {
    renderEditor();

    act(() => mockTourProps.onNext());
    expect(REGISTER_TRANSACTION_TOUR_STEPS[mockTourProps.stepIndex].key).toBe(
      'amount'
    );
    act(() => mockTourProps.onNext());
    expect(REGISTER_TRANSACTION_TOUR_STEPS[mockTourProps.stepIndex].key).toBe(
      'category'
    );
    act(() => mockTourProps.onNext());
    expect(REGISTER_TRANSACTION_TOUR_STEPS[mockTourProps.stepIndex].key).toBe(
      'account'
    );

    act(() => mockTourProps.onFinish());
    expect(markCompletedMock).toHaveBeenCalledWith('user-1');
    expect(mockTourProps.visible).toBe(false);
  });

  it('ONB-28 persists skip and closes the tour', () => {
    renderEditor();

    act(() => mockTourProps.onSkip());

    expect(markCompletedMock).toHaveBeenCalledWith('user-1');
    expect(mockTourProps.visible).toBe(false);
  });

  it('ONB-24/26 attaches all four target refs and restores top scroll after type', () => {
    const screen = renderEditor();

    expect(screen.getByTestId('register-tour-target-type')).toBeTruthy();
    const amountTarget = screen.getByTestId('register-tour-target-amount');
    expect(amountTarget).toBeTruthy();
    expect(amountTarget.props.style).toMatchObject({
      position: 'absolute',
      width: 180,
      height: Platform.OS === 'ios' ? 40 : 48,
    });
    expect(amountTarget.props.pointerEvents).toBe('none');
    expect(screen.getByTestId('register-tour-target-category')).toBeTruthy();
    expect(screen.getByTestId('register-tour-target-account')).toBeTruthy();
    expect(mockTourProps.targets.type.current).toBeTruthy();
    expect(mockTourProps.targets.amount.current).toBeTruthy();
    expect(mockTourProps.targets.category.current).toBeTruthy();
    expect(mockTourProps.targets.account.current).toBeTruthy();

    act(() => mockTourProps.onNext());
    expect(mockScrollTo).toHaveBeenCalledWith({ y: 0, animated: false });
  });

  it('ONB-30 preserves form submission and its DEBIT payload while the tour is active', async () => {
    const screen = renderEditor();
    expect(mockTourProps.visible).toBe(true);

    fireEvent.press(screen.getByTestId('select-category'));
    fireEvent.changeText(screen.getByTestId('input-description'), 'Mercado');
    fireEvent.changeText(screen.getByTestId('input-amount'), '12.50');
    act(() => mockTourProps.onNext());
    expect(mockTourProps.visible).toBe(true);
    expect(mockTourProps.stepIndex).toBe(1);
    fireEvent.press(screen.getByTestId('submit-transaction'));

    await waitFor(() => expect(mockCreateTransaction).toHaveBeenCalledTimes(1));
    const payload = mockCreateTransaction.mock.calls[0][0];
    expect(payload.description).toBe('Mercado');
    expect(payload.amount).toBe(-12.5);
    expect(payload.type).toBe('DEBIT');
    expect(payload.account_id).toBe('1');
    expect(payload.category_id).toBe('cat-1');
    expect(payload.user_id).toBe('user-1');
  });
});
