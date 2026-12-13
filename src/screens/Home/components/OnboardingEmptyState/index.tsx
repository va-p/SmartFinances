import React from 'react';

import {
  AutomaticCard,
  CardSubtitle,
  CardTitle,
  ConnectButton,
  ConnectLabel,
  Container,
  ManualButtonContainer,
  ManualCard,
  PremiumBadge,
  PremiumBadgeText,
} from './styles';

import { Button } from '@components/Button';

type Props = {
  onAddTransaction: () => void;
  onConnectInstitution: () => void;
};

type EligibilityInput = {
  transactions?: readonly unknown[];
  isLoading: boolean;
  isError: boolean;
  searchQuery: string;
};

export function shouldShowHomeOnboarding({
  transactions,
  isLoading,
  isError,
  searchQuery,
}: EligibilityInput): boolean {
  return (
    !isLoading &&
    !isError &&
    Array.isArray(transactions) &&
    transactions.length === 0 &&
    searchQuery.trim().length === 0
  );
}

export function OnboardingEmptyState({
  onAddTransaction,
  onConnectInstitution,
}: Props) {
  return (
    <Container testID='home-onboarding-empty-state'>
      <ManualCard testID='home-onboarding-manual-card'>
        <CardTitle>Registre sua primeira transação</CardTitle>
        <CardSubtitle>
          Sua conta Carteira já está pronta. Adicione um gasto ou receita em
          segundos.
        </CardSubtitle>

        <ManualButtonContainer>
          <Button.Root
            testID='home-onboarding-add-button'
            onPress={onAddTransaction}
            style={{
              minHeight: 48,
              maxHeight: 48,
              borderRadius: 24,
              backgroundColor: '#FFA500',
            }}
          >
            <Button.Text text='Adicionar Transação' />
          </Button.Root>
        </ManualButtonContainer>
      </ManualCard>

      <AutomaticCard>
        <PremiumBadge testID='home-onboarding-premium-badge'>
          <PremiumBadgeText>Premium</PremiumBadgeText>
        </PremiumBadge>

        <CardTitle>Importar automaticamente</CardTitle>
        <CardSubtitle>
          Conecte seu banco, cartão ou corretora e importe pelo Open Finance.
        </CardSubtitle>

        <ConnectButton
          testID='home-onboarding-connect'
          accessibilityRole='button'
          onPress={onConnectInstitution}
        >
          <ConnectLabel>Conectar instituição &gt;</ConnectLabel>
        </ConnectButton>
      </AutomaticCard>
    </Container>
  );
}
