import React from 'react';
import { StyleSheet } from 'react-native';

import { render } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components/native';

import lightTheme from '@themes/lightTheme';
import {
  LinkedAccountBalance,
  LinkedAccountName,
  LinkedAccountRow,
} from '@screens/GoalDetails/styles';

describe('GoalDetails linked account balance layout', () => {
  it('keeps the full balance visible while the long account name uses the flexible space', () => {
    const screen = render(
      <ThemeProvider theme={lightTheme}>
        <LinkedAccountRow>
          <LinkedAccountName>
            CDB - NU FINANCEIRA S.A. - SOCIEDADE DE CREDITO, FINANCIAMENTO E
            INVESTIMENTO
          </LinkedAccountName>
          <LinkedAccountBalance>R$ 15.774,85</LinkedAccountBalance>
        </LinkedAccountRow>
      </ThemeProvider>
    );

    const name = screen.getByText(/CDB - NU FINANCEIRA/);
    const balance = screen.getByText('R$ 15.774,85');

    expect(StyleSheet.flatten(name.props.style)).toMatchObject({
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 0,
    });
    expect(StyleSheet.flatten(balance.props.style)).toMatchObject({
      flexShrink: 0,
      marginLeft: 8,
    });
    expect(balance.props.children).toBe('R$ 15.774,85');
  });
});
