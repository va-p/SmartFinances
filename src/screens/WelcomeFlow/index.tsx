import React, { ComponentType, ReactNode, useCallback, useState } from 'react';

import { Container, SkipButton, SkipText, StepContent } from './styles';

import { Screen } from '@components/Screen';
import { Gradient } from '@components/Gradient';
import { StepIndicator } from '@components/StepIndicator';

import { Welcome } from '@screens/Welcome';
import { WelcomeAutomation } from '@screens/WelcomeAutomation';
import { WelcomeBaseCurrency } from '@screens/WelcomeBaseCurrency';

import { markWelcomeScreenSeenLocally } from '@utils/onboardingStorage';

export type WelcomeStepProps = {
  // Advance to the next step. Undefined on the last (auth) step, which owns
  // its own actions (Login / Criar conta).
  onNext?: () => void;
  // Shell-owned pagination, rendered by each step before its actions.
  indicator?: ReactNode;
};

export type WelcomeStep = {
  key: string;
  Component: ComponentType<WelcomeStepProps>;
};

// Ordered onboarding steps: brand intro, subscriber education, then the
// base-currency selection + auth terminal step (AD-004).
export const WELCOME_STEPS: WelcomeStep[] = [
  { key: 'welcome', Component: Welcome },
  { key: 'automation', Component: WelcomeAutomation },
  { key: 'base-currency', Component: WelcomeBaseCurrency },
];

type Props = {
  steps?: WelcomeStep[];
};

export function WelcomeFlow({ steps = WELCOME_STEPS }: Props) {
  const [activeStep, setActiveStep] = useState(0);

  const lastIndex = steps.length - 1;
  const currentStep = activeStep > lastIndex ? lastIndex : activeStep;
  const { Component: ActiveStep } = steps[currentStep];

  const handleSelectStep = useCallback(
    (index: number) => {
      setActiveStep(Math.min(Math.max(index, 0), lastIndex));
    },
    [lastIndex]
  );

  const handleNext = useCallback(() => {
    handleSelectStep(currentStep + 1);
  }, [currentStep, handleSelectStep]);

  const handleSkip = useCallback(() => {
    markWelcomeScreenSeenLocally();
    handleSelectStep(lastIndex);
  }, [handleSelectStep, lastIndex]);

  const indicator = (
    <StepIndicator
      count={steps.length}
      active={currentStep}
      onSelect={handleSelectStep}
      testID='welcome-step'
    />
  );

  return (
    <Screen>
      <Gradient />

      <Container>
        {currentStep < lastIndex && (
          <SkipButton testID='welcome-skip' onPress={handleSkip}>
            <SkipText>Pular</SkipText>
          </SkipButton>
        )}

        <StepContent testID='welcome-step-content'>
          <ActiveStep
            onNext={currentStep < lastIndex ? handleNext : undefined}
            indicator={indicator}
          />
        </StepContent>
      </Container>
    </Screen>
  );
}
