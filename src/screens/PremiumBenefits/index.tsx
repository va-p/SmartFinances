import React, { useCallback, useMemo, useState } from 'react';
import { LayoutChangeEvent } from 'react-native';
import {
  Advice,
  AdviceLink,
  AdvicesContainer,
  CheckoutCard,
  Container,
  CycleButton,
  CycleDiscountPlaceholder,
  CycleDiscountText,
  CycleLabelText,
  CycleSelectorContainer,
  Description,
  HighlightBadge,
  HighlightBadgeText,
  MainPriceText,
  PremiumBenefitsContainer,
  PriceEquivalentText,
  PriceSuffixText,
  ScrollContent,
  SubscribeButton,
  SubscribeButtonText,
  TierCard,
  TierCardHeader,
  TierCardTagline,
  TierCardTitle,
  TierSelectorContainer,
  TierTabButton,
  TierTabHighlight,
  TierTabText,
  Title,
  TrialNoteText,
} from './styles';

import {
  withTiming,
  useSharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';

import formatDatePtBr from '@utils/formatDatePtBr';
import { useRevenueCat } from '@providers/RevenueCatProvider';

import { Screen } from '@components/Screen';
import { Header } from '@components/Header';
import { Gradient } from '@components/Gradient';

import { addDays } from 'date-fns';
import { useFocusEffect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { scheduleOnRN } from 'react-native-worklets';

import { eUrl } from '@enums/enumsUrl';

import { Benefit } from './components/Benefit';

type PlanTier = 'plus' | 'pro' | 'ultimate';
type BillingCycle = 'MONTHLY' | 'SIX_MONTH' | 'ANNUAL';

const PLAN_TIERS: PlanTier[] = ['plus', 'pro', 'ultimate'];

const TIER_DETAILS: Record<
  PlanTier,
  {
    name: string;
    tagline: string;
    highlight?: string;
    benefits: string[];
  }
> = {
  plus: {
    name: 'Plus',
    tagline: 'Organização inteligente no dia a dia',
    benefits: [
      'Armazenamento Ilimitado de Imagens',
      'Sincronize até 3 Contas, Investimentos ou Cartões com o Open Finance',
      'Categorização Automática das Transações com Inteligência Artificial',
    ],
  },
  pro: {
    name: 'Pro',
    tagline: 'Automação bancária para todas as contas',
    highlight: 'Recomendado',
    benefits: [
      'Tudo do plano Plus',
      'Sincronize até 5 Contas, Investimentos ou Cartões com o Open Finance',

      'Insights Inteligentes e Dicas Personalizadas Gerados pela nossa Inteligência Artificial',
    ],
  },
  ultimate: {
    name: 'Ultimate',
    tagline: 'Controle patrimonial completo para toda a família',
    benefits: [
      'Tudo do plano Pro',
      'Sincronize até 10 Contas, Investimentos ou Cartões com o Open Finance',
      'Suporte Prioritário e Acesso Antecipado a Novos Recursos',
    ],
  },
};

const CYCLE_META: Record<BillingCycle, { label: string; suffix: string }> = {
  MONTHLY: { label: 'Mensal', suffix: '/mês' },
  SIX_MONTH: { label: '6 meses', suffix: '/semestre' },
  ANNUAL: { label: 'Anual', suffix: '/ano' },
};

type TierTabProps = {
  tier: PlanTier;
  isActive: boolean;
  onPress: (tier: PlanTier) => void;
};

function TierTab({ tier, isActive, onPress }: TierTabProps) {
  const handlePress = useCallback(() => onPress(tier), [onPress, tier]);

  return (
    <TierTabButton
      testID={`tier-tab-${tier}`}
      isActive={isActive}
      onPress={handlePress}
    >
      <TierTabText isActive={isActive}>{TIER_DETAILS[tier].name}</TierTabText>
    </TierTabButton>
  );
}

export function PremiumBenefits() {
  const [selectedTier, setSelectedTier] = useState<PlanTier>('pro');
  const [selectedCycle, setSelectedCycle] = useState<BillingCycle>('ANNUAL');
  const [subscriptionEndDate, setSubscriptionEndDate] = useState(
    formatDatePtBr(new Date()).extensive
  );

  const { offerings, packages, purchasePackage, restorePurchasesUser } =
    useRevenueCat();

  const [tierSelectorWidth, setTierSelectorWidth] = useState(0);
  const selectedTierIndex = PLAN_TIERS.indexOf(selectedTier);
  const buttonWidth = Math.max(tierSelectorWidth - 8, 0) / PLAN_TIERS.length;
  const tabPositionX = useSharedValue(0);

  const animatedTierTabStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tabPositionX.value }],
  }));

  const selectedPackage = useMemo(() => {
    const rawList = offerings?.all
      ? Object.values(offerings.all).flatMap((off) => off.availablePackages)
      : packages;

    return rawList.find((pack) => {
      const tier = pack.product.identifier.split(':')[0]?.toLowerCase();
      if (tier !== selectedTier) return false;

      if (selectedCycle === 'MONTHLY') {
        return (
          pack.packageType === 'MONTHLY' ||
          pack.product.subscriptionPeriod === 'P1M'
        );
      }
      if (selectedCycle === 'SIX_MONTH') {
        return (
          pack.packageType === 'SIX_MONTH' ||
          pack.product.subscriptionPeriod === 'P6M' ||
          pack.product.identifier.includes('biannual')
        );
      }
      return (
        pack.packageType === 'ANNUAL' ||
        pack.product.subscriptionPeriod === 'P1Y' ||
        pack.product.identifier.includes('annual')
      );
    });
  }, [offerings, packages, selectedTier, selectedCycle]);

  const discountByCycle = useMemo(() => {
    const rawList = offerings?.all
      ? Object.values(offerings.all).flatMap((off) => off.availablePackages)
      : packages;

    const tierPacks = rawList.filter(
      (pack) =>
        pack.product.identifier.split(':')[0]?.toLowerCase() === selectedTier
    );

    const monthlyPack = tierPacks.find(
      (p) =>
        p.packageType === 'MONTHLY' || p.product.subscriptionPeriod === 'P1M'
    );
    const sixMonthPack = tierPacks.find(
      (p) =>
        p.packageType === 'SIX_MONTH' ||
        p.product.subscriptionPeriod === 'P6M' ||
        p.product.identifier.includes('biannual')
    );
    const annualPack = tierPacks.find(
      (p) =>
        p.packageType === 'ANNUAL' ||
        p.product.subscriptionPeriod === 'P1Y' ||
        p.product.identifier.includes('annual')
    );

    const monthlyPrice = monthlyPack?.product.price ?? 0;

    const calcDiscount = (cyclePrice: number | undefined, months: number) => {
      if (!monthlyPrice || !cyclePrice) return undefined;
      const fullPrice = monthlyPrice * months;
      const pct = Math.round(((fullPrice - cyclePrice) / fullPrice) * 100);
      return pct > 0 ? `${pct}%` : undefined;
    };

    return {
      MONTHLY: undefined,
      SIX_MONTH: calcDiscount(sixMonthPack?.product.price, 6),
      ANNUAL: calcDiscount(annualPack?.product.price, 12),
    };
  }, [offerings, packages, selectedTier]);

  const onTierSelectorLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { width } = event.nativeEvent.layout;
      const nextButtonWidth = Math.max(width - 8, 0) / PLAN_TIERS.length;

      tabPositionX.value = nextButtonWidth * selectedTierIndex;
      setTierSelectorWidth(width);
    },
    [selectedTierIndex, tabPositionX]
  );

  const handleTierPress = useCallback((tier: PlanTier) => {
    setSelectedTier(tier);
  }, []);

  const onTierTabPress = useCallback(
    (tier: PlanTier) => {
      const index = PLAN_TIERS.indexOf(tier);

      tabPositionX.value = withTiming(buttonWidth * index, {}, () => {
        scheduleOnRN(handleTierPress, tier);
      });
    },
    [buttonWidth, handleTierPress, tabPositionX]
  );

  async function handlePurchase() {
    if (!selectedPackage) return;
    await purchasePackage(selectedPackage);
  }

  async function handleClickPrivacyPolicy() {
    await WebBrowser.openBrowserAsync(eUrl.PRIVACY_POLICY_URL);
  }

  async function handleClickTermsOfUse() {
    await WebBrowser.openBrowserAsync(eUrl.TERMS_OF_USE_URL);
  }

  useFocusEffect(
    useCallback(() => {
      const subscriptionEndDateAux = addDays(new Date(), 14);
      setSubscriptionEndDate(formatDatePtBr(subscriptionEndDateAux).extensive);
    }, [])
  );

  const tierInfo = TIER_DETAILS[selectedTier];
  const cycleInfo = CYCLE_META[selectedCycle];

  return (
    <Screen>
      <Container>
        <Gradient />

        <Header.Root>
          <Header.BackButton />
          <Header.Title title='Escolha seu plano' />
        </Header.Root>

        <ScrollContent>
          <Title>Smart Finances Premium</Title>

          <Description>
            Escolha o nível ideal para o seu momento financeiro
          </Description>

          <TierSelectorContainer
            testID='tier-selector'
            onLayout={onTierSelectorLayout}
          >
            <TierTabHighlight
              testID='tier-tab-highlight'
              style={[animatedTierTabStyle, { width: buttonWidth }]}
            />

            {PLAN_TIERS.map((tier) => (
              <TierTab
                key={tier}
                tier={tier}
                isActive={selectedTier === tier}
                onPress={onTierTabPress}
              />
            ))}
          </TierSelectorContainer>

          <TierCard>
            <TierCardHeader>
              <TierCardTitle>Smart Finances {tierInfo.name}</TierCardTitle>
              {tierInfo.highlight && (
                <HighlightBadge>
                  <HighlightBadgeText>{tierInfo.highlight}</HighlightBadgeText>
                </HighlightBadge>
              )}
            </TierCardHeader>

            <TierCardTagline>{tierInfo.tagline}</TierCardTagline>

            <PremiumBenefitsContainer>
              {tierInfo.benefits.map((benefit) => (
                <Benefit key={benefit} description={benefit} />
              ))}
            </PremiumBenefitsContainer>
          </TierCard>

          <CycleSelectorContainer>
            {(['MONTHLY', 'SIX_MONTH', 'ANNUAL'] as BillingCycle[]).map(
              (cycle) => {
                const active = selectedCycle === cycle;
                const meta = CYCLE_META[cycle];
                const discount = discountByCycle[cycle];

                return (
                  <CycleButton
                    key={cycle}
                    isActive={active}
                    onPress={() => setSelectedCycle(cycle)}
                  >
                    {discount ? (
                      <CycleDiscountText>
                        Economize {discount}
                      </CycleDiscountText>
                    ) : (
                      <CycleDiscountPlaceholder> </CycleDiscountPlaceholder>
                    )}

                    <CycleLabelText>{meta.label}</CycleLabelText>
                  </CycleButton>
                );
              }
            )}
          </CycleSelectorContainer>

          {selectedPackage && (
            <CheckoutCard>
              <PriceEquivalentText>
                {selectedCycle !== 'MONTHLY' &&
                selectedPackage.product.pricePerMonthString
                  ? `Equivalente a ${selectedPackage.product.pricePerMonthString}/mês`
                  : 'Cobrança recorrente mensal'}
              </PriceEquivalentText>

              <MainPriceText>
                {selectedPackage.product.priceString}
                <PriceSuffixText>{cycleInfo.suffix}</PriceSuffixText>
              </MainPriceText>

              <SubscribeButton onPress={() => handlePurchase()}>
                <SubscribeButtonText>
                  Assinar {tierInfo.name} ({cycleInfo.label})
                </SubscribeButtonText>
              </SubscribeButton>

              {selectedPackage.product.introPrice && (
                <TrialNoteText>
                  Inclui 1 mês de teste grátis • Cancele quando quiser
                </TrialNoteText>
              )}
            </CheckoutCard>
          )}

          <AdvicesContainer>
            <Advice>
              Você pode cancelar sua assinatura a qualquer momento durante o
              período de testes. O período de testes expirará em{' '}
              {subscriptionEndDate}.
            </Advice>

            <Advice>
              Já assinou o Smart Finances?{' '}
              <AdviceLink onPress={async () => restorePurchasesUser()}>
                Restaurar assinatura
              </AdviceLink>
              .
            </Advice>

            <Advice>
              Ao comprar a assinatura do Smart Finances, você aceita a nossa{' '}
              <AdviceLink onPress={() => handleClickPrivacyPolicy()}>
                Política de Privacidade
              </AdviceLink>{' '}
              e nossos{' '}
              <AdviceLink onPress={() => handleClickTermsOfUse()}>
                Termos de Uso.
              </AdviceLink>
            </Advice>
          </AdvicesContainer>
        </ScrollContent>
      </Container>
    </Screen>
  );
}
