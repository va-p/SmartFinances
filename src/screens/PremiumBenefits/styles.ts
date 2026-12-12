import { Platform } from 'react-native';
import Animated from 'react-native-reanimated';
import styled from 'styled-components/native';

import { ThemeProps } from '@interfaces/theme';

type ActiveProps = {
  isActive: boolean;
};

export const Container = styled.View`
  flex: 1;
  padding: ${Platform.OS === 'ios' ? '0 16px' : '8px 16px'};
`;

export const ScrollContent = styled.ScrollView.attrs({
  showsVerticalScrollIndicator: false,
  contentContainerStyle: {
    backgroundColor: 'transparent',
    paddingBottom: 140,
  },
})``;

export const Title = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.bold};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeTitle};
  text-align: center;
  margin-top: 32px;
  color: ${({ theme }) => (theme as ThemeProps).colors.title};
`;

export const Description = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.regular};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeSubtitle};
  text-align: center;
  margin-bottom: 16px;
  color: ${({ theme }) => (theme as ThemeProps).colors.text};
`;

export const TierSelectorContainer = styled.View`
  flex-direction: row;
  background-color: ${({ theme }) => (theme as ThemeProps).colors.overlay10};
  border-radius: 14px;
  padding: 4px;
  margin-bottom: 16px;
`;

export const TierTabHighlight = styled(Animated.View)`
  position: absolute;
  top: 4px;
  bottom: 4px;
  left: 4px;
  border-radius: 10px;
  background-color: ${({ theme }) => (theme as ThemeProps).colors.primary};
`;

export const TierTabButton = styled.TouchableOpacity.attrs({
  activeOpacity: 0.7,
})<ActiveProps>`
  flex: 1;
  padding: 10px 0;
  border-radius: 10px;
  align-items: center;
  background-color: transparent;
`;

export const TierTabText = styled.Text<ActiveProps>`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.bold};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeSubtitle};
  color: ${({ isActive, theme }) =>
    isActive ? '#000000' : (theme as ThemeProps).colors.text};
`;

export const TierCard = styled.View`
  background-color: ${({ theme }) => (theme as ThemeProps).colors.shape};
  border-radius: 16px;
  padding: 16px;
  margin-bottom: 16px;
`;

export const TierCardHeader = styled.View`
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
`;

export const TierCardTitle = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.bold};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeTitleXl};
  color: ${({ theme }) => (theme as ThemeProps).colors.title};
`;

export const HighlightBadge = styled.View`
  background-color: ${({ theme }) => (theme as ThemeProps).colors.primary};
  padding: 3px 10px;
  border-radius: 999px;
`;

export const HighlightBadgeText = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.bold};
  font-size: 11px;
  color: #000000;
`;

export const TierCardTagline = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.regular};
  font-size: 13px;
  color: ${({ theme }) => (theme as ThemeProps).colors.textPlaceholder};
  margin-bottom: 12px;
`;

export const PremiumBenefitsContainer = styled.View`
  margin-bottom: 4px;
`;

export const CycleSelectorContainer = styled.View`
  flex-direction: row;
  gap: 8px;
  margin-bottom: 16px;
`;

export const CycleButton = styled.TouchableOpacity<ActiveProps>`
  flex: 1;
  padding: 12px 8px;
  border-radius: 12px;
  align-items: center;
  background-color: ${({ isActive, theme }) =>
    isActive
      ? (theme as ThemeProps).colors.backgroundNav
      : (theme as ThemeProps).colors.shape};
  border-width: ${({ isActive }) => (isActive ? '2px' : '1px')};
  border-color: ${({ isActive, theme }) =>
    isActive
      ? (theme as ThemeProps).colors.primary
      : (theme as ThemeProps).colors.overlay10};
`;

export const CycleDiscountText = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.bold};
  font-size: 10px;
  color: ${({ theme }) => (theme as ThemeProps).colors.success};
  margin-bottom: 2px;
`;

export const CycleDiscountPlaceholder = styled.Text`
  font-size: 10px;
  margin-bottom: 2px;
`;

export const CycleLabelText = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.bold};
  font-size: 13px;
  color: ${({ theme }) => (theme as ThemeProps).colors.title};
`;

export const CheckoutCard = styled.View`
  background-color: ${({ theme }) => (theme as ThemeProps).colors.backgroundNav};
  border-width: 1px;
  border-color: ${({ theme }) => (theme as ThemeProps).colors.overlay10};
  border-radius: 16px;
  padding: 18px;
  align-items: center;
  margin-bottom: 16px;
`;

export const PriceEquivalentText = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.regular};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeText};
  color: ${({ theme }) => (theme as ThemeProps).colors.textPlaceholder};
  margin-bottom: 4px;
`;

export const MainPriceText = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.bold};
  font-size: 22px;
  color: ${({ theme }) => (theme as ThemeProps).colors.title};
  margin-bottom: 12px;
`;

export const PriceSuffixText = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.medium};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeSubtitle};
  color: ${({ theme }) => (theme as ThemeProps).colors.text};
`;

export const SubscribeButton = styled.TouchableOpacity`
  width: 100%;
  background-color: ${({ theme }) => (theme as ThemeProps).colors.button};
  padding: 14px 0;
  border-radius: ${({ theme }) =>
    (theme as ThemeProps).borders.borderRadiusButtonAndInput};
  align-items: center;
`;

export const SubscribeButtonText = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.bold};
  font-size: 15px;
  color: #000000;
`;

export const TrialNoteText = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.regular};
  font-size: ${({ theme }) => (theme as ThemeProps).fonts.sizeText};
  color: ${({ theme }) => (theme as ThemeProps).colors.textPlaceholder};
  margin-top: 8px;
`;

export const AdvicesContainer = styled.View``;

export const Advice = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.regular};
  font-size: 10px;
  text-align: center;
  margin-bottom: 8px;
  color: ${({ theme }) => (theme as ThemeProps).colors.text};
`;

export const AdviceLink = styled.Text`
  font-family: ${({ theme }) => (theme as ThemeProps).fonts.regular};
  font-size: 10px;
  text-decoration-line: underline;
  color: ${({ theme }) => (theme as ThemeProps).colors.text};
`;
