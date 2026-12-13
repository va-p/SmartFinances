import styled from 'styled-components/native';
import Animated from 'react-native-reanimated';

import { ThemeProps } from '@interfaces/theme';

export const Footer = styled.View`
  width: 100%;
  padding-horizontal: 32px;
  align-items: center;
`;

export const IndicatorSlot = styled.View`
  width: 100%;
  align-items: center;
`;

export const PrimaryContainer = styled(Animated.View)`
  width: 100%;
  margin-top: 12px;
`;

export const PrimaryLabel = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.bold};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeTitle};
  color: #FFFFFF;
`;

export const SecondarySlot = styled.View`
  width: 100%;
  min-height: 40px;
  max-height: 40px;
  margin-top: 4px;
  align-items: center;
  justify-content: center;
`;

export const SecondaryContent = styled(Animated.View)`
  width: 100%;
`;

export const SecondaryButton = styled.TouchableOpacity`
  width: 100%;
  min-height: 40px;
  max-height: 40px;
  align-items: center;
  justify-content: center;
  background-color: transparent;
`;

export const SecondaryLabel = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.medium};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeSubtitle};
  color: #FFA500;
`;
