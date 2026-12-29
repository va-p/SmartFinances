import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  NextButton,
  NextLabel,
  SkipButton,
  SkipLabel,
  Tooltip,
  TooltipArrow,
  TooltipBody,
  TooltipBold,
  TooltipControls,
  TooltipCounter,
} from './styles';

import Svg, { Circle, Path, Rect } from 'react-native-svg';

import {
  buildSpotlightPath,
  getTooltipLayout,
  normalizeSpotlightRect,
  SpotlightRect,
} from './geometry';
import {
  getSpotlightStepText,
  REGISTER_TRANSACTION_TOUR_STEPS,
  SpotlightTargetKey,
} from './steps';

export interface SpotlightTargetRef {
  measureInWindow?: (
    callback: (x: number, y: number, width: number, height: number) => void
  ) => void;
}

export interface SpotlightTargetRefObject {
  current: SpotlightTargetRef | null;
}

type TargetRefs = Partial<
  Record<SpotlightTargetKey, SpotlightTargetRefObject | null>
>;

type Props = {
  visible: boolean;
  stepIndex: number;
  targets: TargetRefs;
  onNext: () => void;
  onSkip: () => void;
  onFinish: () => void;
};

export function SpotlightWalkthrough({
  visible,
  stepIndex,
  targets,
  onNext,
  onSkip,
  onFinish,
}: Props) {
  const dimensions = useWindowDimensions();
  const overlayRef = useRef<View>(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);
  const [tooltipSize, setTooltipSize] = useState({ width: 0, height: 0 });
  const currentStep = REGISTER_TRANSACTION_TOUR_STEPS[stepIndex];

  const measureTarget = useCallback(() => {
    const target = targets[currentStep.key]?.current;
    const overlay = overlayRef.current as SpotlightTargetRef | null;

    if (!target?.measureInWindow) {
      setTargetRect(null);
      return;
    }

    const measureWithOrigin = (overlayX = 0, overlayY = 0) => {
      target.measureInWindow?.((x, y, width, height) => {
        setTargetRect(
          normalizeSpotlightRect(
            {
              x: x - overlayX,
              y: y - overlayY,
              width,
              height,
            },
            viewport
          )
        );
      });
    };

    measureWithOrigin();
    overlay?.measureInWindow?.(measureWithOrigin);
  }, [currentStep.key, targets, viewport]);

  useEffect(() => {
    if (!visible) return undefined;

    setTargetRect(null);
    measureTarget();
    const frame = requestAnimationFrame(measureTarget);
    return () => cancelAnimationFrame(frame);
  }, [
    dimensions.height,
    dimensions.width,
    measureTarget,
    viewport.height,
    viewport.width,
    visible,
  ]);

  const handleOverlayLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setViewport({ width, height });
  }, []);

  const handleTooltipLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setTooltipSize({ width, height });
  }, []);

  if (!visible) return null;

  const tooltipLayout = getTooltipLayout(
    viewport,
    targetRect,
    tooltipSize,
    currentStep.placement
  );
  const isLastStep = stepIndex === REGISTER_TRANSACTION_TOUR_STEPS.length - 1;
  const hasSpotlight =
    targetRect !== null && targetRect.width > 0 && targetRect.height > 0;

  return (
    <View
      ref={overlayRef}
      testID='spotlight-overlay'
      onLayout={handleOverlayLayout}
      style={[StyleSheet.absoluteFill, { zIndex: 100, elevation: 100 }]}
    >
      <Svg
        width={viewport.width}
        height={viewport.height}
        style={{ position: 'absolute' }}
        pointerEvents='none'
      >
        <Path
          testID='spotlight-dimmer'
          d={buildSpotlightPath(viewport, targetRect, currentStep.shape)}
          fill='rgba(0, 0, 0, 0.7)'
          fillRule='evenodd'
        />

        {hasSpotlight && currentStep.shape === 'circle' && (
          <Circle
            testID='spotlight-category-ring'
            cx={targetRect.x + targetRect.width / 2}
            cy={targetRect.y + targetRect.height / 2}
            r={Math.min(targetRect.width, targetRect.height) / 2}
            stroke='rgb(255, 170, 41)'
            strokeWidth={2}
            strokeDasharray='5 5'
            fill='transparent'
          />
        )}

        {hasSpotlight && currentStep.shape === 'roundedRect' && (
          <Rect
            x={targetRect.x}
            y={targetRect.y}
            width={targetRect.width}
            height={targetRect.height}
            rx={12}
            stroke='rgb(255, 170, 41)'
            strokeWidth={2}
            fill='transparent'
          />
        )}
      </Svg>

      <Tooltip
        testID='spotlight-tooltip'
        x={tooltipLayout.x}
        y={tooltipLayout.y}
        width={tooltipLayout.width}
        maxHeight={Math.max(0, viewport.height - 32)}
        onLayout={handleTooltipLayout}
      >
        {hasSpotlight && (
          <TooltipArrow
            arrowX={tooltipLayout.arrowX}
            placement={tooltipLayout.placement}
            pointerEvents='none'
          />
        )}

        <TooltipCounter>
          {stepIndex + 1} de {REGISTER_TRANSACTION_TOUR_STEPS.length}
        </TooltipCounter>

        <TooltipBody
          testID='spotlight-tooltip-body'
          accessibilityLabel={getSpotlightStepText(currentStep)}
        >
          {currentStep.bodyParts.map((part) =>
            part.bold ? (
              <TooltipBold key={`${currentStep.key}-${part.text}`}>
                {part.text}
              </TooltipBold>
            ) : (
              part.text
            )
          )}
        </TooltipBody>

        <TooltipControls>
          <SkipButton onPress={onSkip}>
            <SkipLabel>Pular</SkipLabel>
          </SkipButton>

          <NextButton onPress={isLastStep ? onFinish : onNext}>
            <NextLabel>{isLastStep ? 'Entendi' : 'Próximo'}</NextLabel>
          </NextButton>
        </TooltipControls>
      </Tooltip>
    </View>
  );
}
