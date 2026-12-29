import { Platform } from 'react-native';
import styled from 'styled-components/native';

import { ThemeProps } from '@interfaces/theme';

export const Container = styled.View`
  flex: 1;
  padding: ${Platform.OS === 'ios' ? '0 16px' : '8px 16px'};
  background-color: ${({ theme }) => (theme as ThemeProps).colors.background};
`;

export const ConnectedAccountsList = styled.FlatList``;

type FooterProps = {
  bottomTabHeight: number;
};
export const Footer = styled.View<FooterProps>`
  position: absolute;
  bottom: ${({ bottomTabHeight }) => bottomTabHeight}px;
  left: 0;
  right: 0;
  padding-horizontal: 20px;
`;
