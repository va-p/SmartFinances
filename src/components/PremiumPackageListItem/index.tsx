import React from 'react';
import {
  Container,
  DiscountPrice,
  ImgContainer,
  PriceContainer,
  TrialAdvice,
} from './styles';

import { useTheme } from 'styled-components';

import { ThemeProps } from '@interfaces/theme';
import { PackageProps } from '@interfaces/premiumPackage';

type Props = {
  data: PackageProps;
  onPress: () => void;
};

export function PremiumPackageListItem({ data, onPress }: Props) {
  const theme: ThemeProps = useTheme();

  function getPeriodKey(): 'ANNUAL' | 'SIX_MONTH' | 'MONTHLY' {
    if (
      data.packageType === 'SIX_MONTH' ||
      data.product.subscriptionPeriod === 'P6M' ||
      data.product.identifier.includes('biannual')
    ) {
      return 'SIX_MONTH';
    }

    if (
      data.packageType === 'ANNUAL' ||
      data.product.subscriptionPeriod === 'P1Y' ||
      data.product.identifier.includes('annual')
    ) {
      return 'ANNUAL';
    }

    return 'MONTHLY';
  }

  const periodKey = getPeriodKey();

  function getPlanTierLabel() {
    const id = data.product.identifier.toLowerCase();
    if (id.startsWith('ultimate')) return 'Ultimate';
    if (id.startsWith('pro')) return 'Pro';
    if (id.startsWith('plus')) return 'Plus';
    return '';
  }

  function getReccurencyStringDate() {
    switch (periodKey) {
      case 'ANNUAL':
        return 'Ano ';
      case 'SIX_MONTH':
        return '6 meses ';
      case 'MONTHLY':
      default:
        return 'Mês ';
    }
  }

  function getTrialPeriod() {
    if (data.product.introPrice) {
      const unitMap: Record<string, string> = {
        DAY: data.product.introPrice.periodNumberOfUnits === 1 ? 'dia' : 'dias',
        WEEK:
          data.product.introPrice.periodNumberOfUnits === 1
            ? 'semana'
            : 'semanas',
        MONTH:
          data.product.introPrice.periodNumberOfUnits === 1 ? 'mês' : 'meses',
        YEAR:
          data.product.introPrice.periodNumberOfUnits === 1 ? 'ano' : 'anos',
      };

      const unit = unitMap[data.product.introPrice.periodUnit] ?? 'dias';
      return `${data.product.introPrice.periodNumberOfUnits} ${unit}`;
    }

    return undefined;
  }

  return (
    <Container onPress={onPress}>
      <ImgContainer />

      <DiscountPrice style={{ fontFamily: theme.fonts.bold, fontSize: 13 }}>
        {getPlanTierLabel()}
      </DiscountPrice>

      <PriceContainer>
        <DiscountPrice style={{ fontFamily: theme.fonts.medium }}>
          {data.product.priceString}/{getReccurencyStringDate()}
          {periodKey === 'ANNUAL' && (
            <DiscountPrice style={{ fontSize: 11 }}>(-30%)</DiscountPrice>
          )}
          {periodKey === 'SIX_MONTH' && (
            <DiscountPrice style={{ fontSize: 11 }}>(-8%)</DiscountPrice>
          )}
        </DiscountPrice>
      </PriceContainer>

      {periodKey !== 'MONTHLY' && data.product.pricePerMonthString && (
        <DiscountPrice style={{ fontSize: 11 }}>
          Somente {data.product.pricePerMonthString}/mês
        </DiscountPrice>
      )}

      {data.product.introPrice && (
        <TrialAdvice>Com {getTrialPeriod()} de teste grátis</TrialAdvice>
      )}
    </Container>
  );
}
