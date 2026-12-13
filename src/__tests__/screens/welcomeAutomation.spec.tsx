/* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow, react/function-component-definition */
import React from 'react';
import { Text } from 'react-native';

import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components';

import lightTheme from '@themes/lightTheme';
import { WelcomeAutomation } from '@screens/WelcomeAutomation';

jest.mock('react-native-svg', () => {
  const React = require('react');
  const { View } = require('react-native');
  const Svg = ({ children, ...props }: any) => <View {...props}>{children}</View>;

  return {
    __esModule: true,
    default: Svg,
    Path: View,
    Rect: View,
  };
});

jest.mock('phosphor-react-native/src/icons/Bank', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return { BankIcon: () => <Text testID='welcome-bank-icon'>bank-icon</Text> };
});
jest.mock('phosphor-react-native/src/icons/CreditCard', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return {
    CreditCardIcon: () => <Text testID='welcome-card-icon'>card-icon</Text>,
  };
});
jest.mock('phosphor-react-native/src/icons/TrendUp', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return {
    TrendUpIcon: () => <Text testID='welcome-trend-icon'>trend-icon</Text>,
  };
});

const renderStep = (onNext = jest.fn(), indicator = <Text>dots</Text>) =>
  render(
    <ThemeProvider theme={lightTheme}>
      <WelcomeAutomation onNext={onNext} indicator={indicator} />
    </ThemeProvider>
  );

describe('WelcomeAutomation', () => {
  it('ONB-09 renders the subscriber badge, exact title and exact subtitle', () => {
    const screen = renderStep();

    expect(screen.getByText('EXCLUSIVO ASSINANTES')).toBeTruthy();
    expect(
      screen.getByText('Conecte seus bancos e automatize tudo.')
    ).toBeTruthy();
    expect(
      screen.getByText(
        'Sincronize contas bancárias, cartões e investimentos para importar e categorizar transações automaticamente.'
      )
    ).toBeTruthy();
  });

  it('ONB-08 renders all three connected sources and the cash-flow amount', () => {
    const screen = renderStep();

    expect(screen.getByText('Banco')).toBeTruthy();
    expect(screen.getByText('Cartão')).toBeTruthy();
    expect(screen.getByText('Investimentos')).toBeTruthy();
    expect(screen.getByText('Fluxo de Caixa')).toBeTruthy();
    expect(screen.getByText('R$ 0,00')).toBeTruthy();
  });

  it('ONB-08 renders the source cards, dashed connectors and chart illustration', () => {
    const screen = renderStep();

    expect(screen.getByTestId('welcome-automation-source-bank')).toBeTruthy();
    expect(screen.getByTestId('welcome-automation-source-card')).toBeTruthy();
    expect(
      screen.getByTestId('welcome-automation-source-investments')
    ).toBeTruthy();
    expect(screen.getByTestId('welcome-bank-icon')).toBeTruthy();
    expect(screen.getByTestId('welcome-card-icon')).toBeTruthy();
    expect(screen.getByTestId('welcome-trend-icon')).toBeTruthy();

    const connectors = screen.getByTestId('welcome-automation-connectors');
    expect(connectors.props.children[0].props.d).toBe(
      'M160 82 L160 181 M60 137 C60 168 95 164 120 181 M260 137 C260 168 225 164 200 181'
    );
    expect(connectors.props.children[0].props.strokeDasharray).toBe('6 6');
    expect(screen.getByTestId('welcome-automation-chart')).toBeTruthy();
  });

  it('ONB-02 places the shell indicator immediately before Continue', () => {
    const screen = renderStep();
    const actions = screen.getByTestId('welcome-automation-actions');
    const children = React.Children.toArray(actions.props.children) as Array<
      React.ReactElement<{ testID: string }>
    >;

    expect(children.map((child) => child.props.testID)).toEqual([
      'welcome-automation-indicator',
      'welcome-automation-continue',
    ]);
  });

  it('ONB-07 advances exactly once when Continue is pressed', () => {
    const onNext = jest.fn();
    const screen = renderStep(onNext);

    fireEvent.press(screen.getByText('Continuar'));

    expect(onNext).toHaveBeenCalledTimes(1);
  });
});
