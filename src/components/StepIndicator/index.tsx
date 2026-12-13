import React, { useEffect } from 'react';

import {
  StepIndicatorContainer,
  StepBulletsRow,
  StepBullet,
  StepDash,
  STEP_BULLET_SIZE,
  STEP_DASH_STRIDE,
  STEP_DASH_WIDTH,
} from './styles';

import {
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

type Props = {
  // Number of steps to indicate.
  count: number;
  // Zero-based index of the active step.
  active: number;
  // Called with the tapped step's index.
  onSelect: (index: number) => void;
  // Prefix for the indicator's testIDs (`${testID}-bullet-${index}`,
  // `${testID}-bullets-row`, `${testID}-dash`) so multiple instances in a
  // tree keep unique IDs; defaults to 'step'.
  testID?: string;
  // Continuous horizontal pager position. When supplied, the active pill
  // follows this value instead of waiting for a discrete active-step change.
  scrollX?: SharedValue<number>;
  pageWidth?: number;
};

// Step indicator with tappable bullets and an active pill. Static consumers
// animate between indices with a spring; horizontal pagers drive width and
// position continuously from scrollX, including programmatic scrollTo calls.
export function StepIndicator({
  count,
  active,
  onSelect,
  testID = 'step',
  scrollX = undefined,
  pageWidth = 1,
}: Props) {
  // The active-step dash slides between the bullet positions when the
  // active step changes.
  const dashTranslateX = useSharedValue(active * STEP_DASH_STRIDE);

  useEffect(() => {
    if (!scrollX) {
      dashTranslateX.value = withSpring(active * STEP_DASH_STRIDE);
    }
  }, [active, dashTranslateX, scrollX]);

  const dashAnimatedStyle = useAnimatedStyle(() => {
    if (!scrollX) {
      return {
        width: STEP_DASH_WIDTH,
        transform: [{ translateX: dashTranslateX.value }],
      };
    }

    const progress = Math.min(
      Math.max(scrollX.value / Math.max(pageWidth, 1), 0),
      count - 1
    );
    const fraction = progress - Math.floor(progress);
    const width =
      STEP_BULLET_SIZE +
      (STEP_DASH_WIDTH - STEP_BULLET_SIZE) * Math.abs(fraction - 0.5) * 2;
    const translateX =
      progress * STEP_DASH_STRIDE + (STEP_DASH_WIDTH - width) / 2;

    return {
      width,
      transform: [{ translateX }],
    };
  });

  return (
    <StepIndicatorContainer>
      <StepBulletsRow testID={`${testID}-bullets-row`}>
        {Array.from({ length: count }, (_, index) => (
          <StepBullet
            key={index}
            testID={`${testID}-bullet-${index}`}
            accessibilityRole='button'
            accessibilityLabel={`Passo ${index + 1}`}
            accessibilityState={{ selected: index === active }}
            hitSlop={{ top: 12, right: 12, bottom: 12, left: 12 }}
            onPress={() => onSelect(index)}
          />
        ))}

        <StepDash
          testID={`${testID}-dash`}
          style={dashAnimatedStyle}
          pointerEvents='none'
        />
      </StepBulletsRow>
    </StepIndicatorContainer>
  );
}
