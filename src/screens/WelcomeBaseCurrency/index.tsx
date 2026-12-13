import React, { useRef } from 'react';

import {
  Container,
  Content,
  Title,
  Text,
  SelectButtonContainer,
} from './styles';

import { BottomSheetModal } from '@gorhom/bottom-sheet';

import { CoinsIcon } from 'phosphor-react-native/src/icons/Coins';

import { useTheme } from 'styled-components';

import { SelectButton } from '@components/SelectButton';
import { BaseCurrencySelectSheet } from '@components/BaseCurrencySelectSheet';

import { useUserConfigs } from '@stores/userConfigsStorage';


import { ThemeProps } from '@interfaces/theme';

// Welcome flow step (BC-12): educates the user that a default currency can
// be set and offers the selection right here. RegisterAccount's
// bottom-sheet pattern drives the shared BaseCurrencySelectSheet.
export function WelcomeBaseCurrency() {
  const theme = useTheme() as ThemeProps;
  const currencyBottomSheetRef = useRef<BottomSheetModal>(null);

  const baseCurrency = useUserConfigs((state) => state.baseCurrency);

  function handleOpenSelectCurrencyModal() {
    currencyBottomSheetRef.current?.present();
  }


  return (
    <Container>
      <Content testID='welcome-base-currency-content'>
        <CoinsIcon size={40} color={theme.colors.primary} style={{ marginBottom: -16 }} />

        <Title>
          Escolha sua {'\n'}
          <Title primary>moeda</Title>
        </Title>

        <Text>
          Você pode definir qual a moeda padrão para ver seus saldos e totais no app.
          Selecione-a abaixo.
        </Text>

        <SelectButtonContainer>
          <SelectButton
            title='Moeda base'
            subTitle={baseCurrency.name}
            icon={<CoinsIcon color={theme.colors.primary} />}
            onPress={() => handleOpenSelectCurrencyModal()}
          />
        </SelectButtonContainer>
      </Content>


      <BaseCurrencySelectSheet bottomSheetRef={currencyBottomSheetRef} />
    </Container>
  );
}
