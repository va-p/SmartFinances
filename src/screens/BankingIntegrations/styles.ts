import { Platform } from 'react-native';
import styled from 'styled-components/native';

export const Container = styled.View`
  flex: 1;
  padding: ${Platform.OS === 'ios' ? '0 16px' : '8px 16px'};
  background-color: ${({ theme }) => theme.colors.background};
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
`;
