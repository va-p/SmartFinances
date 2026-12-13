import React, {
  ComponentType,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  useWindowDimensions,
} from 'react-native';

import { Container, SkipButton, SkipText, StepContent } from './styles';

import { Screen } from '@components/Screen';
import { Gradient } from '@components/Gradient';
import { StepIndicator } from '@components/StepIndicator';
import { WelcomeFooter } from '@screens/WelcomeFlow/components/WelcomeFooter';

import { useRouter } from 'expo-router';

import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';

import { Welcome } from '@screens/Welcome';
import { WelcomeAutomation } from '@screens/WelcomeAutomation';
import { WelcomeBaseCurrency } from '@screens/WelcomeBaseCurrency';

import { markWelcomeScreenSeenLocally } from '@utils/onboardingStorage';

export type WelcomeStepProps = {
  // Advance to the next step. Undefined on the terminal step.
  onNext?: () => void;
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
  const router = useRouter();

  const lastIndex = steps.length - 1;
  const currentStep = activeStep > lastIndex ? lastIndex : activeStep;
  const { width } = useWindowDimensions();
  const pageWidth = Math.max(width, 1);
  const scrollRef = useRef<ScrollView>(null);
  const scrollX = useSharedValue(0);
  const currentStepRef = useRef(currentStep);
  currentStepRef.current = currentStep;

  const handleScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({
      x: currentStepRef.current * pageWidth,
      animated: false,
    });
    scrollX.value = currentStepRef.current * pageWidth;
  }, [pageWidth, scrollX]);

  const handleSelectStep = useCallback(
    (index: number) => {
      const target = Math.min(Math.max(index, 0), lastIndex);
      scrollRef.current?.scrollTo({ x: target * pageWidth, animated: true });
    },
    [lastIndex, pageWidth]
  );

  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const target = Math.round(event.nativeEvent.contentOffset.x / pageWidth);
      setActiveStep(Math.min(Math.max(target, 0), lastIndex));
    },
    [lastIndex, pageWidth]
  );

  const handleNext = useCallback(() => {
    handleSelectStep(currentStep + 1);
  }, [currentStep, handleSelectStep]);

  const handleSkip = useCallback(() => {
    markWelcomeScreenSeenLocally();
    handleSelectStep(lastIndex);
  }, [handleSelectStep, lastIndex]);

  const handleSignIn = useCallback(() => {
    markWelcomeScreenSeenLocally();
    router.navigate('/signIn');
  }, [router]);

  const handleSignUp = useCallback(() => {
    markWelcomeScreenSeenLocally();
    router.navigate('/signUp');
  }, [router]);

  const indicator = (
    <StepIndicator
      count={steps.length}
      active={currentStep}
      onSelect={handleSelectStep}
      scrollX={scrollX}
      pageWidth={pageWidth}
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

        <Animated.ScrollView
          ref={scrollRef}
          testID='welcome-pager'
          horizontal
          pagingEnabled
          snapToInterval={pageWidth}
          decelerationRate='fast'
          disableIntervalMomentum
          showsHorizontalScrollIndicator={false}
          onScroll={handleScroll}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          scrollEventThrottle={16}
          style={{ flex: 1 }}
        >
          {steps.map(({ key, Component }, index) => (
            <StepContent
              key={key}
              testID={`welcome-step-content-${key}`}
              style={{ width: pageWidth }}
            >
              <Component
                onNext={index < lastIndex ? handleNext : undefined}
              />
            </StepContent>
          ))}
        </Animated.ScrollView>

        <WelcomeFooter
          footerTestID='welcome-footer'
          indicatorTestID='welcome-footer-indicator'
          primaryContainerTestID='welcome-footer-primary'
          indicator={indicator}
          primaryLabel={
            currentStep === lastIndex ? 'Criar uma conta' : 'Continuar'
          }
          onPrimaryPress={
            currentStep === lastIndex ? handleSignUp : handleNext
          }
          secondaryLabel={
            currentStep === lastIndex ? 'Já tenho conta / Login' : undefined
          }
          onSecondaryPress={
            currentStep === lastIndex ? handleSignIn : undefined
          }
        />
      </Container>
    </Screen>
  );
}
