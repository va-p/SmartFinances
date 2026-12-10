import React from 'react';
import {
  Container,
  DetailsContainer,
  IconContainer,
  NameContainer,
  Name,
  Amount,
  AmountsContainer,
  IconsContainer
} from './styles';

import { useTheme } from 'styled-components';
import { FadeInUp } from 'react-native-reanimated';
import { RectButtonProps } from 'react-native-gesture-handler';

import { StarIcon } from 'phosphor-react-native/src/icons/Star';
import { CaretRightIcon } from 'phosphor-react-native/src/icons/CaretRight';
import { CheckCircleIcon } from 'phosphor-react-native/src/icons/CheckCircle';

import { ThemeProps } from '@interfaces/theme';
import { AccountProps } from '@interfaces/accounts';

type Props = RectButtonProps & {
  data: AccountProps;
  index: number;
  icon: any;
  hideAmount?: boolean;
  isActive?: boolean;
};

export function AccountListItem({
  data,
  index,
  icon,
  hideAmount = false,
  isActive = false,
  ...rest
}: Props) {
  const theme = useTheme() as ThemeProps;

  function getAccountName(): string {
    if (data.bankingIntegration?.bankName && data.name) {
      return `${data.bankingIntegration?.bankName} • ${data.name}`;
    }

    return data.name;
  }

  return (
    <Container entering={FadeInUp.delay(index * 100)} {...rest}>
      <DetailsContainer>
        <IconContainer>{icon}</IconContainer>
        <NameContainer>
          <Name>{getAccountName()}</Name>
          <AmountsContainer>
            <Amount>{!hideAmount ? data.balance : '•••••'}</Amount>
            {data.totalAccountAmountConverted && (
              <Amount style={{ fontSize: 12 }}>
                ({!hideAmount ? data.totalAccountAmountConverted : '•••••'})
              </Amount>
            )}
          </AmountsContainer>
        </NameContainer>
      </DetailsContainer>

      <IconsContainer>
        {data.isDefault ? (
          <StarIcon size={20} weight='regular' color={theme.colors.primary} />
        ) : (
          ''
        )}

        {isActive && (
          <CheckCircleIcon size={20} color={theme.colors.primary} />
        )}
      </IconsContainer>
    </Container>
  );
}
