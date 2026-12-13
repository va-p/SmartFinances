import React from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  StyleSheet,
} from 'react-native';

import { fireEvent, render, within } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components/native';
import { BankIcon } from 'phosphor-react-native/src/icons/Bank';
import { WalletIcon } from 'phosphor-react-native/src/icons/Wallet';
import { CreditCardIcon } from 'phosphor-react-native/src/icons/CreditCard';
import { CurrencyBtcIcon } from 'phosphor-react-native/src/icons/CurrencyBtc';

import lightTheme from '@themes/lightTheme';
import { AccountSelect } from '@screens/AccountSelect';
import { useAccountsQuery } from '@hooks/useAccountsQuery';
import { useUserConfigs } from '@stores/userConfigsStorage';
import { useQuotes } from '@stores/quotesStorage';
import { AccountProps } from '@interfaces/accounts';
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

const mockAccountsQuery = useAccountsQuery as jest.Mock;
const mockUserConfigs = useUserConfigs as unknown as jest.Mock;
const mockQuotes = useQuotes as unknown as jest.Mock;
const refetchAccounts = jest.fn();
const mockRegisterAccountModal = { present: jest.fn(), dismiss: jest.fn() };
let mockRegisterAccountModalProps: any;
let mockRegisterAccountProps: any;

/* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow */
jest.mock('@components/Modals/ModalView', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    ModalView: (props: any) => {
      const { bottomSheetRef, children } = props;
      mockRegisterAccountModalProps = props;
      React.useImperativeHandle(
        bottomSheetRef,
        () => mockRegisterAccountModal,
        []
      );
      return <View>{children}</View>;
    },
  };
});
jest.mock('@screens/RegisterAccount', () => ({
  RegisterAccount: (props: any) => {
    mockRegisterAccountProps = props;
    return null;
  },
}));
/* eslint-enable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow */

const brl = { id: 1, name: 'Real', code: 'BRL', symbol: 'R$' } as const;
const usd = { id: 2, name: 'Dólar', code: 'USD', symbol: '$' } as const;
const cdbData = {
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

function cdb(
  id: number,
  balance: number,
  institutionId = 'inst-1',
  currency: AccountProps['currency'] = brl
): InvestmentAccount {
  return {
    id,
    name: 'CDB - NU FINANCEIRA S.A.',
    currency,
    type: 'INVESTMENTS',
    balance,
    initialAmount: null,
    institution: { id: institutionId, name: institutionId },
    investmentData: { ...cdbData },
  };
}

const bank: AccountProps = {
  id: 10,
  name: 'Conta corrente',
  currency: brl,
  type: 'BANK',
  subtype: 'CHECKING_ACCOUNT',
  balance: 1000,
  initialAmount: null,
  institution: { id: 'inst-1', name: 'Nubank' },
};
const manualInvestment: InvestmentAccount = {
  id: 90,
  name: 'Tesouro Direto',
  currency: brl,
  type: 'INVESTMENTS',
  balance: 500,
  initialAmount: null,
  institution: { id: 'inst-1', name: 'Nubank' },
  investmentData: null,
};
const accounts: InvestmentAccount[] = [
  bank,
  cdb(88, 700.06),
  cdb(89, 250.02),
  manualInvestment,
  cdb(91, 100, 'inst-2'),
  { ...bank, id: 11, name: 'Conta oculta', hide: true },
  { ...bank, id: 12, name: 'Reserva virtual', isVirtual: true },
];
const groupTestID = 'account-select-group-inst-1:FIXED_INCOME|CDB|CDI|100';

function renderSelect(
  data: InvestmentAccount[] | undefined = accounts,
  props: Partial<React.ComponentProps<typeof AccountSelect>> = {}
) {
  mockAccountsQuery.mockReturnValue({
    data,
    isLoading: false,
    isRefetching: false,
    isError: false,
    refetch: refetchAccounts,
  });
  const setAccount = jest.fn();
  const closeSelectAccount = jest.fn();
  const screen = render(
    <ThemeProvider theme={lightTheme}>
      <AccountSelect
        account={{ ...bank, id: 0 }}
        setAccount={setAccount}
        closeSelectAccount={closeSelectAccount}
        {...props}
      />
    </ThemeProvider>
  );
  return { screen, setAccount, closeSelectAccount };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockRegisterAccountModalProps = undefined;
  mockRegisterAccountProps = undefined;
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

describe('AccountSelect investment cards (ASEL-01..04, ASEL-10)', () => {
  it('renders simple and singleton accounts as cards and groups only repeated accounts within one institution', () => {
    const { screen } = renderSelect();

    expect(screen.getByTestId('account-select-account-10')).toBeTruthy();
    expect(screen.getByTestId('account-select-account-90')).toBeTruthy();
    expect(screen.getByTestId('account-select-account-91')).toBeTruthy();
    expect(screen.getByTestId(groupTestID)).toBeTruthy();
    expect(screen.getByText('CDB · 100.00% CDI (2)')).toBeTruthy();
    expect(screen.getByText('R$ 1.000,00')).toBeTruthy();
    expect(screen.getByText('R$ 950,08')).toBeTruthy();
    expect(screen.queryByTestId('account-select-account-88')).toBeNull();
    expect(screen.queryByTestId('account-select-account-89')).toBeNull();
  });

  it('uses the icon that matches each account type', () => {
    const wallet = { ...bank, id: 13, type: 'WALLET' as const };
    const crypto = {
      ...bank,
      id: 14,
      type: 'CRYPTOCURRENCY_WALLET' as const,
    };
    const credit = {
      ...bank,
      id: 15,
      type: 'CREDIT' as const,
      subtype: 'CREDIT_CARD' as const,
    };
    const { screen } = renderSelect([
      bank,
      manualInvestment,
      wallet,
      crypto,
      credit,
    ]);

    expect(
      within(screen.getByTestId('account-select-account-10')).UNSAFE_getByType(
        BankIcon
      )
    ).toBeTruthy();
    expect(
      within(screen.getByTestId('account-select-account-90')).UNSAFE_getByType(
        BankIcon
      )
    ).toBeTruthy();
    expect(
      within(screen.getByTestId('account-select-account-13')).UNSAFE_getByType(
        WalletIcon
      )
    ).toBeTruthy();
    expect(
      within(screen.getByTestId('account-select-account-14')).UNSAFE_getByType(
        CurrencyBtcIcon
      )
    ).toBeTruthy();
    expect(
      within(screen.getByTestId('account-select-account-15')).UNSAFE_getByType(
        CreditCardIcon
      )
    ).toBeTruthy();
  });

  it('expands and collapses all members without selecting, then returns the original account and closes once', () => {
    const { screen, setAccount, closeSelectAccount } = renderSelect();
    const group = screen.getByTestId(groupTestID);

    fireEvent.press(group);
    expect(setAccount).not.toHaveBeenCalled();
    expect(closeSelectAccount).not.toHaveBeenCalled();
    expect(screen.getByTestId('account-select-account-88')).toBeTruthy();
    expect(screen.getByTestId('account-select-account-89')).toBeTruthy();

    fireEvent.press(group);
    expect(screen.queryByTestId('account-select-account-88')).toBeNull();
    fireEvent.press(group);
    fireEvent.press(screen.getByTestId('account-select-account-88'));

    expect(setAccount).toHaveBeenCalledTimes(1);
    expect(setAccount).toHaveBeenCalledWith(accounts[1]);
    expect(setAccount.mock.calls[0][0].balance).toBe(700.06);
    expect(closeSelectAccount).toHaveBeenCalledTimes(1);
  });

  it('reveals every member when a group has more than three accounts', () => {
    const many = [cdb(1, 10), cdb(2, 20), cdb(3, 30), cdb(4, 40)];
    const { screen } = renderSelect(many);

    fireEvent.press(screen.getByTestId(groupTestID));

    [1, 2, 3, 4].forEach((id) => {
      expect(screen.getByTestId(`account-select-account-${id}`)).toBeTruthy();
    });
  });

  it('converts each member before summing a mixed-currency group and formats the member in its own currency', () => {
    const mixed = [cdb(1, 100, 'inst-1', usd), cdb(2, 200)];
    const { screen } = renderSelect(mixed);

    expect(screen.getByText('R$ 700,00')).toBeTruthy();
    fireEvent.press(screen.getByTestId(groupTestID));
    expect(screen.getByText('US$ 100,00')).toBeTruthy();
    expect(screen.getByText('(R$ 500,00)')).toBeTruthy();
  });

  it('masks account and group amounts while preserving their labels', () => {
    mockUserConfigs.mockReturnValue({ hideAmount: true, baseCurrency: brl });
    const { screen } = renderSelect();

    expect(screen.getByText('Conta corrente')).toBeTruthy();
    expect(screen.getByText('CDB · 100.00% CDI (2)')).toBeTruthy();
    expect(screen.queryByText('R$ 1.000,00')).toBeNull();
    expect(screen.queryByText('R$ 950,08')).toBeNull();
    expect(screen.getAllByText('•••••').length).toBeGreaterThanOrEqual(2);
  });
});

describe('AccountSelect query contract (ASEL-06, ASEL-09)', () => {
  it('excludes hidden and virtual accounts and preserves the default empty message', () => {
    const { screen } = renderSelect([
      { ...bank, id: 11, hide: true },
      { ...bank, id: 12, isVirtual: true },
    ]);

    expect(screen.queryByTestId('account-select-account-11')).toBeNull();
    expect(screen.queryByTestId('account-select-account-12')).toBeNull();
    expect(
      screen.getByText(
        'Nenhuma conta criada ainda. Crie suas contas antes de adicionar as transações.'
      )
    ).toBeTruthy();
  });

  it('shows the loading indicator while accounts load', () => {
    mockAccountsQuery.mockReturnValue({
      data: undefined,
      isLoading: true,
      isRefetching: false,
      isError: false,
      refetch: refetchAccounts,
    });
    const screen = render(
      <ThemeProvider theme={lightTheme}>
        <AccountSelect setAccount={jest.fn()} />
      </ThemeProvider>
    );

    expect(screen.UNSAFE_getByType(ActivityIndicator)).toBeTruthy();
  });

  it('alerts the existing connection retry message when the query fails', () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    mockAccountsQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      isRefetching: false,
      isError: true,
      refetch: refetchAccounts,
    });
    render(
      <ThemeProvider theme={lightTheme}>
        <AccountSelect setAccount={jest.fn()} />
      </ThemeProvider>
    );

    expect(alertSpy).toHaveBeenCalledWith(
      'Contas',
      'Não foi possível buscar as suas contas. Verifique sua conexão com a internet e tente novamente.'
    );
    alertSpy.mockRestore();
  });

  it('refetches accounts on pull-to-refresh', () => {
    const { screen } = renderSelect();

    fireEvent(screen.UNSAFE_getByType(RefreshControl), 'refresh');

    expect(refetchAccounts).toHaveBeenCalledTimes(1);
  });
});

describe('AccountSelect creation shortcut (SCR-01/03/05)', () => {
  it('opens creation from a 16px empty-list footer and returns to a refreshed selection', () => {
    const { screen, closeSelectAccount } = renderSelect([]);

    expect(
      screen.getByText(
        'Nenhuma conta criada ainda. Crie suas contas antes de adicionar as transações.'
      )
    ).toBeTruthy();
    expect(
      StyleSheet.flatten(
        screen.getByTestId('account-select-create-footer').props.style
      )
    ).toMatchObject({
      paddingBottom: 16,
      paddingLeft: 16,
      paddingRight: 16,
      paddingTop: 16,
    });

    fireEvent.press(screen.getByText('Criar Conta Manual'));

    expect(mockRegisterAccountModal.present).toHaveBeenCalledTimes(1);
    expect(mockRegisterAccountModalProps).toMatchObject({
      title: 'Criar Conta Manual',
    });
    expect(mockRegisterAccountProps).toMatchObject({ id: '' });
    expect(closeSelectAccount).not.toHaveBeenCalled();

    mockRegisterAccountProps.closeAccount();

    expect(mockRegisterAccountModal.dismiss).toHaveBeenCalledTimes(1);
    expect(refetchAccounts).toHaveBeenCalledTimes(1);
    expect(closeSelectAccount).not.toHaveBeenCalled();
  });
});
