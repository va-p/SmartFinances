import React from 'react';
import { Button, Text } from 'react-native';

import { fireEvent, render } from '@testing-library/react-native';

import { useRegisterTransactionTour } from '@screens/RegisterTransaction/components/SpotlightWalkthrough/useRegisterTransactionTour';
import {
  hasCompletedRegisterTransactionTour,
  markRegisterTransactionTourCompleted,
} from '@utils/onboardingStorage';

jest.mock('@utils/onboardingStorage', () => ({
  hasCompletedRegisterTransactionTour: jest.fn(),
  markRegisterTransactionTourCompleted: jest.fn(),
}));

const hasCompletedMock = hasCompletedRegisterTransactionTour as jest.Mock;
const markCompletedMock = markRegisterTransactionTourCompleted as jest.Mock;

function TourHarness({
  userId,
  isCreateMode,
}: {
  userId: string;
  isCreateMode: boolean;
}) {
  const tour = useRegisterTransactionTour({ userId, isCreateMode });

  return (
    <>
      <Text testID='tour-visible'>{String(tour.visible)}</Text>
      <Text testID='tour-step'>{tour.stepIndex}</Text>
      <Text testID='tour-target'>{tour.currentStep.key}</Text>
      <Button title='next' onPress={tour.next} />
      <Button title='skip' onPress={tour.skip} />
      <Button title='finish' onPress={tour.finish} />
      <Button title='manual' onPress={tour.openManually} />
    </>
  );
}

describe('useRegisterTransactionTour', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    hasCompletedMock.mockReturnValue(false);
  });

  it('ONB-21 auto-starts an uncompleted create session at step 1 of 4', () => {
    const screen = render(<TourHarness userId='user-1' isCreateMode />);

    expect(screen.getByTestId('tour-visible').props.children).toBe('true');
    expect(screen.getByTestId('tour-step').props.children).toBe(0);
    expect(screen.getByTestId('tour-target').props.children).toBe('type');
    expect(hasCompletedMock).toHaveBeenCalledWith('user-1');
  });

  it('ONB-22 does not auto-start after the user completed the tour', () => {
    hasCompletedMock.mockReturnValue(true);
    const screen = render(<TourHarness userId='user-1' isCreateMode />);

    expect(screen.getByTestId('tour-visible').props.children).toBe('false');
  });

  it('ONB-23/29 suppresses edit auto-start but allows manual replay at step 1', () => {
    hasCompletedMock.mockReturnValue(true);
    const screen = render(
      <TourHarness userId='user-1' isCreateMode={false} />
    );

    expect(screen.getByTestId('tour-visible').props.children).toBe('false');

    fireEvent.press(screen.getByText('manual'));

    expect(screen.getByTestId('tour-visible').props.children).toBe('true');
    expect(screen.getByTestId('tour-step').props.children).toBe(0);
  });

  it('storage edge case keeps manual replay usable without a user ID', () => {
    const screen = render(<TourHarness userId='' isCreateMode={false} />);

    fireEvent.press(screen.getByText('manual'));
    expect(screen.getByTestId('tour-visible').props.children).toBe('true');

    fireEvent.press(screen.getByText('finish'));
    expect(markCompletedMock).toHaveBeenCalledWith('');
    expect(screen.getByTestId('tour-visible').props.children).toBe('false');
  });

  it('ONB-27/28 advances to account and persists completion on finish and skip', () => {
    const screen = render(<TourHarness userId='user-42' isCreateMode />);

    fireEvent.press(screen.getByText('next'));
    fireEvent.press(screen.getByText('next'));
    fireEvent.press(screen.getByText('next'));

    expect(screen.getByTestId('tour-step').props.children).toBe(3);
    expect(screen.getByTestId('tour-target').props.children).toBe('account');

    fireEvent.press(screen.getByText('finish'));
    expect(markCompletedMock).toHaveBeenNthCalledWith(1, 'user-42');
    expect(screen.getByTestId('tour-visible').props.children).toBe('false');

    fireEvent.press(screen.getByText('manual'));
    expect(screen.getByTestId('tour-step').props.children).toBe(0);
    fireEvent.press(screen.getByText('skip'));

    expect(markCompletedMock).toHaveBeenNthCalledWith(2, 'user-42');
    expect(screen.getByTestId('tour-visible').props.children).toBe('false');
  });
});
