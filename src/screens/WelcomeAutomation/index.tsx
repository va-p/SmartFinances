import React, { ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';

import {
  Actions,
  ChartAmount,
  ChartAmountBadge,
  ChartCard,
  ChartHeader,
  ChartTitle,
  Container,
  Content,
  ContinueContainer,
  Illustration,
  IndicatorSlot,
  SourceCard,
  SourceLabel,
  SubscriberBadge,
  SubscriberBadgeText,
  Subtitle,
  Title,
} from './styles';

import Svg, { Path, Rect } from 'react-native-svg';
import { useTheme } from 'styled-components';

import { BankIcon } from 'phosphor-react-native/src/icons/Bank';
import { CreditCardIcon } from 'phosphor-react-native/src/icons/CreditCard';
import { TrendUpIcon } from 'phosphor-react-native/src/icons/TrendUp';

import { Button } from '@components/Button';

import { ThemeProps } from '@interfaces/theme';
import type { WelcomeStepProps } from '@screens/WelcomeFlow';

const CHART_BARS = [
  { x: 22, y: 61, height: 18 },
  { x: 52, y: 48, height: 31 },
  { x: 82, y: 58, height: 21 },
  { x: 112, y: 36, height: 43 },
  { x: 142, y: 22, height: 57 },
  { x: 172, y: 49, height: 30 },
  { x: 202, y: 30, height: 49 },
];

type AutomationSourceProps = {
  label: string;
  position: 'left' | 'center' | 'right';
  testID: string;
  icon: ReactNode;
};

function AutomationSource({
  label,
  position,
  testID,
  icon,
}: AutomationSourceProps) {
  return (
    <SourceCard position={position} testID={testID}>
      {icon}
      <SourceLabel>{label}</SourceLabel>
    </SourceCard>
  );
}

function AutomationIllustration({ size }: { size: number }) {
  const theme = useTheme() as ThemeProps;
  const iconSize = Math.max(24, Math.min(34, size * 0.09));

  return (
    <Illustration
      testID='welcome-automation-illustration'
      style={{ width: size, height: size }}
    >
      <Svg
        testID='welcome-automation-connectors'
        width='100%'
        height='100%'
        viewBox='0 0 320 320'
        style={{ position: 'absolute' }}
      >
        <Path
          d='M160 82 L160 181 M60 137 C60 168 95 164 120 181 M260 137 C260 168 225 164 200 181'
          fill='none'
          stroke={theme.colors.primary}
          strokeWidth={2}
          strokeDasharray='6 6'
          opacity={0.65}
        />
        <Path
          d='M154 174 L160 181 L166 174 M114 174 L120 181 L126 175 M194 175 L200 181 L206 174'
          fill='none'
          stroke={theme.colors.primary}
          strokeWidth={2}
          strokeLinecap='round'
          strokeLinejoin='round'
          opacity={0.65}
        />
      </Svg>

      <AutomationSource
        label='Cartão'
        position='center'
        testID='welcome-automation-source-card'
        icon={<CreditCardIcon size={iconSize} color={theme.colors.text} />}
      />
      <AutomationSource
        label='Banco'
        position='left'
        testID='welcome-automation-source-bank'
        icon={<BankIcon size={iconSize} color={theme.colors.text} />}
      />
      <AutomationSource
        label='Investimentos'
        position='right'
        testID='welcome-automation-source-investments'
        icon={<TrendUpIcon size={iconSize} color={theme.colors.text} />}
      />

      <ChartCard>
        <ChartHeader>
          <ChartTitle>Fluxo de Caixa</ChartTitle>
          <ChartAmountBadge>
            <ChartAmount>R$ 0,00</ChartAmount>
          </ChartAmountBadge>
        </ChartHeader>

        <Svg
          testID='welcome-automation-chart'
          width='100%'
          height='78%'
          viewBox='0 0 240 90'
        >
          {[20, 45, 70].map((y) => (
            <Path
              key={y}
              d={`M0 ${y} H240`}
              stroke={theme.colors.chartRule}
              strokeWidth={1}
              strokeDasharray='4 5'
            />
          ))}
          {CHART_BARS.map((bar) => (
            <Rect
              key={bar.x}
              x={bar.x}
              y={bar.y}
              width={16}
              height={bar.height}
              rx={4}
              fill={theme.colors.primary}
              opacity={0.25}
            />
          ))}
          <Path
            d='M8 65 C24 56 35 46 50 50 S78 74 94 62 S118 38 134 34 S160 48 176 53 S204 43 232 20'
            fill='none'
            stroke={theme.colors.primary}
            strokeWidth={3}
            strokeLinecap='round'
          />
          <Path d='M0 80 H240' stroke={theme.colors.xAxisColor} strokeWidth={1} />
        </Svg>
      </ChartCard>
    </Illustration>
  );
}

export function WelcomeAutomation({ onNext, indicator }: WelcomeStepProps) {
  const { width, height } = useWindowDimensions();
  const illustrationSize = Math.max(
    190,
    Math.min(width - 32, height * 0.38, 340)
  );

  return (
    <Container>
      <Content>
        <AutomationIllustration size={illustrationSize} />

        <SubscriberBadge>
          <SubscriberBadgeText>EXCLUSIVO ASSINANTES</SubscriberBadgeText>
        </SubscriberBadge>

        <Title>Conecte seus bancos e automatize tudo.</Title>

        <Subtitle>
          Sincronize contas bancárias, cartões e investimentos para importar e
          categorizar transações automaticamente.
        </Subtitle>
      </Content>

      <Actions testID='welcome-automation-actions'>
        <IndicatorSlot testID='welcome-automation-indicator'>
          {indicator}
        </IndicatorSlot>

        <ContinueContainer testID='welcome-automation-continue'>
          <Button.Root onPress={() => onNext?.()}>
            <Button.Text text='Continuar' />
          </Button.Root>
        </ContinueContainer>
      </Actions>
    </Container>
  );
}
