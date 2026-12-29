import { Dimensions } from 'react-native';
import styled from 'styled-components/native';

import { ThemeProps } from '@interfaces/theme';

export const Overlay = styled.View`
  width: ${Dimensions.get('window').width}px;
  height: ${Dimensions.get('window').height}px;
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  background-color: ${({ theme }) => (theme as ThemeProps).colors.overlay};
`;

export const Title = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.medium};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeTitle};
  padding: 0 0 16px 16px;
  color: ${({ theme }) => (theme as ThemeProps).colors.title};
`;

export const Container = styled.View`
  flex: 1;
`;
