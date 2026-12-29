/* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow */
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { act, render, fireEvent, within } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components';

import lightTheme from '@themes/lightTheme';

import {
  WELCOME_STEPS,
  WelcomeFlow,
  WelcomeStepProps,
} from '@screens/WelcomeFlow';
import { STEP_DASH_STRIDE } from '@components/StepIndicator/styles';
import { Welcome } from '@screens/Welcome';
import { WelcomeAutomation } from '@screens/WelcomeAutomation';
import { DATABASE_CONFIGS, storageConfig } from '@database/database';

const mockScrollTo = jest.fn();
const mockNavigate = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ navigate: mockNavigate }),
}));

jest
  .spyOn(require('react-native'), 'useWindowDimensions')
  .mockReturnValue({ width: 320, height: 640, scale: 1, fontScale: 1 });

const reanimatedMock = jest.requireMock('react-native-reanimated');
reanimatedMock.useAnimatedScrollHandler = (handler: any) => handler.onScroll;
reanimatedMock.default.ScrollView = React.forwardRef((props: any, ref: any) => {
  const { ScrollView } = require('react-native');
  React.useImperativeHandle(ref, () => ({ scrollTo: mockScrollTo }));
  return <ScrollView {...props} />;
});

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={lightTheme}>{ui}</ThemeProvider>);

function settlePager(
  screen: ReturnType<typeof renderWithTheme>,
  contentOffsetX: number
) {
  fireEvent(screen.getByTestId('welcome-pager'), 'momentumScrollEnd', {
    nativeEvent: { contentOffset: { x: contentOffsetX } },
  });
}

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ bottom: 0 }),
  };
});

jest.mock('@database/database', () => ({
  DATABASE_CONFIGS: 'config',
  storageConfig: { set: jest.fn(), getBoolean: jest.fn() },
}));

// Stub steps: plain components, no bottom-sheet/phosphor dependencies, so the
// shell's own behavior (bullets, navigation, extensibility) is what's tested.
function StepOne({ onNext }: WelcomeStepProps) {
  return (
    <View testID='step-one-layout'>
      <Text testID='step-one-marker'>Passo um</Text>
      <TouchableOpacity testID='step-one-next' onPress={onNext}>
        <Text>Continuar</Text>
      </TouchableOpacity>
    </View>
  );
}

function StepTwo({ onNext }: WelcomeStepProps) {
  return (
    <Text testID='step-two-marker'>{onNext ? 'HAS_NEXT' : 'NO_NEXT'}</Text>
  );
}

function StepThree() {
  return <Text testID='step-three-marker'>Passo três</Text>;
}

const getBulletSelected = (
  screen: ReturnType<typeof renderWithTheme>,
  index: number
) =>
  screen.getByTestId(`welcome-step-bullet-${index}`).props.accessibilityState
    .selected;

// styled-components merges the generated style and the incoming animated
// style into an array; walk it for the animated transform.
const getDashTranslateX = (
  screen: ReturnType<typeof renderWithTheme>
): number => {
  const { style } = screen.getByTestId('welcome-step-dash').props as {
    style: unknown;
  };
  const entries = Array.isArray(style) ? style : [style];
  const animated = entries.find(
    (entry) => Array.isArray((entry as Record<string, unknown>)?.transform)
  ) as { transform: Array<{ translateX: number }> } | undefined;

  if (!animated) {
    throw new Error('StepDash animated transform not found in style prop');
  }

  return animated.transform[0].translateX;
};

describe('WelcomeFlow shell', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  // BC-09 — one bullet per step, the active step's bullet highlighted
  it('renders one bullet per step with the first bullet active', () => {
    const screen = renderWithTheme(
      <WelcomeFlow steps={[{ key: 'one', Component: StepOne }, { key: 'two', Component: StepTwo }]} />
    );

    expect(screen.getByTestId('welcome-step-bullet-0')).toBeTruthy();
    expect(screen.getByTestId('welcome-step-bullet-1')).toBeTruthy();
    expect(screen.queryByTestId('welcome-step-bullet-2')).toBeNull();

    expect(getBulletSelected(screen, 0)).toBe(true);
    expect(getBulletSelected(screen, 1)).toBe(false);

    expect(screen.getByTestId('step-one-marker')).toBeTruthy();
  });

  // BC-10 — tapping a bullet navigates to that step
  it('navigates to a step when its bullet is tapped', () => {
    const screen = renderWithTheme(
      <WelcomeFlow steps={[{ key: 'one', Component: StepOne }, { key: 'two', Component: StepTwo }]} />
    );

    fireEvent.press(screen.getByTestId('welcome-step-bullet-1'));

    expect(mockScrollTo).toHaveBeenCalledWith({ x: 320, animated: true });
    expect(getBulletSelected(screen, 0)).toBe(true);
    expect(
      within(screen.getByTestId('welcome-footer')).getByText('Continuar')
    ).toBeTruthy();

    settlePager(screen, 320);

    expect(screen.getByTestId('step-two-marker')).toBeTruthy();
    expect(getBulletSelected(screen, 0)).toBe(false);
    expect(getBulletSelected(screen, 1)).toBe(true);
  });

  // BC-11 — Continuar (onNext) advances without requiring anything else
  it('advances to the next step when the step calls onNext', () => {
    const screen = renderWithTheme(
      <WelcomeFlow steps={[{ key: 'one', Component: StepOne }, { key: 'two', Component: StepTwo }]} />
    );

    fireEvent.press(screen.getByTestId('step-one-next'));

    expect(mockScrollTo).toHaveBeenCalledWith({ x: 320, animated: true });
    settlePager(screen, 320);
    expect(screen.getByTestId('step-two-marker')).toBeTruthy();
    expect(getBulletSelected(screen, 1)).toBe(true);
  });

  // BC-08 — the terminal step receives no onNext (auth step owns the CTAs)
  it('renders the last step without an advance callback', () => {
    const screen = renderWithTheme(
      <WelcomeFlow steps={[{ key: 'one', Component: StepOne }, { key: 'two', Component: StepTwo }]} />
    );

    fireEvent.press(screen.getByTestId('step-one-next'));
    settlePager(screen, 320);

    expect(screen.getByTestId('step-two-marker').props.children).toBe('NO_NEXT');
  });

  // BC-13 — a new steps-array entry renders its bullet and step content with no
  // shell change (third educational stub)
  it('renders an added third step as a third bullet and navigates to it', () => {
    const screen = renderWithTheme(
      <WelcomeFlow
        steps={[
          { key: 'one', Component: StepOne },
          { key: 'two', Component: StepTwo },
          { key: 'three', Component: StepThree },
        ]}
      />
    );

    expect(screen.getByTestId('welcome-step-bullet-2')).toBeTruthy();

    fireEvent.press(screen.getByTestId('welcome-step-bullet-2'));

    expect(mockScrollTo).toHaveBeenCalledWith({ x: 640, animated: true });
    settlePager(screen, 640);
    expect(screen.getByTestId('step-three-marker')).toBeTruthy();
    expect(getBulletSelected(screen, 2)).toBe(true);
  });

  // ONB-02 — the single footer is fixed outside the horizontal pager, so
  // neither dots nor actions can be dragged away with the slide content.
  it('keeps the only dots and actions footer outside the horizontal pager', () => {
    const screen = renderWithTheme(
      <WelcomeFlow
        steps={[
          { key: 'one', Component: StepOne },
          { key: 'two', Component: StepTwo },
        ]}
      />
    );

    const pager = screen.getByTestId('welcome-pager');
    const footer = screen.getByTestId('welcome-footer');

    expect(within(pager).queryByTestId('welcome-footer')).toBeNull();
    expect(within(pager).queryByTestId('welcome-step-bullets-row')).toBeNull();
    expect(
      within(footer).getByTestId('welcome-step-bullets-row')
    ).toBeTruthy();
    expect(within(footer).getByText('Continuar')).toBeTruthy();
    expect(
      within(screen.getByTestId('welcome-step-content-one')).getByTestId(
        'step-one-marker'
      )
    ).toBeTruthy();
  });

  // BC-26 — shell integration: the flow renders the reusable StepIndicator
  // and its dash slides when the active step changes; the component's full
  // contract (testID prefix, hitSlop targets, dash anchor/positions) lives
  // in stepIndicator.spec.tsx
  it('slides the flow dash to the tapped bullet position', () => {
    const steps = [
      { key: 'one', Component: StepOne },
      { key: 'two', Component: StepTwo },
      { key: 'three', Component: StepThree },
    ];
    const screen = renderWithTheme(<WelcomeFlow steps={steps} />);

    fireEvent.press(screen.getByTestId('welcome-step-bullet-1'));
    expect(mockScrollTo).toHaveBeenCalledWith({ x: 320, animated: true });
    act(() => {
      screen.getByTestId('welcome-pager').props.onScroll({
        contentOffset: { x: 320 },
      });
    });

    // The mock's useAnimatedStyle is non-reactive (recomputed on render, not
    // on shared-value change): rerender so the scroll-driven style lands.
    screen.rerender(
      <ThemeProvider theme={lightTheme}>
        <WelcomeFlow steps={steps} />
      </ThemeProvider>
    );

    expect(getDashTranslateX(screen)).toBe(STEP_DASH_STRIDE);

    fireEvent.press(screen.getByTestId('welcome-step-bullet-2'));
    expect(mockScrollTo).toHaveBeenCalledWith({ x: 640, animated: true });
    act(() => {
      screen.getByTestId('welcome-pager').props.onScroll({
        contentOffset: { x: 640 },
      });
    });
    screen.rerender(
      <ThemeProvider theme={lightTheme}>
        <WelcomeFlow steps={steps} />
      </ThemeProvider>
    );

    expect(getDashTranslateX(screen)).toBe(2 * STEP_DASH_STRIDE);
  });

  it('expands the dash from a horizontal swipe and settles the active step', () => {
    const steps = [
      { key: 'one', Component: StepOne },
      { key: 'two', Component: StepTwo },
      { key: 'three', Component: StepThree },
    ];
    const screen = renderWithTheme(<WelcomeFlow steps={steps} />);
    const pager = screen.getByTestId('welcome-pager');

    act(() => {
      pager.props.onScroll({
        contentOffset: { x: 160 },
      });
    });
    screen.rerender(
      <ThemeProvider theme={lightTheme}>
        <WelcomeFlow steps={steps} />
      </ThemeProvider>
    );

    expect(
      StyleSheet.flatten(screen.getByTestId('welcome-step-dash').props.style)
    ).toMatchObject({ width: 8 });

    act(() => {
      pager.props.onScroll({
        contentOffset: { x: 320 },
      });
    });
    fireEvent(pager, 'momentumScrollEnd', {
      nativeEvent: { contentOffset: { x: 320 } },
    });

    expect(getBulletSelected(screen, 1)).toBe(true);
    expect(getDashTranslateX(screen)).toBe(STEP_DASH_STRIDE);
  });

  // ONB-01 — brand intro, subscriber education, then currency + auth.
  it('renders the default three steps in the required order', () => {
    expect(WELCOME_STEPS).toHaveLength(3);
    expect(WELCOME_STEPS[0].key).toBe('welcome');
    expect(WELCOME_STEPS[0].Component).toBe(Welcome);
    expect(WELCOME_STEPS[1].key).toBe('automation');
    expect(WELCOME_STEPS[1].Component).toBe(WelcomeAutomation);
    expect(WELCOME_STEPS[2].key).toBe('base-currency');
  });

  it('ONB-03/04 shows Pular only on the educational steps', () => {
    const steps = [
      { key: 'one', Component: StepOne },
      { key: 'two', Component: StepTwo },
      { key: 'three', Component: StepThree },
    ];
    const screen = renderWithTheme(<WelcomeFlow steps={steps} />);

    expect(screen.getByText('Pular')).toBeTruthy();
    expect(
      StyleSheet.flatten(screen.getByTestId('welcome-skip').props.style)
    ).toMatchObject({ position: 'absolute', top: 8, right: 16 });

    fireEvent.press(screen.getByTestId('welcome-step-bullet-1'));
    settlePager(screen, 320);
    expect(screen.getByText('Pular')).toBeTruthy();

    fireEvent.press(screen.getByTestId('welcome-step-bullet-2'));
    settlePager(screen, 640);
    expect(screen.queryByText('Pular')).toBeNull();
  });

  it('ONB-05/06 skips from step 1 to the terminal step and persists the preference', () => {
    const steps = [
      { key: 'one', Component: StepOne },
      { key: 'two', Component: StepTwo },
      { key: 'three', Component: StepThree },
    ];
    const screen = renderWithTheme(<WelcomeFlow steps={steps} />);

    fireEvent.press(screen.getByText('Pular'));
    settlePager(screen, 640);

    expect(mockScrollTo).toHaveBeenCalledWith({ x: 640, animated: true });
    expect(screen.getByTestId('step-three-marker')).toBeTruthy();
    expect(storageConfig.set).toHaveBeenCalledWith(
      `${DATABASE_CONFIGS}.skipWelcomeScreen`,
      true
    );
  });

  it('ONB-05/06 also skips directly from step 2 to the terminal step', () => {
    const steps = [
      { key: 'one', Component: StepOne },
      { key: 'two', Component: StepTwo },
      { key: 'three', Component: StepThree },
    ];
    const screen = renderWithTheme(<WelcomeFlow steps={steps} />);

    fireEvent.press(screen.getByTestId('welcome-step-bullet-1'));
    settlePager(screen, 320);
    fireEvent.press(screen.getByText('Pular'));
    settlePager(screen, 640);

    expect(mockScrollTo).toHaveBeenCalledWith({ x: 640, animated: true });
    expect(screen.getByTestId('step-three-marker')).toBeTruthy();
    expect(storageConfig.set).toHaveBeenCalledWith(
      `${DATABASE_CONFIGS}.skipWelcomeScreen`,
      true
    );
  });

  it('ONB-11 switches the fixed footer to auth actions only after reaching BaseCurrency', () => {
    const steps = [
      { key: 'one', Component: StepOne },
      { key: 'two', Component: StepTwo },
      { key: 'three', Component: StepThree },
    ];
    const screen = renderWithTheme(<WelcomeFlow steps={steps} />);

    expect(
      within(screen.getByTestId('welcome-footer')).getByText('Continuar')
    ).toBeTruthy();
    expect(screen.queryByText('Criar uma conta')).toBeNull();
    expect(screen.queryByText('Já tenho conta / Login')).toBeNull();

    settlePager(screen, 640);

    expect(screen.getByText('Criar uma conta')).toBeTruthy();
    expect(screen.getByText('Já tenho conta / Login')).toBeTruthy();

    fireEvent.press(screen.getByText('Criar uma conta'));
    expect(mockNavigate).toHaveBeenCalledWith('/signUp');

    fireEvent.press(screen.getByText('Já tenho conta / Login'));
    expect(mockNavigate).toHaveBeenCalledWith('/signIn');
    expect(storageConfig.set).toHaveBeenCalledWith(
      `${DATABASE_CONFIGS}.skipWelcomeScreen`,
      true
    );
  });

  it('keeps the real Welcome content free of a local footer', () => {
    const screen = renderWithTheme(<Welcome />);

    expect(screen.queryByTestId('welcome-footer')).toBeNull();
    expect(screen.queryByText('Continuar')).toBeNull();
    expect(
      StyleSheet.flatten(screen.getByTestId('welcome-content').props.style)
    ).toMatchObject({
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 0,
      justifyContent: 'center',
    });
    expect(
      StyleSheet.flatten(screen.getByText(/Controle suas/).props.style)
    ).toMatchObject({
      fontFamily: lightTheme.fonts.bold,
      fontSize: 28,
      lineHeight: 36,
    });
    expect(
      StyleSheet.flatten(screen.getByText('simples').props.style)
    ).toMatchObject({ color: '#FFA500' });
  });
});
