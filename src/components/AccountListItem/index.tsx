import React from 'react';
import {
  Container,
  DetailsContainer,
  IconContainer,
  NameContainer,
  Name,
  Amount,
  AmountsContainer,
} from './styles';

import { useTheme } from 'styled-components';

import { FadeInUp } from 'react-native-reanimated';
import { RectButtonProps } from 'react-native-gesture-handler';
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

  return (
    <Container entering={FadeInUp.delay(index * 100)} {...rest}>
      <DetailsContainer>
        <IconContainer>{icon}</IconContainer>
        <NameContainer>
          <Name>{data.name}</Name>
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
      {isActive ? (
        <CheckCircleIcon size={20} color={theme.colors.primary} />
      ) : (
        <CaretRightIcon size={16} color={theme.colors.text} />
      )}
    </Container>
  );
}
