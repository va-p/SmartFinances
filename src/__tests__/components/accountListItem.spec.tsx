import React from 'react';

import { render } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components/native';
import { BankIcon } from 'phosphor-react-native/src/icons/Bank';
import { CaretRightIcon } from 'phosphor-react-native/src/icons/CaretRight';
import { CheckCircleIcon } from 'phosphor-react-native/src/icons/CheckCircle';

import lightTheme from '@themes/lightTheme';
import { AccountListItem } from '@components/AccountListItem';
import { AccountProps } from '@interfaces/accounts';

const account: AccountProps = {
  id: 10,
  name: 'Conta corrente',
  currency: { id: 1, name: 'Real', code: 'BRL', symbol: 'R$' },
  type: 'BANK',
  balance: 'R$ 1.000,00',
  initialAmount: null,
};

function renderItem(isActive?: boolean) {
  return render(
    <ThemeProvider theme={lightTheme}>
      <AccountListItem
        data={account}
        index={0}
        icon={<BankIcon />}
        isActive={isActive}
      />
    </ThemeProvider>
  );
}

describe('AccountListItem selection state (ASEL-05)', () => {
  it('keeps the chevron when the account is not selected', () => {
    const screen = renderItem();

    expect(screen.UNSAFE_getByType(CaretRightIcon)).toBeTruthy();
    expect(screen.UNSAFE_queryByType(CheckCircleIcon)).toBeNull();
  });

  it('shows a check instead of the chevron when the account is selected', () => {
    const screen = renderItem(true);

    expect(screen.UNSAFE_getByType(CheckCircleIcon)).toBeTruthy();
    expect(screen.UNSAFE_queryByType(CaretRightIcon)).toBeNull();
  });
});
