import styled from 'styled-components/native';

import { ThemeProps } from '@interfaces/theme';

export const Container = styled.View`
  flex: 1;
  width: 100%;
`;

export const SkipButton = styled.TouchableOpacity`
  position: absolute;
  top: 8px;
  right: 16px;
  z-index: 20;
  elevation: 20;
  padding: 8px;
`;

export const SkipText = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.regular};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeSubtitle};
  color: ${({ theme }) => (theme as ThemeProps).colors.textPlaceholder};
`;

// The step slot bounds each step and its injected pagination/actions to the
// available area, preventing overflowing illustrations from stealing taps.
export const StepContent = styled.View`
  flex: 1;
  overflow: hidden;
`;
