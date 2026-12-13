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
import { FadeIn } from 'react-native-reanimated';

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

      <PrimaryContainer
        key={primaryLabel}
        testID={primaryContainerTestID}
        entering={FadeIn.duration(160)}
      >
        <Button.Root
          testID='welcome-footer-primary-button'
          onPress={onPrimaryPress}
          style={{
            width: '100%',
            minHeight: 54,
            maxHeight: 54,
            borderRadius: 999,
            backgroundColor: '#FFA500',
          }}
        >
          <PrimaryLabel testID='welcome-footer-primary-label'>
            {primaryLabel}
          </PrimaryLabel>
        </Button.Root>
      </PrimaryContainer>

      <SecondarySlot testID='welcome-footer-secondary-slot'>
        <SecondaryContent
          key={secondaryLabel || 'empty'}
          entering={FadeIn.duration(160)}
        >
          {secondaryLabel && onSecondaryPress ? (
            <SecondaryButton
              testID='welcome-footer-secondary-button'
              onPress={onSecondaryPress}
            >
              <SecondaryLabel>{secondaryLabel}</SecondaryLabel>
            </SecondaryButton>
          ) : null}
        </SecondaryContent>
      </SecondarySlot>
    </Footer>
  );
}
