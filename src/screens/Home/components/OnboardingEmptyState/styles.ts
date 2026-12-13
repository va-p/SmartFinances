import styled from 'styled-components/native';

import { ThemeProps } from '@interfaces/theme';

export const Container = styled.View`
  width: 100%;
  padding: 8px 0 24px;
  gap: 16px;
`;

export const Card = styled.View`
  width: 100%;
  padding: 22px;
  border: 1px solid rgba(255, 255, 255, 0.65);
  border-radius: 24px;
  background-color: ${({ theme }) =>
    (theme as ThemeProps).colors.backgroundCardHeader};
`;

export const ManualCard = styled(Card)`
  border-color: rgba(255, 165, 0, 0.45);
`;

export const AutomaticCard = styled(Card)`
  position: relative;
`;

export const CardTitle = styled.Text`
  padding-right: 52px;
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.bold};
  font-size: 18px;
  line-height: 24px;
  color: ${({ theme }) => (theme as ThemeProps).colors.text};
`;

export const CardSubtitle = styled.Text`
  margin-top: 8px;
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.regular};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeSubtitle};
  line-height: 22px;
  color: ${({ theme }) => (theme as ThemeProps).colors.textPlaceholder};
`;

export const ManualButtonContainer = styled.View`
  margin-top: 18px;
`;

export const PremiumBadge = styled.View`
  position: absolute;
  top: 18px;
  right: 18px;
  padding: 5px 10px;
  border-radius: 10px;
  background-color: ${({ theme }) => (theme as ThemeProps).colors.primary};
`;

export const PremiumBadgeText = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.bold};
  font-size: 10px;
  color: ${({ theme }) => (theme as ThemeProps).colors.textLight};
`;

export const ConnectButton = styled.TouchableOpacity`
  align-self: flex-start;
  margin-top: 14px;
  padding: 4px 0;
`;

export const ConnectLabel = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.bold};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeSubtitle};
  color: ${({ theme }) => (theme as ThemeProps).colors.primary};
`;
