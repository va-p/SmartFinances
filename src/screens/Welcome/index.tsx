import React from 'react';
import { Platform } from 'react-native';
import {
  Container,
  Content,
  LogoWrapper,
  Logo,
  LogoText,
  Title,
} from './styles';

const LOGO_URL = '@assets/logo.png';

export function Welcome() {
  return (
    <Container behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Content testID='welcome-content'>
        <LogoWrapper>
          <Logo source={require(LOGO_URL)} style={{ width: '30%' }} />
        </LogoWrapper>
        <LogoText>Smart Finances</LogoText>

        <Title>
          Controle suas {'\n'}finanças de forma {'\n'}
          <Title primary>simples</Title> e <Title primary>precisa</Title>
        </Title>
      </Content>

    </Container>
  );
}
