/* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow, react/function-component-definition */
import React from 'react';
import { StyleSheet } from 'react-native';

import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components';

import lightTheme from '@themes/lightTheme';
import { SpotlightWalkthrough } from '@screens/RegisterTransaction/components/SpotlightWalkthrough';

jest.mock('react-native-svg', () => {
  const React = require('react');
  const { View } = require('react-native');
  const Svg = ({ children, ...props }: any) => <View {...props}>{children}</View>;

  return {
    __esModule: true,
    default: Svg,
    Circle: View,
    Path: View,
    Rect: View,
  };
});

const texts = [
  'Escolha se o dinheiro entrou (Crédito), saiu (Débito) ou foi movimentado entre contas (Transf).',
  'Digite o valor da transação. Precisa lançar em outra moeda? Toque no símbolo da moeda ao lado para alterar.',
  'Toque aqui para escolher uma categoria (como Alimentação ou Transporte). Já deixamos várias prontas para você!',
  'Deixamos sua Carteira selecionada para agilizar. Para adicionar bancos ou importar dados automaticamente (PREMIUM), toque aqui ou acesse o menu Contas.',
];

function renderTour(stepIndex = 0, overrides: Record<string, any> = {}) {
  const props = {
    visible: true,
    stepIndex,
    targets: {},
    onNext: jest.fn(),
    onSkip: jest.fn(),
    onFinish: jest.fn(),
    ...overrides,
  };
  const screen = render(
    <ThemeProvider theme={lightTheme}>
      <SpotlightWalkthrough {...props} />
    </ThemeProvider>
  );

  fireEvent(screen.getByTestId('spotlight-overlay'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 640 } },
  });

  return { screen, props };
}

describe('SpotlightWalkthrough', () => {
  it('ONB-24 presents the four exact texts in the required target order', () => {
    const { screen, props } = renderTour();

    texts.forEach((text, index) => {
      screen.rerender(
        <ThemeProvider theme={lightTheme}>
          <SpotlightWalkthrough {...props} stepIndex={index} />
        </ThemeProvider>
      );
      expect(
        screen.getByTestId('spotlight-tooltip-body').props.accessibilityLabel
      ).toBe(text);
    });
  });

  it('ONB-25 dims the uncovered content with exactly 70% black', () => {
    const { screen } = renderTour();

    expect(screen.getByTestId('spotlight-dimmer').props.fill).toBe(
      'rgba(0, 0, 0, 0.7)'
    );
    expect(screen.getByTestId('spotlight-dimmer').props.fillRule).toBe(
      'evenodd'
    );
  });

  it('ONB-26 gives the tooltip its full responsive width before onLayout fires', async () => {
    const { screen } = renderTour();

    const tooltip = screen.getByTestId('spotlight-tooltip');
    expect(StyleSheet.flatten(tooltip.props.style)).toMatchObject({
      width: 320,
    });

    await act(async () => {
      fireEvent(tooltip, 'layout', {
        nativeEvent: { layout: { width: 48, height: 200 } },
      });
      await new Promise<void>((resolve) => {
        setTimeout(() => {
          resolve();
        }, 0);
      });
    });

    expect(StyleSheet.flatten(tooltip.props.style)).toMatchObject({
      width: 320,
    });
  });

  it('ONB-27 shows X de 4 and Próximo on steps 1 through 3', () => {
    const { screen, props } = renderTour();

    [0, 1, 2].forEach((index) => {
      screen.rerender(
        <ThemeProvider theme={lightTheme}>
          <SpotlightWalkthrough {...props} stepIndex={index} />
        </ThemeProvider>
      );
      expect(screen.getByText(`${index + 1} de 4`)).toBeTruthy();
      expect(screen.getByText('Pular')).toBeTruthy();
      expect(screen.getByText('Próximo')).toBeTruthy();
    });

    fireEvent.press(screen.getByText('Próximo'));
    expect(props.onNext).toHaveBeenCalledTimes(1);
  });

  it('ONB-27/28 replaces Próximo with Entendi on step 4 and finishes', () => {
    const { screen, props } = renderTour(3);

    expect(screen.getByText('4 de 4')).toBeTruthy();
    expect(screen.getByText('Pular')).toBeTruthy();
    expect(screen.queryByText('Próximo')).toBeNull();

    fireEvent.press(screen.getByText('Entendi'));
    expect(props.onFinish).toHaveBeenCalledTimes(1);
  });

  it('ONB-28 invokes the skip callback from the tooltip', () => {
    const { screen, props } = renderTour();

    fireEvent.press(screen.getByText('Pular'));

    expect(props.onSkip).toHaveBeenCalledTimes(1);
  });

  it('ONB-26 renders the movement-type tooltip above its target even when below space exists', async () => {
    const measureInWindow = jest.fn((callback: any) => {
      callback(16, 300, 328, 60);
    });
    const targets = {
      type: { current: { measureInWindow } },
    };
    const { screen } = renderTour(0, { targets });
    const tooltip = screen.getByTestId('spotlight-tooltip');

    fireEvent(tooltip, 'layout', {
      nativeEvent: { layout: { width: 320, height: 100 } },
    });

    await waitFor(() => {
      expect(tooltip.props.y).toBe(188);
    });
  });

  it('ONB-26 remeasures the target and recomputes the even-odd path after layout changes', async () => {
    let measurement = [30, 120, 60, 60];
    const measureInWindow = jest.fn((callback: any) => {
      callback(...measurement);
    });
    const targets = {
      category: { current: { measureInWindow } },
    };
    const { screen } = renderTour(2, { targets });
    const overlay = screen.getByTestId('spotlight-overlay');

    fireEvent(overlay, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 640 } },
    });

    await waitFor(() => {
      expect(measureInWindow).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.getByTestId('spotlight-dimmer').props.d).toBe(
        'M0 0 H360 V640 H0 Z M22 150 a38 38 0 1 0 76 0 a38 38 0 1 0 -76 0 Z'
      );
    });
    expect(screen.getByTestId('spotlight-category-ring').props.r).toBe(30);

    measurement = [50, 160, 80, 80];

    fireEvent(overlay, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 700 } },
    });

    await waitFor(() => {
      expect(screen.getByTestId('spotlight-dimmer').props.d).toBe(
        'M0 0 H400 V700 H0 Z M42 200 a48 48 0 1 0 96 0 a48 48 0 1 0 -96 0 Z'
      );
    });
    expect(screen.getByTestId('spotlight-category-ring').props.r).toBe(40);
    expect(measureInWindow.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it('ONB-24 emphasizes the transaction type and default Carteira terms', () => {
    const { screen, props } = renderTour();

    expect(screen.getByText('Crédito').props.style.fontFamily).toBe(
      lightTheme.fonts.bold
    );

    screen.rerender(
      <ThemeProvider theme={lightTheme}>
        <SpotlightWalkthrough {...props} stepIndex={3} />
      </ThemeProvider>
    );
    expect(screen.getByText('Carteira').props.style.fontFamily).toBe(
      lightTheme.fonts.bold
    );
  });
});
