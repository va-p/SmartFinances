import styled from 'styled-components/native';

import Animated from 'react-native-reanimated';
import { RectButton } from 'react-native-gesture-handler';

import { ThemeProps } from '@interfaces/theme';

const RectButtonAnimated = Animated.createAnimatedComponent(RectButton);

export const Container = styled(RectButtonAnimated)`
  flex: 1;
  min-height: 64px;
  max-height: 72px;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 16px 8px;
  margin-bottom: 8px;
  background-color: ${({ theme }) => (theme as ThemeProps).colors.shape};
  border-radius: 10px;
`;

export const DetailsContainer = styled.View`
  min-width: 80%;
  max-width: 90%;
  flex-direction: row;
  align-items: center;
`;

export const IconContainer = styled.View`
  margin-right: 12px;
`;

export const NameContainer = styled.View`
  min-width: 60%;
  max-width: 90%;
`;

export const Name = styled.Text.attrs({
  numberOfLines: 2,
  ellipsizeMode: 'tail',
})`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.medium};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeSubtitle};
  color: ${({ theme }) => (theme as ThemeProps).colors.title};
`;

export const Amount = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.medium};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeTitle};
  color: ${({ theme }) => (theme as ThemeProps).colors.text};
`;

export const AmountsContainer = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 8px;
`;

export const IconsContainer = styled.View`
  flex-direction: row;
  align-items: center;
  column-gap: 8px;
`;
