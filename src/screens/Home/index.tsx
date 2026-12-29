import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  RefreshControl,
  StyleSheet,
  BackHandler,
  useWindowDimensions,
  View,
  Platform,
} from 'react-native';
import {
  Container,
  Header,
  CashFlowContainer,
  CashFlowTotal,
  CashFlowDescription,
  HideDataButton,
  FiltersContainer,
  FilterButtonGroup,
  AccountFilterButtonContainer,
  PeriodFilterButtonContainer,
  Transactions,
  SearchButton,
} from './styles';

// Hooks
import { useScreenTrace } from '@hooks/useScreenTrace';
import { useDateNavigation } from '@hooks/useDateNavigation';
import { useSyncTransactions } from '@hooks/useSyncTransactions';
import { useTransactionsQuery } from '@hooks/useTransactionsQuery';
import { useTransactionFiltering } from '@hooks/useTransactionFiltering';

// Utils
import formatCurrency from '@utils/formatCurrency';
import { formatTransactions } from '@utils/formatTransactions';
import { processTransactions } from '@utils/processTransactions';
import { filterTransactionsByAccounts } from '@utils/accountsFilter';
import { canCreateConnection } from '@utils/benefitsLimits';
import { formatSectionHeaderTitle } from '@utils/formatSectionHeaderTitle';
import { FlashListTransactionItem } from '@utils/flattenTransactionsForFlashList';

// Dependencies
import Animated, {
  FadeInUp,
  FadeOutUp,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {
  RectButton,
  Gesture,
  GestureDetector,
} from 'react-native-gesture-handler';
import { useForm } from 'react-hook-form';
import { useTheme } from 'styled-components';
import { isFirstDayOfMonth } from 'date-fns';
import { FlashList } from '@shopify/flash-list';
import { BarChart } from 'react-native-gifted-charts';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useBottomTabBarHeight } from '@hooks/useBottomTabBarHeight';

// Icons
import { EyeIcon } from 'phosphor-react-native/src/icons/Eye';
import { PlusIcon } from 'phosphor-react-native/src/icons/Plus';
import { EyeSlashIcon } from 'phosphor-react-native/src/icons/EyeSlash';
import { MagnifyingGlassIcon } from 'phosphor-react-native/src/icons/MagnifyingGlass';
import { PencilSimpleLineIcon } from 'phosphor-react-native/src/icons/PencilSimpleLine';

// Components
import { Screen } from '@components/Screen';
import { Gradient } from '@components/Gradient';
import { SearchBar } from '@components/SearchBar';
import { FilterButton } from '@components/FilterButton';
import { SectionListHeader } from '@components/SectionListHeader';
import TransactionListItem from '@components/TransactionListItem';
import { SkeletonHomeScreen } from '@components/SkeletonHomeScreen';
import { ListEmptyComponent } from '@components/ListEmptyComponent';
import { AccountFilterButton } from '@components/AccountFilterButton';
import { ModalViewSelection } from '@components/Modals/ModalViewSelection';
import { ModalViewWithoutHeader } from '@components/Modals/ModalViewWithoutHeader';

// Screens
import { ChartPeriodSelect } from '@screens/ChartPeriodSelect';
import { RegisterTransaction } from '@screens/RegisterTransaction';

// Stores
import {
  useSelectedTransactions,
  useClearSelection,
  useSelectedTransactionsCount,
} from '@stores/useTransactionsStore';
import { useUser } from '@stores/userStorage';
import { useQuotes } from '@stores/quotesStorage';
import { useUserConfigs } from '@stores/userConfigsStorage';
import { useBenefits } from '@stores/benefitsStorage';
import { useSelectedPeriod } from '@stores/selectedPeriodStorage';
import { DATABASE_CONFIGS, storageConfig } from '@database/database';
import { useCurrentAccountSelected } from '@stores/currentAccountSelectedStorage';
import { useSelectedAccountsFilter } from '@stores/selectedAccountsFilterStorage';

// Interfaces
import { ThemeProps } from '@interfaces/theme';

// APIs
import api from '@api/api';

// Local
import { useHomeAnimations } from './hooks/useHomeAnimations';
import { PeriodRulerList } from './components/PeriodRulerList';
import { CashFlowInsightCard } from './components/CashFlowInsightCard';
import {
  OnboardingEmptyState,
  shouldShowHomeOnboarding,
} from './components/OnboardingEmptyState';
import { useTransactionHandlers } from './hooks/useTransactionHandlers';

const AnimatedFlashList = Animated.createAnimatedComponent(FlashList);

// Constants
const isAndroid = Platform.OS === 'android';
const FLOATING_BUTTONS_RIGHT_POSITION = 16;
const REGISTER_TRANSACTION_TRANSACTION_BUTTON_BOTTOM_POSITION = isAndroid
  ? 64
  : 96;
const BULK_EDIT_BUTTON_BOTTOM_POSITION = 144;
const CHART_BAR_SPACING = 40;
const CHART_BAR_WIDTH = 8;

function SeparatorComponent() {
  return <View style={{ minHeight: 8, maxHeight: 8 }} />;
}

export function Home() {
  useScreenTrace('home_screen');

  const SCREEN_WIDTH = useWindowDimensions().width;
  const PERIOD_RULER_LIST_COLUMN_WIDTH = (SCREEN_WIDTH - 32) / 6;
  const theme = useTheme() as ThemeProps;
  const bottomTabBarHeight = useBottomTabBarHeight();
  const { id: userID } = useUser();
  const selectedTransactions = useSelectedTransactions();
  const clearSelection = useClearSelection();
  const selectedCount = useSelectedTransactionsCount();
  const { hideAmount, setHideAmount, insights, baseCurrency } =
    useUserConfigs();
  const quotes = useQuotes();
  const { setAccountId: setAccountID, setAccountName } =
    useCurrentAccountSelected();

  const [showInsights, setShowInsights] = useState(true);
  const [showSearchInput, setShowSearchInput] = useState(false);
  const [transactionId, setTransactionId] = useState('');

  const { control, watch, reset } = useForm();
  const searchQuery = watch('search', '');

  const chartPeriodSelectedBottomSheetRef = useRef<BottomSheetModal>(null);
  const registerTransactionBottomSheetRef = useRef<BottomSheetModal>(null);

  const { selectedPeriod, selectedDate, setSelectedDate } = useSelectedPeriod();
  const selectedAccountsFilter = useSelectedAccountsFilter(
    (state) => state.selectedAccountsFilter
  );
  const firstDayOfMonth: boolean = isFirstDayOfMonth(new Date());

  const router = useRouter();
  const widgetParams = useLocalSearchParams<{
    addTransaction?: string;
    hideData?: string;
  }>();

  // Animated header, chart and insights container
  const scrollY = useSharedValue(0);
  const scrollHandlerToTop = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  // Animation styles
  const {
    headerStyleAnimation,
    chartStyleAnimationOpacity,
    insightsStyleAnimationOpacity,
  } = useHomeAnimations({
    scrollY,
    insights,
    showInsights,
    firstDayOfMonth,
  });

  // Animated button register transaction
  const registerTransactionButtonPositionX = useSharedValue(0);
  const registerTransactionButtonPositionY = useSharedValue(0);
  const initialX = useRef(0);
  const initialY = useRef(0);
  const ButtonAnimated = Animated.createAnimatedComponent(RectButton);
  const registerTransactionButtonStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: registerTransactionButtonPositionX.value },
      { translateY: registerTransactionButtonPositionY.value },
    ],
  }));
  const bulkEditionButtonPositionX = useSharedValue(0);
  const bulkEditionButtonPositionY = useSharedValue(0);

  const bulkEditionButtonStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: bulkEditionButtonPositionX.value },
      { translateY: bulkEditionButtonPositionY.value },
    ],
  }));

  const onMoveRegisterTransactionButton = Gesture.Pan()
    .onStart(() => {
      initialX.current = registerTransactionButtonPositionX.value;
      initialY.current = registerTransactionButtonPositionY.value;
    })
    .onUpdate((e) => {
      registerTransactionButtonPositionX.value =
        initialX.current + e.translationX;
      registerTransactionButtonPositionY.value =
        initialY.current + e.translationY;

      bulkEditionButtonPositionX.value = initialX.current + e.translationX;
      bulkEditionButtonPositionY.value = initialY.current + e.translationY;
    })
    .onEnd(() => {
      registerTransactionButtonPositionX.value = withSpring(0);
      registerTransactionButtonPositionY.value = withSpring(0);

      bulkEditionButtonPositionX.value = withSpring(0);
      bulkEditionButtonPositionY.value = withSpring(0);
    });

  const onMovebulkEditButton = Gesture.Pan()
    .onStart(() => {
      initialX.current = registerTransactionButtonPositionX.value;
      initialY.current = registerTransactionButtonPositionY.value;
    })
    .onUpdate((e) => {
      bulkEditionButtonPositionX.value = initialX.current + e.translationX;
      bulkEditionButtonPositionY.value = initialY.current + e.translationY;

      registerTransactionButtonPositionX.value =
        initialX.current + e.translationX;
      registerTransactionButtonPositionY.value =
        initialY.current + e.translationY;
    })
    .onEnd(() => {
      bulkEditionButtonPositionX.value = withSpring(0);
      bulkEditionButtonPositionY.value = withSpring(0);

      registerTransactionButtonPositionX.value = withSpring(0);
      registerTransactionButtonPositionY.value = withSpring(0);
    });

  const { data: transactions, isLoading, isError } = useTransactionsQuery();
  const benefitsUsage = useBenefits((state) => state.usage);
  const benefitsLimits = useBenefits((state) => state.limits);

  const { mutate: syncTransactions, isPending: isSyncing } =
    useSyncTransactions();

  const dynamicStyles = useMemo(
    () =>
      StyleSheet.create({
        header: {
          overflow: 'hidden',
          backgroundColor: theme.colors.backgroundCardHeader,
          borderBottomRightRadius: 75,
          borderBottomLeftRadius: 75,
        },
        insightCard: {
          minHeight: 30,
          marginTop: -8,
          marginBottom: 16,
        },
        animatedButton: {
          width: 45,
          height: 45,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.primary,
          borderRadius: 23,
        },
        bulkEditButton: {
          width: 45,
          height: 45,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.primary,
          borderRadius: 23,
        },
      }),
    [theme]
  );

  const processedData = useMemo(() => {
    if (!transactions) {
      return {
        cashFlowChartData: [],
        currentCashFlow: formatCurrency(baseCurrency.code, 0),
        groupedTransactions: [],
      };
    }

    const transactionsForSelectedAccounts = filterTransactionsByAccounts(
      transactions,
      selectedAccountsFilter
    );

    const transactionsFormattedPtbr = formatTransactions(
      transactionsForSelectedAccounts
    );

    return processTransactions(
      transactionsFormattedPtbr,
      selectedPeriod.period,
      selectedDate,
      quotes,
      baseCurrency.code
    );
  }, [
    transactions,
    selectedAccountsFilter,
    selectedPeriod.period,
    selectedDate,
    quotes,
    baseCurrency.code,
  ]);

  // Chart data is derived directly from the memoized processedData, so any
  // change to the transactions query re-renders the chart with fresh values
  // (a stable reference keeps the memoized children from re-rendering).
  const transactionsFormattedBySelectedPeriod =
    processedData.groupedTransactions;

  // Transaction filtering with search
  const { filteredTransactions } = useTransactionFiltering({
    searchQuery,
    transactionsGrouped: transactionsFormattedBySelectedPeriod,
  });

  // Transaction handlers
  const {
    handleOpenTransaction,
    handleLongPress,
    handleOpenBulkEditModal,
    clearTransactionId,
  } = useTransactionHandlers({
    registerTransactionBottomSheetRef,
    setTransactionId,
  });

  // Date navigation
  const { handleDateChange, handlePressDate } = useDateNavigation({
    selectedPeriod,
    selectedDate,
    setSelectedDate,
  });

  function handleRefresh() {
    syncTransactions();
  }

  function handleOpenPeriodSelectedModal() {
    chartPeriodSelectedBottomSheetRef.current?.present();
  }

  function handleClosePeriodSelectedModal() {
    chartPeriodSelectedBottomSheetRef.current?.dismiss();
  }

  const handleOpenRegisterTransactionModal = useCallback(() => {
    setTransactionId('');
    clearSelection();
    registerTransactionBottomSheetRef.current?.present();
  }, [clearSelection]);

  function handleCloseRegisterTransactionModal() {
    setTransactionId('');
    setAccountID(null);
    setAccountName(null);
    clearSelection();
    registerTransactionBottomSheetRef.current?.dismiss();
  }

  const handleConnectInstitution = useCallback(() => {
    const canConnect = canCreateConnection(benefitsUsage, benefitsLimits);
    router.navigate(
      canConnect
        ? '/accounts/bankingIntegrations'
        : '/options/subscription'
    );
  }, [benefitsLimits, benefitsUsage, router]);

  // Widget "+" deep link: land on Home and auto-open the register sheet
  // (WDG-15/WDG-27). Clearing the param lets repeat taps re-fire.
  useEffect(() => {
    if (widgetParams.addTransaction === 'true') {
      handleOpenRegisterTransactionModal();
      router.setParams({ addTransaction: undefined });
    }
  }, [widgetParams.addTransaction, router]);

  async function handleHideData() {
    try {
      const { status } = await api.patch(`user/${userID}/configs`, {
        hide_amount: !hideAmount,
      });

      if (status === 200) {
        storageConfig.set(`${DATABASE_CONFIGS}.hideAmount`, !hideAmount);
        setHideAmount(!hideAmount);
      }
    } catch (error) {
      Alert.alert(
        'Não foi possível salvar suas configurações. Por favor, tente novamente.'
      );
    }
  }

  function handleHideCashFlowInsights() {
    setShowInsights(false);
  }

  // Widget eye deep link: toggle hide-amounts via the existing handler
  // (WDG-21/WDG-33). Same param lifecycle as the add-transaction flow.
  useEffect(() => {
    if (widgetParams.hideData === 'true') {
      handleHideData();
      router.setParams({ hideData: undefined });
    }
  }, [widgetParams.hideData, router]);

  function renderEmpty() {
    if (
      shouldShowHomeOnboarding({
        transactions,
        isLoading,
        isError,
        searchQuery,
      })
    ) {
      return (
        <OnboardingEmptyState
          onAddTransaction={handleOpenRegisterTransactionModal}
          onConnectInstitution={handleConnectInstitution}
        />
      );
    }

    return <ListEmptyComponent />;
  }

  useEffect(() => {
    BackHandler.addEventListener('hardwareBackPress', () => true);
  }, []);

  if (isLoading && !transactions) {
    return (
      <Screen>
        <SkeletonHomeScreen />
      </Screen>
    );
  }

  if (isError) {
    Alert.alert(
      'Erro',
      'Não foi possível carregar suas transações. Por favor, tente novamente'
    );
  }

  return (
    <Screen>
      <Container>
        <Gradient />

        <Header>
          <CashFlowContainer>
            <CashFlowTotal>
              {!hideAmount ? processedData.currentCashFlow : '•••••'}
            </CashFlowTotal>
            <CashFlowDescription>Fluxo de Caixa</CashFlowDescription>
          </CashFlowContainer>

          <SearchButton
            onPress={() => {
              setShowSearchInput((prevState) => {
                if (prevState) reset();
                return !prevState;
              });
            }}
          >
            <MagnifyingGlassIcon size={20} color={theme.colors.primary} />
          </SearchButton>

          <HideDataButton onPress={() => handleHideData()}>
            {!hideAmount ? (
              <EyeSlashIcon size={20} color={theme.colors.primary} />
            ) : (
              <EyeIcon size={20} color={theme.colors.primary} />
            )}
          </HideDataButton>
        </Header>

        <Animated.View style={[headerStyleAnimation, dynamicStyles.header]}>
          <FiltersContainer>
            <FilterButtonGroup>
              <AccountFilterButtonContainer>
                <AccountFilterButton />
              </AccountFilterButtonContainer>
              <PeriodFilterButtonContainer>
                <FilterButton
                  title={`Por ${selectedPeriod.name}`}
                  onPress={() => handleOpenPeriodSelectedModal()}
                />
              </PeriodFilterButtonContainer>
            </FilterButtonGroup>
          </FiltersContainer>

          <Animated.View
            testID='home-cash-flow-chart-container'
            style={[chartStyleAnimationOpacity, { paddingRight: 16 }]}
          >
            <BarChart
              data={processedData.cashFlowChartData}
              height={80}
              barWidth={CHART_BAR_WIDTH}
              spacing={CHART_BAR_SPACING}
              roundedTop
              labelWidth={30}
              xAxisThickness={1}
              yAxisThickness={0}
              xAxisColor={theme.colors.xAxisColor}
              noOfSections={3}
              xAxisTextNumberOfLines={2}
              scrollToEnd
              isAnimated
              formatYLabel={(label: string) => {
                const value = Number(label);
                const k = Math.floor(value / 1000);
                return k > 0 ? `${k}k` : String(value);
              }}
              yAxisTextStyle={{
                fontSize: 10,
                color: theme.colors.textPlaceholder,
              }}
              xAxisLabelTextStyle={{
                fontSize: 10,
                color: theme.colors.xAxisLabel,
              }}
              rulesThickness={1}
              rulesColor={theme.colors.chartRule}
            />
          </Animated.View>

          <Animated.View>
            <PeriodRulerList
              cashFlows={processedData.cashFlowChartData}
              selectedPeriod={selectedPeriod}
              selectedDate={selectedDate}
              handleDateChange={handleDateChange}
              handlePressDate={handlePressDate}
              periodRulerListColumnWidth={PERIOD_RULER_LIST_COLUMN_WIDTH}
            />
          </Animated.View>

          {insights && showInsights && firstDayOfMonth && (
            <Animated.View
              style={[insightsStyleAnimationOpacity, dynamicStyles.insightCard]}
            >
              <CashFlowInsightCard
                cashFlows={processedData.cashFlowChartData}
                selectedDate={selectedDate}
                onClose={() => handleHideCashFlowInsights()}
              />
            </Animated.View>
          )}
        </Animated.View>

        {showSearchInput && (
          <SearchBar
            control={control}
            onClear={() => reset()}
            style={{ marginHorizontal: 16 }}
          />
        )}

        <Transactions>
          <AnimatedFlashList
            data={filteredTransactions}
            keyExtractor={(item: any) =>
              item.isHeader ? String(item.headerTitle) : String(item.id)
            }
            renderItem={({ item, index }: any) => {
              if (item.isHeader) {
                return (
                  <SectionListHeader
                    data={{
                      title: formatSectionHeaderTitle(item.headerTitle),
                      total: item.headerTotal,
                    }}
                  />
                );
              }
              return (
                <TransactionListItem
                  key={item.id}
                  data={item}
                  index={index}
                  hideAmount={hideAmount}
                  onPress={() => handleOpenTransaction(item.id)}
                  onLongPress={() => handleLongPress(item.id)}
                />
              );
            }}
            getItemType={(item) =>
              (item as FlashListTransactionItem).isHeader
                ? 'sectionHeader'
                : 'row'
            }
            ListEmptyComponent={
              searchQuery.trim() ? (
                <ListEmptyComponent
                  text={`Nenhuma transação encontrada para "${searchQuery}".`}
                />
              ) : (
                () => renderEmpty()
              )
            }
            refreshControl={
              <RefreshControl
                refreshing={isSyncing}
                onRefresh={() => handleRefresh()}
              />
            }
            showsVerticalScrollIndicator={false}
            onScroll={scrollHandlerToTop}
            scrollEventThrottle={16}
            ItemSeparatorComponent={() => SeparatorComponent()}
            contentContainerStyle={{
              paddingTop: 16,
              paddingBottom: bottomTabBarHeight + 8,
            }}
          />
        </Transactions>

        {selectedTransactions.length > 0 && (
          <GestureDetector gesture={onMovebulkEditButton}>
            <Animated.View
              entering={FadeInUp.duration(300)}
              exiting={FadeOutUp.duration(300)}
              style={[
                bulkEditionButtonStyle,
                {
                  position: 'absolute',
                  right: FLOATING_BUTTONS_RIGHT_POSITION,
                  bottom: BULK_EDIT_BUTTON_BOTTOM_POSITION,
                },
              ]}
            >
              <ButtonAnimated
                onPress={handleOpenBulkEditModal}
                style={dynamicStyles.bulkEditButton}
              >
                <PencilSimpleLineIcon
                  size={24}
                  color={theme.colors.background}
                />
              </ButtonAnimated>
            </Animated.View>
          </GestureDetector>
        )}

        <GestureDetector gesture={onMoveRegisterTransactionButton}>
          <Animated.View
            style={[
              registerTransactionButtonStyle,
              {
                position: 'absolute',
                right: FLOATING_BUTTONS_RIGHT_POSITION,
                bottom: REGISTER_TRANSACTION_TRANSACTION_BUTTON_BOTTOM_POSITION,
              },
            ]}
          >
            <ButtonAnimated
              onPress={() => handleOpenRegisterTransactionModal()}
              style={dynamicStyles.animatedButton}
            >
              <PlusIcon size={24} color={theme.colors.background} />
            </ButtonAnimated>
          </Animated.View>
        </GestureDetector>

        <ModalViewSelection
          title='Selecione o período'
          bottomSheetRef={chartPeriodSelectedBottomSheetRef}
          snapPoints={['50%']}
        >
          <ChartPeriodSelect
            period={selectedPeriod}
            closeSelectPeriod={() => handleClosePeriodSelectedModal()}
          />
        </ModalViewSelection>

        <ModalViewWithoutHeader
          bottomSheetRef={registerTransactionBottomSheetRef}
          snapPoints={['100%']}
        >
          <RegisterTransaction
            id={transactionId}
            onOpenTransaction={(nextId) => setTransactionId(nextId)}
            resetId={clearTransactionId}
            closeRegisterTransaction={() =>
              handleCloseRegisterTransactionModal()
            }
            isBulkEdit={transactionId === 'bulk-edit'}
            selectedTransactionIds={selectedTransactions}
          />
        </ModalViewWithoutHeader>
      </Container>
    </Screen>
  );
}
