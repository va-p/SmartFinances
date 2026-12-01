import React from 'react';

import { render } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components';

import lightTheme from '@themes/lightTheme';
import TransactionListItem from '@components/TransactionListItem';
import { AmountNotConverted } from '@components/TransactionListItem/styles';

import { TransactionProps } from '@interfaces/transactions';

const makeTransaction = (
  overrides: Partial<TransactionProps> = {}
): TransactionProps => ({
  id: 1,
  created_at: '2026-11-12T12:00:00.000Z',
  description: 'Resgate RDB',
  amount: 500,
  amount_formatted: 'R$ 500,00',
  currency: { id: 4, name: 'Real Brasileiro', code: 'BRL', symbol: 'R$' },
  type: 'CREDIT',
  account: {
    id: 10,
    name: 'Conta corrente',
    currency: { id: 4, name: 'Real Brasileiro', code: 'BRL', symbol: 'R$' },
    type: 'BANK',
    balance: 0,
    initialAmount: 0,
  },
  category: {
    id: 'cat-1',
    name: 'Sem categoria',
    icon: { id: 'icon-1', name: 'dots' },
    color: { id: 'color-1', color_code: '#000000' },
  },
  tags: [],
  user_id: 'user-1',
  ...overrides,
});

const renderItem = (data: TransactionProps) =>
  render(
    <ThemeProvider theme={lightTheme}>
      <TransactionListItem
        data={data}
        index={0}
        hideAmount={false}
        onPress={() => undefined}
      />
    </ThemeProvider>
  );

describe('TransactionListItem account DTO', () => {
  it('shows the bank name from canonical bankingIntegration', () => {
    const base = makeTransaction();
    const screen = renderItem(
      makeTransaction({
        account: {
          ...base.account,
          bankingIntegration: {
            id: 7,
            createdAt: 0,
            userId: 1,
            provider: 'OPENI',
            providerIntegrationId: 'provider-1',
            lastSyncDate: '2026-10-01T12:00:00.000Z',
            status: 'SYNCED',
            connectorId: 'connector-1',
            bankName: 'Nubank',
            access_status: 'ACTIVE',
          },
        },
      })
    );

    expect(screen.getByText('Nubank')).toBeTruthy();
    expect(screen.getByText('Conta corrente')).toBeTruthy();
  });
});

describe('TransactionListItem imported currency amounts', () => {
  it('ITC-05 shows the original USD and principal BRL amounts', () => {
    const screen = renderItem(
      makeTransaction({
        amount: -40,
        amount_formatted: 'US$ 40,00',
        amount_in_account_currency: 233.6,
        amount_in_account_currency_formatted: 'R$ 233,60',
        currency: { id: 2, name: 'US Dollar', code: 'USD', symbol: 'US$' },
      })
    );

    expect(screen.getByText('R$ 233,60')).toBeTruthy();
    expect(screen.getByText('US$ 40,00')).toBeTruthy();
  });

  it('ITC-05 renders only the original amount when conversion is absent', () => {
    const screen = renderItem(
      makeTransaction({
        amount: -40,
        amount_formatted: 'US$ 40,00',
        amount_in_account_currency: undefined,
        amount_in_account_currency_formatted: undefined,
        currency: { id: 2, name: 'US Dollar', code: 'USD', symbol: 'US$' },
      })
    );

    expect(screen.getByText('US$ 40,00')).toBeTruthy();
    expect(screen.UNSAFE_getByType(AmountNotConverted).props.children).toBeFalsy();
  });
});

describe('TransactionListItem with unlinked transfer legs (TRC-11)', () => {
  // The row must never touch link data: a null link renders the same row
  // as a linked leg. An unguarded `related_transaction.account` access
  // would throw here, so crash-free render IS the regression signal.
  it('renders an unlinked TRANSFER_DEBIT leg with the outflow icon', () => {
    const singleLeg = Object.assign(
      makeTransaction({ type: 'TRANSFER_DEBIT', amount: -300 }),
      { related_transaction_id: null }
    );

    const screen = renderItem(singleLeg);

    expect(screen.getByText('Resgate RDB')).toBeTruthy();
    expect(
      screen.UNSAFE_queryByProps({ name: 'arrow-up-outline' })
    ).toBeTruthy();
    expect(
      screen.UNSAFE_queryByProps({ name: 'arrow-down-outline' })
    ).toBeNull();
  });

  it('renders an unlinked TRANSFER_CREDIT leg with the inflow icon', () => {
    const singleLeg = Object.assign(
      makeTransaction({ type: 'TRANSFER_CREDIT', amount: 500 }),
      { related_transaction_id: null }
    );

    const screen = renderItem(singleLeg);

    expect(screen.getByText('Resgate RDB')).toBeTruthy();
    expect(
      screen.UNSAFE_queryByProps({ name: 'arrow-down-outline' })
    ).toBeTruthy();
    expect(
      screen.UNSAFE_queryByProps({ name: 'arrow-up-outline' })
    ).toBeNull();
  });
});
