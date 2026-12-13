import styled from 'styled-components/native';

import { ThemeProps } from '@interfaces/theme';

export const Container = styled.View`
  flex: 1;
  width: 100%;
  align-items: center;
`;

export const Content = styled.View`
  flex: 1;
  width: 100%;
  align-items: center;
  justify-content: center;
`;

export const Illustration = styled.View`
  position: relative;
  align-items: center;
`;

export const SourceCard = styled.View<{
  position: 'left' | 'center' | 'right';
}>`
  position: absolute;
  width: 28%;
  height: 26%;
  align-items: center;
  justify-content: center;
  border-radius: 16px;
  background-color: rgba(255, 255, 255, 0.82);
  shadow-color: #000;
  shadow-offset: 0px 4px;
  shadow-opacity: 0.08;
  shadow-radius: 12px;
  elevation: 3;
  ${({ position }) => {
    if (position === 'center') return 'top: 0; left: 36%;';
    if (position === 'left') return 'top: 18%; left: 3%;';
    return 'top: 18%; right: 3%;';
  }}
`;

export const SourceLabel = styled.Text`
  margin-top: 6px;
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.medium};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeText};
  color: ${({ theme }) => (theme as ThemeProps).colors.text};
`;

export const ChartCard = styled.View`
  position: absolute;
  left: 10%;
  right: 10%;
  bottom: 0;
  height: 44%;
  padding: 14px 16px 10px;
  border-radius: 20px;
  background-color: rgba(255, 255, 255, 0.86);
  shadow-color: #000;
  shadow-offset: 0px 5px;
  shadow-opacity: 0.09;
  shadow-radius: 14px;
  elevation: 4;
`;

export const ChartHeader = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
`;

export const ChartTitle = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.bold};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeSubtitle};
  color: ${({ theme }) => (theme as ThemeProps).colors.text};
`;

export const ChartAmountBadge = styled.View`
  padding: 4px 8px;
  border-radius: 8px;
  background-color: rgba(255, 170, 41, 0.16);
`;

export const ChartAmount = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.medium};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeText};
  color: ${({ theme }) => (theme as ThemeProps).colors.primary};
`;

export const SubscriberBadge = styled.View`
  margin-top: 12px;
  padding: 7px 16px;
  border-radius: 16px;
  background-color: rgba(255, 170, 41, 0.16);
`;

export const SubscriberBadgeText = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.bold};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeText};
  letter-spacing: 1px;
  color: ${({ theme }) => (theme as ThemeProps).colors.primary};
`;

export const Title = styled.Text`
  margin: 16px 16px 8px;
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.bold};
  font-size: 28px;
  line-height: 36px;
  text-align: center;
  color: ${({ theme }) => (theme as ThemeProps).colors.text};
`;

export const Subtitle = styled.Text`
  max-width: 360px;
  padding: 0 16px;
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.regular};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeSubtitle};
  line-height: 22px;
  text-align: center;
  color: ${({ theme }) => (theme as ThemeProps).colors.textPlaceholder};
`;

export const Actions = styled.View`
  width: 100%;
  padding: 0 32px 16px;
  align-items: center;
`;

export const IndicatorSlot = styled.View`
  width: 100%;
  align-items: center;
`;

export const ContinueContainer = styled.View`
  width: 100%;
  margin-top: 12px;
`;
