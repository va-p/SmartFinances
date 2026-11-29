import React from 'react';
import { StyleSheet } from 'react-native';

import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components/native';

import lightTheme from '@themes/lightTheme';
import { Institutions } from '@screens/Institutions';
import { useInstitutionsQuery } from '@hooks/useInstitutionsQuery';

const mockInstitutionModal = { present: jest.fn(), dismiss: jest.fn() };

/* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow */
jest.mock('@hooks/useInstitutionsQuery', () => ({
  useInstitutionsQuery: jest.fn(),
}));

jest.mock('@hooks/useInstitutionMutations', () => ({
  useDeleteInstitutionMutation: () => ({ mutate: jest.fn() }),
}));

jest.mock('@hooks/useBottomTabBarHeight', () => ({
  useBottomTabBarHeight: () => 80,
}));

jest.mock('expo-router', () => ({
  useNavigation: () => ({ goBack: jest.fn() }),
}));

jest.mock('@components/Modals/ModalView', () => {
  const React = require('react');
  return {
    ModalView: ({ bottomSheetRef }: any) => {
      React.useImperativeHandle(bottomSheetRef, () => mockInstitutionModal);
      return null;
    },
  };
});

jest.mock('@screens/RegisterInstitution', () => ({
  RegisterInstitution: () => null,
}));
/* eslint-enable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow */

const mockInstitutionsQuery = useInstitutionsQuery as jest.Mock;

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={lightTheme}>{ui}</ThemeProvider>);

beforeEach(() => {
  jest.clearAllMocks();
  mockInstitutionsQuery.mockReturnValue({
    data: [],
    isLoading: false,
    isRefetching: false,
    refetch: jest.fn(),
  });
});

describe('Institutions', () => {
  // FTR-01 — the fixed footer follows the reference navbar offset, preserves
  // list spacing, and keeps the existing create action available.
  it('pins the add footer above the navbar and opens the registration modal', () => {
    const screen = renderWithTheme(<Institutions />);

    expect(
      StyleSheet.flatten(
        screen.getByTestId('add-institution-footer').props.style
      )
    ).toMatchObject({ position: 'absolute', bottom: 48 });
    expect(
      screen.getByTestId('institutions-list').props.contentContainerStyle
    ).toMatchObject({ paddingBottom: 96 });

    fireEvent.press(screen.getByText('Criar Nova Instituição'));
    expect(mockInstitutionModal.present).toHaveBeenCalledTimes(1);
  });
});
