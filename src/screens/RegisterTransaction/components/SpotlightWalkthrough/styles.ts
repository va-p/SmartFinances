import styled from 'styled-components/native';

import { ThemeProps } from '@interfaces/theme';


export const Tooltip = styled.View<{
  x: number;
  y: number;
  width: number;
  maxHeight: number;
}>`
  position: absolute;
  left: ${({ x }) => x}px;
  top: ${({ y }) => y}px;
  width: ${({ width }) => width}px;
  max-height: ${({ maxHeight }) => maxHeight}px;
  padding: 16px;
  border-radius: 16px;
  background-color: ${({ theme }) =>
    (theme as ThemeProps).colors.backgroundNav};
  shadow-color: #000;
  shadow-offset: 0px 4px;
  shadow-opacity: 0.2;
  shadow-radius: 12px;
  elevation: 102;
`;

export const TooltipArrow = styled.View<{
  arrowX: number;
  placement: 'below' | 'above';
}>`
  position: absolute;
  left: ${({ arrowX }) => arrowX - 6}px;
  width: 12px;
  height: 12px;
  background-color: ${({ theme }) =>
    (theme as ThemeProps).colors.backgroundNav};
  transform: rotate(45deg);
  ${({ placement }) => (placement === 'below' ? 'top: -6px;' : 'bottom: -6px;')}
`;

export const TooltipCounter = styled.Text`
  margin-bottom: 8px;
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.regular};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeText};
  color: ${({ theme }) => (theme as ThemeProps).colors.textPlaceholder};
`;

export const TooltipBody = styled.Text`
  flex-shrink: 1;
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.regular};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeSubtitle};
  line-height: 22px;
  color: ${({ theme }) => (theme as ThemeProps).colors.text};
`;

export const TooltipBold = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.bold};
`;

export const TooltipControls = styled.View`
  margin-top: 16px;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
`;

export const SkipButton = styled.TouchableOpacity`
  padding: 8px 0;
`;

export const SkipLabel = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.regular};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeSubtitle};
  color: ${({ theme }) => (theme as ThemeProps).colors.textPlaceholder};
`;

export const NextButton = styled.TouchableOpacity`
  padding: 10px 18px;
  border-radius: 20px;
  background-color: ${({ theme }) => (theme as ThemeProps).colors.primary};
`;

export const NextLabel = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.bold};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeSubtitle};
  color: ${({ theme }) => (theme as ThemeProps).colors.textLight};
`;
