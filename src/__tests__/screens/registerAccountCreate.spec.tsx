import React from 'react';
import { Alert } from 'react-native';

import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components/native';

import lightTheme from '@themes/lightTheme';
import { RegisterAccount } from '@screens/RegisterAccount';
import api from '@api/api';

/* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow */
jest.mock('expo-router', () => ({ useFocusEffect: jest.fn() }));
jest.mock('@stores/userStorage', () => ({
  useUser: () => ({ id: 'user-1' }),
}));
jest.mock('@stores/currenciesStore', () => ({
  useCurrenciesStore: (selector: any) =>
    selector({
      currencies: [
        { id: 1, name: 'Real Brasileiro', code: 'BRL', symbol: 'R$' },
      ],
    }),
}));
jest.mock('@api/api', () => ({
  __esModule: true,
  default: { post: jest.fn(), patch: jest.fn(), get: jest.fn() },
}));
jest.mock('react-native-select-dropdown', () => {
  const React = require('react');
  const { TouchableOpacity } = require('react-native');
  return {
    __esModule: true,
    default: ({ onSelect }: any) => (
      <TouchableOpacity
        testID='account-type-wallet'
        onPress={() => onSelect('Carteira')}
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
            value={String(value ?? '')}
          />
        )}
      />
    ),
  };
});
jest.mock('@components/Button', () => {
  const React = require('react');
  const { Text, TouchableOpacity } = require('react-native');
  return {
    Button: {
      Root: ({ children, onPress }: any) => (
        <TouchableOpacity testID='submit-account' onPress={onPress}>
          {children}
        </TouchableOpacity>
      ),
      Text: ({ text }: any) => <Text>{text}</Text>,
    },
  };
});
jest.mock('@components/ButtonToggle', () => ({ ButtonToggle: () => null }));
jest.mock('@components/SelectButton', () => ({ SelectButton: () => null }));
jest.mock('@components/Modals/ModalViewSelection', () => ({
  ModalViewSelection: () => null,
}));
jest.mock('@screens/CurrencySelect', () => ({ CurrencySelect: () => null }));
jest.mock('@screens/InstitutionSelect', () => ({ InstitutionSelect: () => null }));
/* eslint-enable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow */

const mockPost = api.post as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  mockPost.mockResolvedValue({ status: 200 });
});

describe('RegisterAccount creation return (SCR-07)', () => {
  it('closes the account creation when the success alert back action is pressed', async () => {
    const closeAccount = jest.fn();
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const screen = render(
      <ThemeProvider theme={lightTheme}>
        <RegisterAccount id='' closeAccount={closeAccount} />
      </ThemeProvider>
    );

    fireEvent.changeText(screen.getByTestId('input-name'), 'Carteira nova');
    fireEvent.press(screen.getByTestId('account-type-wallet'));
    fireEvent.press(screen.getByTestId('submit-account'));

    await waitFor(() =>
      expect(mockPost).toHaveBeenCalledWith(
        'account',
        expect.objectContaining({ name: 'Carteira nova', type: 'WALLET' })
      )
    );
    const successCall = alertSpy.mock.calls.find(
      ([title]) => title === 'Cadastro de Conta'
    );
    const backButton = successCall?.[2]?.find(
      (button) => button.text === 'Voltar para a tela anterior'
    );

    expect(backButton).toBeDefined();
    act(() => backButton?.onPress?.());

    expect(closeAccount).toHaveBeenCalledTimes(1);
    alertSpy.mockRestore();
  });
});
