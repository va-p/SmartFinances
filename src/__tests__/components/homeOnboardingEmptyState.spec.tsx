import React from 'react';
import { StyleSheet } from 'react-native';

import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components';

import lightTheme from '@themes/lightTheme';
import {
  OnboardingEmptyState,
  shouldShowHomeOnboarding,
} from '@screens/Home/components/OnboardingEmptyState';

const renderCards = (
  onAddTransaction = jest.fn(),
  onConnectInstitution = jest.fn()
) =>
  render(
    <ThemeProvider theme={lightTheme}>
      <OnboardingEmptyState
        onAddTransaction={onAddTransaction}
        onConnectInstitution={onConnectInstitution}
      />
    </ThemeProvider>
  );

const eligible = {
  transactions: [] as unknown[],
  isLoading: false,
  isError: false,
  searchQuery: '',
};

describe('OnboardingEmptyState', () => {
  it('ONB-13 renders the exact manual title, subtitle and CTA', () => {
    const screen = renderCards();

    expect(screen.getByText('Registre sua primeira transação')).toBeTruthy();
    expect(
      screen.getByText(
        'Sua conta Carteira já está pronta. Adicione um gasto ou receita em segundos.'
      )
    ).toBeTruthy();
    expect(screen.getByText('Adicionar Transação')).toBeTruthy();
  });

  it('ONB-15 renders the exact automatic title, subtitle, Premium badge and link', () => {
    const screen = renderCards();

    expect(screen.getByText('Importar automaticamente')).toBeTruthy();
    expect(
      screen.getByText(
        'Conecte seu banco, cartão ou corretora e importe pelo Open Finance.'
      )
    ).toBeTruthy();
    expect(screen.getByText('Premium')).toBeTruthy();
    expect(screen.getByText('Conectar instituição >')).toBeTruthy();
    expect(
      StyleSheet.flatten(
        screen.getByTestId('home-onboarding-premium-badge').props.style
      )
    ).toMatchObject({ position: 'absolute', top: 18, right: 18 });
  });

  it('ONB-13 applies the subtle amber border and literal #FFA500 button color', () => {
    const screen = renderCards();

    expect(
      StyleSheet.flatten(
        screen.getByTestId('home-onboarding-manual-card').props.style
      )
    ).toMatchObject({
      borderWidth: 1,
      borderColor: 'rgba(255, 165, 0, 0.45)',
    });
    expect(
      StyleSheet.flatten(
        screen.getByTestId('home-onboarding-add-button').props.style
      )
    ).toMatchObject({ backgroundColor: '#FFA500' });
  });

  it('ONB-14 invokes the manual add callback exactly once', () => {
    const onAddTransaction = jest.fn();
    const screen = renderCards(onAddTransaction);

    fireEvent.press(screen.getByText('Adicionar Transação'));

    expect(onAddTransaction).toHaveBeenCalledTimes(1);
  });

  it('ONB-16/17 invokes the institution callback exactly once', () => {
    const onConnectInstitution = jest.fn();
    const screen = renderCards(jest.fn(), onConnectInstitution);

    fireEvent.press(screen.getByText('Conectar instituição >'));

    expect(onConnectInstitution).toHaveBeenCalledTimes(1);
  });

  it('ONB-12 accepts a successful globally empty result without search', () => {
    expect(shouldShowHomeOnboarding(eligible)).toBe(true);
    expect(
      shouldShowHomeOnboarding({ ...eligible, searchQuery: '   ' })
    ).toBe(true);
  });

  it('ONB-18 rejects a populated global result even when a period filter is empty', () => {
    expect(
      shouldShowHomeOnboarding({
        ...eligible,
        transactions: [{ id: 'existing-transaction' }],
      })
    ).toBe(false);
  });

  it('ONB-20 rejects an empty result while loading', () => {
    expect(
      shouldShowHomeOnboarding({ ...eligible, isLoading: true })
    ).toBe(false);
  });

  it('ONB-20 rejects an empty result with a query error', () => {
    expect(
      shouldShowHomeOnboarding({ ...eligible, isError: true })
    ).toBe(false);
  });

  it('ONB-19/20 rejects an active search and an undefined query result', () => {
    expect(
      shouldShowHomeOnboarding({ ...eligible, searchQuery: 'mercado' })
    ).toBe(false);
    expect(
      shouldShowHomeOnboarding({ ...eligible, transactions: undefined })
    ).toBe(false);
  });
});
