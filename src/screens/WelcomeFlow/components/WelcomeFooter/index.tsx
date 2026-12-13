import React, { ReactNode } from 'react';
import {
  Footer,
  IndicatorSlot,
  PrimaryContainer,
  PrimaryLabel,
  SecondaryButton,
  SecondaryContent,
  SecondaryLabel,
  SecondarySlot,
} from './styles';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  FadeInDown,
  FadeOutDown,
  FadeOutUp,
} from 'react-native-reanimated';

import { Button } from '@components/Button';

type Props = {
  footerTestID: string;
  indicatorTestID: string;
  primaryContainerTestID: string;
  indicator?: ReactNode;
  primaryLabel: string;
  onPrimaryPress: () => void;
  secondaryLabel?: string;
  onSecondaryPress?: () => void;
};

export function WelcomeFooter({
  footerTestID,
  indicatorTestID,
  primaryContainerTestID,
  indicator = null,
  primaryLabel,
  onPrimaryPress,
  secondaryLabel = '',
  onSecondaryPress = undefined,
}: Props) {
  const { bottom } = useSafeAreaInsets();

  return (
    <Footer
      testID={footerTestID}
      style={{ paddingBottom: Math.max(bottom, 16) }}
    >
      <IndicatorSlot testID={indicatorTestID}>{indicator}</IndicatorSlot>

      <PrimaryContainer testID={primaryContainerTestID}>
        <Button.Root
          testID='welcome-footer-primary-button'
          onPress={onPrimaryPress}
          style={{
            width: '100%',
            minHeight: 54,
            maxHeight: 54,
            borderRadius: 999,
            backgroundColor: '#FFA500',
            overflow: 'hidden',
          }}
        >
          <Animated.View
            key={primaryLabel}
            entering={FadeInDown.duration(220)}
            exiting={FadeOutUp.duration(150)}
          >
            <PrimaryLabel testID='welcome-footer-primary-label'>
              {primaryLabel}
            </PrimaryLabel>
          </Animated.View>
        </Button.Root>
      </PrimaryContainer>

      <SecondarySlot testID='welcome-footer-secondary-slot'>
        {secondaryLabel && onSecondaryPress ? (
          <SecondaryContent
            key={secondaryLabel}
            entering={FadeInDown.duration(220)}
            exiting={FadeOutDown.duration(150)}
          >
            <SecondaryButton
              testID='welcome-footer-secondary-button'
              onPress={onSecondaryPress}
            >
              <SecondaryLabel>{secondaryLabel}</SecondaryLabel>
            </SecondaryButton>
          </SecondaryContent>
        ) : null}
      </SecondarySlot>
    </Footer>
  );
}
