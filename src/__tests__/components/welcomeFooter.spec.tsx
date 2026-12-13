import React from 'react';
import { StyleSheet, Text } from 'react-native';

import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components';

import lightTheme from '@themes/lightTheme';
import { WelcomeFooter } from '@screens/WelcomeFlow/components/WelcomeFooter';

let mockBottomInset = 0;

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: mockBottomInset }),
}));

function renderFooter({
  onPrimaryPress = jest.fn(),
  onSecondaryPress,
  secondaryLabel,
}: {
  onPrimaryPress?: () => void;
  onSecondaryPress?: () => void;
  secondaryLabel?: string;
} = {}) {
  const screen = render(
    <ThemeProvider theme={lightTheme}>
      <WelcomeFooter
        footerTestID='footer-root'
        indicatorTestID='footer-indicator'
        primaryContainerTestID='footer-primary'
        indicator={<Text>dots</Text>}
        primaryLabel='Continuar'
        onPrimaryPress={onPrimaryPress}
        secondaryLabel={secondaryLabel}
        onSecondaryPress={onSecondaryPress}
      />
    </ThemeProvider>
  );

  return { screen, onPrimaryPress, onSecondaryPress };
}

describe('WelcomeFooter', () => {
  beforeEach(() => {
    mockBottomInset = 0;
  });

  it('renders the full-width 54px orange pill with white bold text in the fixed action order', () => {
    const { screen } = renderFooter();

    expect(
      StyleSheet.flatten(
        screen.getByTestId('welcome-footer-primary-button').props.style
      )
    ).toMatchObject({
      width: '100%',
      minHeight: 54,
      maxHeight: 54,
      borderRadius: 999,
      backgroundColor: '#FFA500',
    });
    expect(
      StyleSheet.flatten(
        screen.getByTestId('welcome-footer-primary-label').props.style
      )
    ).toMatchObject({
      color: '#FFFFFF',
      fontFamily: lightTheme.fonts.bold,
    });

    const children = React.Children.toArray(
      screen.getByTestId('footer-root').props.children
    ) as Array<React.ReactElement<{ testID: string }>>;
    expect(children.map((child) => child.props.testID)).toEqual([
      'footer-indicator',
      'footer-primary',
      'welcome-footer-secondary-slot',
    ]);
  });

  it('uses the device bottom inset and falls back to 16px when it is smaller', () => {
    mockBottomInset = 24;
    const { screen } = renderFooter();
    expect(
      StyleSheet.flatten(screen.getByTestId('footer-root').props.style)
    ).toMatchObject({ paddingBottom: 24 });

    mockBottomInset = 8;
    screen.rerender(
      <ThemeProvider theme={lightTheme}>
        <WelcomeFooter
          footerTestID='footer-root'
          indicatorTestID='footer-indicator'
          primaryContainerTestID='footer-primary'
          indicator={<Text>dots</Text>}
          primaryLabel='Continuar'
          onPrimaryPress={jest.fn()}
        />
      </ThemeProvider>
    );
    expect(
      StyleSheet.flatten(screen.getByTestId('footer-root').props.style)
    ).toMatchObject({ paddingBottom: 16 });
  });

  it('reserves the same 40px secondary area when no secondary action exists', () => {
    const { screen } = renderFooter();

    expect(
      StyleSheet.flatten(
        screen.getByTestId('welcome-footer-secondary-slot').props.style
      )
    ).toMatchObject({ minHeight: 40, maxHeight: 40 });
    expect(screen.queryByTestId('welcome-footer-secondary-button')).toBeNull();
  });

  it('keeps the dots mounted while primary and secondary actions change', () => {
    const { screen } = renderFooter();
    const indicator = screen.getByTestId('footer-indicator');

    screen.rerender(
      <ThemeProvider theme={lightTheme}>
        <WelcomeFooter
          footerTestID='footer-root'
          indicatorTestID='footer-indicator'
          primaryContainerTestID='footer-primary'
          indicator={<Text>dots</Text>}
          primaryLabel='Criar uma conta'
          onPrimaryPress={jest.fn()}
          secondaryLabel='Já tenho conta / Login'
          onSecondaryPress={jest.fn()}
        />
      </ThemeProvider>
    );

    expect(screen.getByTestId('footer-indicator')).toBe(indicator);
    expect(screen.getByText('Criar uma conta')).toBeTruthy();
    expect(screen.getByText('Já tenho conta / Login')).toBeTruthy();
  });

  it('fires primary and secondary actions from their respective buttons', () => {
    const onPrimaryPress = jest.fn();
    const onSecondaryPress = jest.fn();
    const { screen } = renderFooter({
      onPrimaryPress,
      onSecondaryPress,
      secondaryLabel: 'Já tenho conta / Login',
    });

    fireEvent.press(screen.getByText('Continuar'));
    fireEvent.press(screen.getByText('Já tenho conta / Login'));

    expect(onPrimaryPress).toHaveBeenCalledTimes(1);
    expect(onSecondaryPress).toHaveBeenCalledTimes(1);
  });
});
