import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  hasCompletedRegisterTransactionTour,
  markRegisterTransactionTourCompleted,
} from '@utils/onboardingStorage';

import type { SpotlightTargetRef } from './index';
import {
  REGISTER_TRANSACTION_TOUR_STEPS,
  SpotlightTargetKey,
} from './steps';

type Input = {
  userId: string;
  isCreateMode: boolean;
};

export function useRegisterTransactionTour({ userId, isCreateMode }: Input) {
  const [visible, setVisible] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const autoStartEvaluated = useRef(false);
  const manualSession = useRef(false);

  const type = useRef<SpotlightTargetRef>(null);
  const amount = useRef<SpotlightTargetRef>(null);
  const category = useRef<SpotlightTargetRef>(null);
  const account = useRef<SpotlightTargetRef>(null);
  const targets = useMemo(
    () => ({ type, amount, category, account }),
    []
  );

  useEffect(() => {
    if (!isCreateMode) {
      if (visible && !manualSession.current) setVisible(false);
      return;
    }

    if (autoStartEvaluated.current || !userId) return;
    autoStartEvaluated.current = true;

    if (!hasCompletedRegisterTransactionTour(userId)) {
      setStepIndex(0);
      setVisible(true);
    }
  }, [isCreateMode, userId, visible]);

  const next = useCallback(() => {
    setStepIndex((current) =>
      Math.min(current + 1, REGISTER_TRANSACTION_TOUR_STEPS.length - 1)
    );
  }, []);

  const complete = useCallback(() => {
    markRegisterTransactionTourCompleted(userId);
    manualSession.current = false;
    setStepIndex(0);
    setVisible(false);
  }, [userId]);

  const openManually = useCallback(() => {
    manualSession.current = true;
    setStepIndex(0);
    setVisible(true);
  }, []);

  return {
    visible,
    stepIndex,
    currentStep: REGISTER_TRANSACTION_TOUR_STEPS[stepIndex],
    targets: targets as Record<
      SpotlightTargetKey,
      SpotlightTargetRef | null
    >,
    next,
    skip: complete,
    finish: complete,
    openManually,
  };
}
