import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Dimensions,
  FlatList,
  Keyboard,
  Platform,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import {
  Container,
  MainContent,
  Header,
  TitleContainer,
  Title,
  HeaderRow,
  ContentScroll,
  TransactionImageContainer,
  TransactionImage,
  TransactionsTypes,
  Footer,
  InputTransactionValuesContainer,
  InputTransactionValueGroup,
  DateSelectorContainer,
  DateSelectorLeft,
  DateSelectorLabel,
  DatePillsLeft,
  DatePill,
  DatePillText,
} from './styles';

// Hooks
import {
  useCreateTransactionMutation,
  useUpdateTransactionMutation,
  useDeleteTransactionMutation,
} from '@hooks/useTransactionMutations';
import { useTagsQuery } from '@hooks/useTagsQuery';
import { useScreenTrace } from '@hooks/useScreenTrace';
import { useAccountsQuery } from '@hooks/useAccountsQuery';
import { useBulkTransactionsQuery } from '@hooks/useBulkTransactionsQuery';
import { useTransactionDetailQuery } from '@hooks/useTransactionDetailQuery';
import { useTransferDirection } from '@hooks/useTransferDirection';

// Utils
import {
  filterCounterpartTransactions,
  formatAccountLabel,
  resolveTransferLinkTitle,
  shouldShowTransferLink,
} from '@utils/transferLink';
import {
  buildBulkEditPayload,
  buildSingleLegTransferPayload,
  buildTransferCreatePayload,
  buildTransferEditPayload,
  canSelectTransferTab,
  convertWithRate,
  getExchangeRate,
  normalizeTags,
  resolveConversionPrimaryType,
  resolveCounterpartSlotTitle,
  resolveSingleLegRate,
  resolveTransactionTab,
  resolveTransferDestinationAccount,
} from '@utils/transactionPayload';
import {
  buildSubscriptionDesignationPayload,
  resolveRecurringSwitch,
  resolveRecurrenceHydration,
  resolveRecurrenceSaved,
  resolveSubscriptionSwitch,
} from '@utils/subscriptionDesignation';
import { computeKeyboardOverlap } from '@utils/keyboardScroll';
import { pickDefaultAccount } from '@utils/pickDefaultAccount';
import { formatQuotaMessage } from '@utils/quotaMessage';

// Dependencies
import {
  addDays,
  format,
  subDays,
  isToday,
  isTomorrow,
  isYesterday,
} from 'date-fns';
import axios from 'axios';
import { ptBR } from 'date-fns/locale';
import { useForm } from 'react-hook-form';
import { useTheme } from 'styled-components';
import * as ImagePicker from 'expo-image-picker';
import ImageView from 'react-native-image-viewing';
import { yupResolver } from '@hookform/resolvers/yup';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { BorderlessButton } from 'react-native-gesture-handler';
import DateTimePicker from '@react-native-community/datetimepicker';

// Icons
import { XIcon } from 'phosphor-react-native/src/icons/X';
import { QuestionIcon } from 'phosphor-react-native/src/icons/Question';
import { TagIcon } from 'phosphor-react-native/src/icons/Tag';
import { TrashIcon } from 'phosphor-react-native/src/icons/Trash';
import { ImageIcon } from 'phosphor-react-native/src/icons/Image';
import { WalletIcon } from 'phosphor-react-native/src/icons/Wallet';
import { RepeatIcon } from 'phosphor-react-native/src/icons/Repeat';
import { ReceiptIcon } from 'phosphor-react-native/src/icons/Receipt';
import { CalendarIcon } from 'phosphor-react-native/src/icons/Calendar';
import { PencilSimpleIcon } from 'phosphor-react-native/src/icons/PencilSimple';
import { ArrowsLeftRightIcon } from 'phosphor-react-native/src/icons/ArrowsLeftRight';

// Components
import { Screen } from '@components/Screen';
import { Button } from '@components/Button';
import { Gradient } from '@components/Gradient';
import { TagProps } from '@components/TagListItem';
import { Accordion } from '@components/Accordion';
import { ButtonToggle } from '@components/ButtonToggle';
import { SelectButton } from '@components/SelectButton';
import { ModalViewSelection } from '@components/Modals/ModalViewSelection';
import { ControlledInputValue } from '@components/Form/ControlledInputValue';
import { ControlledInputWithIcon } from '@components/Form/ControlledInputWithIcon';
import { CurrencySelectButton } from '@screens/RegisterTransaction/components/CurrencySelectButton';
import { CategorySelectButton } from '@screens/RegisterTransaction/components/CategorySelectButton';
import { SpotlightWalkthrough } from '@screens/RegisterTransaction/components/SpotlightWalkthrough';
import { TransactionTypeButton } from '@components/TransactionListItem/components/TransactionTypeButton';
import { TagListItemRegisterTransaction } from '@screens/RegisterTransaction/components/TagListItemRegisterTransaction';
import { useRegisterTransactionTour } from '@screens/RegisterTransaction/components/SpotlightWalkthrough/useRegisterTransactionTour';

// Screens
import { AccountSelect } from '@screens/AccountSelect';
import { TransactionSelect } from '@screens/TransactionSelect';
import { CategorySelect } from '@screens/CategorySelect';
import { CurrencySelect } from '@screens/CurrencySelect';
import { RecurrenceSelect } from '@screens/RecurrenceSelect';

// Storages
import { useUser } from '@stores/userStorage';
import { useQuotes } from '@stores/quotesStorage';
import { useUserConfigs } from '@stores/userConfigsStorage';
import { useCurrentAccountSelected } from '@stores/currentAccountSelectedStorage';

// Stores
import { useClearSelection } from '@stores/useTransactionsStore';

// APIs
import api from '@api/api';

// Interfaces
import { ThemeProps } from '@interfaces/theme';
import { TransactionProps } from '@interfaces/transactions';
import { AccountProps } from '@interfaces/accounts';
import { CategoryProps } from '@interfaces/categories';
import { CurrencyProps, TransactionCurrencyProps } from '@interfaces/currencies';

// Form
import { FormData, schema } from './schema';

type Props = {
  id: string;
  resetId: () => void;
  closeRegisterTransaction: () => void;
  isBulkEdit?: boolean;
  selectedTransactionIds?: number[];
  /** Opens the advanced-selectors accordion expanded (subscription designation flows). */
  initiallyOpenAdvancedSelectors?: boolean;
  /** Opens another transaction in this editor (transfer counterpart link). */
  onOpenTransaction?: (id: string) => void;
};

enum CustomTab {
  Credit,
  Transfer,
  Debit,
}

type TransactionTypeButton = {
  title: string;
};

type TransactionTabType = 'CREDIT' | 'DEBIT' | 'TRANSFER' | '';

export function RegisterTransaction({
  id,
  resetId,
  closeRegisterTransaction,
  isBulkEdit = false,
  selectedTransactionIds = [],
  initiallyOpenAdvancedSelectors = false,
  onOpenTransaction = undefined,
}: Props) {
  useScreenTrace('register_transaction_screen');

  const theme = useTheme() as ThemeProps;
  const isDarkMode = useUserConfigs((state) => state.darkMode);
  const { id: userID } = useUser();
  const categoryBottomSheetRef = useRef<BottomSheetModal>(null);
  const currencyBottomSheetRef = useRef<BottomSheetModal>(null);
  const accountBottomSheetRef = useRef<BottomSheetModal>(null);
  const accountDestinationBottomSheetRef = useRef<BottomSheetModal>(null);
  const transactionBottomSheetRef = useRef<BottomSheetModal>(null);
  // TRC-14/TRC-15: an existing transaction picked as the counterpart for
  // an unlinked leg. Mutually exclusive with the account-destination pick:
  // picking one clears the other (the save arms read exactly one).
  const [linkedTransactionSelected,
    setLinkedTransactionSelected] = useState<TransactionProps | null>(null);
  const [categorySelected, setCategorySelected] = useState({
    id: '',
    name: 'Selecione a categoria',
    color: {
      color_code: theme.colors.primary,
    },
  } as CategoryProps);
  const headerTextColor =
    isDarkMode && categorySelected.id === ''
      ? theme.colors.textLight
      : theme.colors.text;
  const [currencySelected, setCurrencySelected] =
    useState<TransactionCurrencyProps>({
      id: 1,
      name: 'Real Brasileiro',
      code: 'BRL',
      symbol: 'R$',
    });
  const {
    accountId: accountID,
    accountName,
    accountCurrency,
    accountType,
    accountInitialAmount,
    accountBankingIntegration,
    setAccountBankingIntegration,
    setAccountId: setAccountID,
    setAccountName,
    setAccountCurrency,
    setAccountType,
    setAccountInitialAmount,
  } = useCurrentAccountSelected();
  const [accountDestinationSelected, setAccountDestinationSelected] =
    useState<AccountProps | null>(null);
  // TRC-01/TRC-02/TRC-03: conversion direction for unlinked plain →
  // transfer (source mode repairs an imported CREDIT as the credit side).
  // Linked-transfer edit never consults it (swap scope is conversion only).
  const {
    transferDirection,
    initConversionDirection,
    toggleTransferDirection,
  } = useTransferDirection();
  const accountDestinationBankName =
    accountDestinationSelected?.bankingIntegration?.bankName;
  const [date, setDate] = useState(new Date());

  const shortDatesMap: Record<string, string> = {
    isToday: 'Hoje',
    isYesterday: 'Ontem',
    isTomorrow: 'Amanhã',
  };

  function getDateLabelKey(): 'isToday' | 'isYesterday' | 'isTomorrow' | null {
    if (isToday(date)) {
      return 'isToday';
    }

    if (isYesterday(date)) {
      return 'isYesterday';
    }

    if (isTomorrow(date)) {
      return 'isTomorrow';
    }

    return null;
  }
  const dateLabelKey = getDateLabelKey();

  const formattedDate = dateLabelKey
    ? shortDatesMap[dateLabelKey]
    : format(date, "dd 'de' MMMM 'de' yyyy", { locale: ptBR });

  function getActivePill(): string | null {
    return dateLabelKey;
  }

  function handleQuickDateSelect(pill: string) {
    const today = new Date();
    switch (pill) {
      case 'isToday':
        setDate(today);
        break;
      case 'isYesterday':
        setDate(subDays(today, 1));
        break;
      case 'isTomorrow':
        setDate(addDays(today, 1));
        break;
      case 'other':
      default:
        setShowDatePicker(true);
        break;
    }
  }

  const [showDatePicker, setShowDatePicker] = useState(false);
  const onChangeDate = (_: any, selectedDate: any) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setDate(selectedDate);
    }
  };
  const [bankTransactionID, setBankTransactionID] = useState(null);
  const [transactionDate, setTransactionDate] = useState(null);
  const [relatedTransactionID, setRelatedTransactionID] = useState(null);
  const [transactionType, setTransactionType] =
    useState<TransactionTabType>('DEBIT');
  const [selectedTransactionTab, setSelectedTransactionTab] =
    useState<CustomTab>(CustomTab.Debit);
  const [tagsSelected, setTagsSelected] = useState<TagProps[]>([]);
  const [image, setImage] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [openImage, setOpenImage] = useState(false);

  // Recurrence state
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceInterval, setRecurrenceInterval] = useState(1);
  const [recurrencePeriod, setRecurrencePeriod] = useState<
    'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'
  >('DAILY');
  const recurrenceSelectBottomSheetRef = useRef<BottomSheetModal>(null);

  // Subscription designation state (advanced selectors, hidden behind the
  // accordion right below the recurrence toggle)
  const [isSubscription, setIsSubscription] = useState(false);
  const [advancedSelectorsExpanded, setAdvancedSelectorsExpanded] = useState(
    initiallyOpenAdvancedSelectors
  );

  // Keyboard-aware scroll: when the keyboard covers the description input,
  // shift the content up so it stays visible. The sheet itself holds its
  // size (keyboardBehavior extend), so only the scroll offset moves.
  const contentScrollRef = useRef<any>(null);
  const tour = useRegisterTransactionTour({
    userId: userID,
    isCreateMode: id === '' && !isBulkEdit,
  });
  const scrollOffsetY = useRef(0);
  const keyboardHeight = useRef(0);
  const descriptionFocused = useRef(false);
  const descriptionWrapperRef = useRef<View>(null);

  const scrollDescriptionIntoView = useCallback(() => {
    const wrapper = descriptionWrapperRef.current;
    const scrollable = contentScrollRef.current;
    if (!wrapper || !scrollable || keyboardHeight.current <= 0) {
      return;
    }

    wrapper.measureInWindow((x, y, width, height) => {
      const overlap = computeKeyboardOverlap({
        inputBottomY: y + height,
        windowHeight: Dimensions.get('window').height,
        keyboardHeight: keyboardHeight.current,
      });
      if (overlap > 0) {
        scrollable.scrollTo({
          y: scrollOffsetY.current + overlap,
          animated: true,
        });
      }
    });
  }, []);

  useEffect(() => {
    const showSubscription = Keyboard.addListener(
      'keyboardDidShow',
      (event) => {
        keyboardHeight.current = event.endCoordinates.height;
        if (descriptionFocused.current) {
          scrollDescriptionIntoView();
        }
      }
    );
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      keyboardHeight.current = 0;
    });
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [scrollDescriptionIntoView]);

  // Each selector mirrors its own flag so the toggles accurately represent
  // the transaction: a recurring non-subscription enables only Recorrente;
  // a subscription (which implies recurring) enables both. Generated
  // children inherit the series flags from the backend, so subsequent
  // occurrences hydrate the same as the original.

  function handleOpenRecurrenceModal() {
    recurrenceSelectBottomSheetRef.current?.present();
  }

  function handleCloseRecurrenceModal() {
    recurrenceSelectBottomSheetRef.current?.dismiss();
  }

  function handleRecurrenceSave(data: {
    interval: number;
    period: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
  }) {
    setRecurrenceInterval(data.interval);
    const next = resolveRecurrenceSaved(
      { isSubscription, isRecurring, recurrencePeriod },
      { period: data.period },
      Boolean(accountBankingIntegration)
    );
    setRecurrencePeriod(next.recurrencePeriod);
    setIsSubscription(next.isSubscription);
    handleCloseRecurrenceModal();
  }

  function handleSubscriptionToggle() {
    const next = resolveSubscriptionSwitch(
      { isSubscription, isRecurring, recurrencePeriod },
      !isSubscription,
      Boolean(accountBankingIntegration)
    );
    setIsSubscription(next.isSubscription);
    setIsRecurring(next.isRecurring);
    setRecurrencePeriod(next.recurrencePeriod);
    if (next.needsRecurrenceModal) {
      handleOpenRecurrenceModal();
    }
  }

  function getSubscriptionSubtitle(): string {
    return isSubscription ? 'Aparece em "Minhas assinaturas"' : '';
  }

  function getRecurrenceSubtitle(): string {
    if (!isRecurring) return '';
    const labels: Record<string, string> = {
      DAILY: 'dia',
      WEEKLY: 'semana',
      MONTHLY: 'mês',
      YEARLY: 'ano',
    };
    const unit = labels[recurrencePeriod] || recurrencePeriod.toLowerCase();
    const plural = recurrenceInterval > 1 ? 's' : '';
    return `A cada ${recurrenceInterval} ${unit}${plural}`;
  }

  const { mutate: createTransaction, isPending: isCreating } =
    useCreateTransactionMutation();
  const { mutate: updateTransaction, isPending: isUpdating } =
    useUpdateTransactionMutation();
  const { mutate: deleteTransaction, isPending: isDeleting } =
    useDeleteTransactionMutation();

  const { data: tagsData, isLoading: isLoadingTags } = useTagsQuery();
  const { data: accountsData } = useAccountsQuery();
  const { data: transactionData, isLoading: isLoadingDetails } =
    useTransactionDetailQuery(id);
  const { data: bulkTransactionsData, isLoading: isLoadingBulkTransactions } =
    useBulkTransactionsQuery(isBulkEdit ? selectedTransactionIds : []);
  const clearSelection = useClearSelection();

  const {
    control,
    setValue,
    getValues,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: yupResolver(schema),
    defaultValues: {
      description: '',
      amountInAccountCurrency: null,
      exchangeRate: null,
    },
  });
  const amountValue = getValues('amount');
  const hasAmount =
    amountValue !== undefined && amountValue !== null && amountValue !== 0;
  const defaultAmountValue =
    categorySelected.id !== '' && hasAmount ? String(amountValue) : undefined;

  // Currency Quotes
  const {
    brlQuoteBtc,
    brlQuoteEur,
    brlQuoteUsd,
    btcQuoteBrl,
    btcQuoteEur,
    btcQuoteUsd,
    eurQuoteBrl,
    eurQuoteBtc,
    eurQuoteUsd,
    usdQuoteBrl,
    usdQuoteEur,
    usdQuoteBtc,
  } = useQuotes();

  // Assembled once for the exchange-rate helpers (FX-08) — the handlers keep
  // their own inline literals.
  const quotes = {
    brlQuoteBtc,
    brlQuoteEur,
    brlQuoteUsd,
    btcQuoteBrl,
    btcQuoteEur,
    btcQuoteUsd,
    eurQuoteBrl,
    eurQuoteBtc,
    eurQuoteUsd,
    usdQuoteBrl,
    usdQuoteBtc,
    usdQuoteEur,
  };

  // ── Exchange-rate field wiring (FX-09/FX-10, feature transaction-exchange-rate) ──
  const isPlainTab = transactionType !== 'TRANSFER';
  // AC P2-1: the rate input shows whenever the plain-tab conversion applies
  const conversionApplies =
    isPlainTab &&
    !!accountCurrency &&
    currencySelected.code !== accountCurrency.code;
  // D-01/AC P2-6/P2-7: on the Transfer tab the rate input shows only when
  // exactly one leg converts — no single field is meaningful otherwise.
  const transferSingleConversion =
    transactionType === 'TRANSFER' &&
    accountDestinationSelected &&
    accountCurrency
      ? resolveSingleLegRate(
        currencySelected.code,
        accountCurrency.code,
        accountDestinationSelected.currency?.code ?? '',
        quotes
      )
      : null;
  const rateFieldVisible = !isBulkEdit
    ? isPlainTab
      ? conversionApplies
      : transferSingleConversion !== null
    : false;

  const watchedAmount = watch('amount');
  const watchedRate = watch('exchangeRate');

  // A-03: a pair change invalidates the current rate — refill with the live
  // quote for the new pair (null when no conversion applies).
  const defaultRateForPair = (
    selectedCode: string,
    originCode?: string,
    destinationCode?: string
  ) => {
    if (isBulkEdit) {
      return null;
    }
    if (transactionType === 'TRANSFER') {
      const destCode =
        destinationCode ?? accountDestinationSelected?.currency?.code;
      if (!originCode || !destCode) {
        return null;
      }
      const single = resolveSingleLegRate(
        selectedCode,
        originCode,
        destCode,
        quotes
      );
      return single ? single.quote : null;
    }
    if (!originCode) {
      return null;
    }
    return getExchangeRate(selectedCode, originCode, quotes);
  };

  // FX-11: the rate actually applied (parsed); null when empty/invalid — the
  // payload builders then fall back to the pair quote (D-01).
  const appliedExchangeRate = () => {
    const raw = getValues('exchangeRate');
    const rate = typeof raw === 'number' ? raw : Number(raw);
    return rate > 0 ? rate : null;
  };

  // D-02/AC P2-2: the rate drives the conversion — the account-currency
  // amount is derived (read-only display) whenever amount, rate or the pair
  // changes. Transfer legs convert inside the payload builders (D-01) and
  // bulk edit converts per transaction at submit (A-04).
  const rateInitRef = useRef<string | null>(null);
  useEffect(() => {
    if (isBulkEdit || transactionType === 'TRANSFER' || !accountCurrency) {
      return;
    }
    if (currencySelected.code === accountCurrency.code) {
      rateInitRef.current = null;
      setValue('amountInAccountCurrency', null);
      return;
    }
    const pairKey = `${currencySelected.code}→${accountCurrency.code}`;
    const rawRate = getValues('exchangeRate');
    const rate = typeof rawRate === 'number' ? rawRate : Number(rawRate);
    if (!rate || rate <= 0) {
      // AC P2-1: a fresh conversion pair shows the live quote pre-filled
      // (initial render with a hydrated account). Only once per pair — the
      // user can still clear it afterwards, and submit is then blocked
      // (AC P2-9).
      if (rateInitRef.current !== pairKey) {
        rateInitRef.current = pairKey;
        const quote = getExchangeRate(
          currencySelected.code,
          accountCurrency.code,
          quotes
        );
        if (quote != null && quote > 0) {
          setValue('exchangeRate', quote);
          return;
        }
      }
      setValue('amountInAccountCurrency', null);
      return;
    }
    rateInitRef.current = pairKey;
    const rawAmount = getValues('amount');
    const amount =
      typeof rawAmount === 'number' ? rawAmount : Number(rawAmount);
    const signedAmount =
      transactionType === 'DEBIT' ? -Math.abs(amount) : amount;
    setValue(
      'amountInAccountCurrency',
      convertWithRate(
        signedAmount,
        rate,
        currencySelected.code,
        accountCurrency.code
      )
    );
  }, [
    watchedAmount,
    watchedRate,
    currencySelected,
    accountCurrency,
    transactionType,
    isBulkEdit,
  ]);

  const categoriesSectionButtons: TransactionTypeButton[] = [
    {
      title: 'Crédito',
    },
    {
      title: 'Transf',
    },
    {
      title: 'Débito',
    },
  ];

  function handleTransactionsTypeSelect(tabIdx: number) {
    let transactionTypeAux: TransactionTabType;
    switch (tabIdx) {
      case 0:
        transactionTypeAux = 'CREDIT';
        break;
      case 1:
        transactionTypeAux = 'TRANSFER';
        break;
      case 2:
        transactionTypeAux = 'DEBIT';
        break;
      default:
        transactionTypeAux = 'CREDIT';
        break;
    }

    // Converting a plain leg into a transfer on edit is supported for
    // unlinked legs (the backend creates and links the counterpart — openi
    // T11). Linked-but-plain rows are inconsistent data and stay blocked.
    if (
      tabIdx === 1 &&
      !canSelectTransferTab({
        isEditing: id !== '',
        storedType: transactionData?.type,
        relatedTransactionId: relatedTransactionID,
      })
    ) {
      Alert.alert(
        'Edição de Transação',
        'Não é possível converter esta transação em uma transferência durante a edição.'
      );
      return;
    }

    setSelectedTransactionTab(tabIdx);
    setTransactionType(transactionTypeAux);
    // TRC-01/TRC-02: the conversion direction defaults from the stored
    // type every time the transfer tab is picked (create mode has no
    // stored type, so it keeps today's destination behavior).
    if (tabIdx === 1) {
      initConversionDirection(transactionData?.type);
    }
  }

  function handleOpenSelectCategoryModal() {
    categoryBottomSheetRef.current?.present();
  }

  function handleCloseSelectCategoryModal() {
    categoryBottomSheetRef.current?.dismiss();
  }

  function handleOpenSelectCurrencyModal() {
    currencyBottomSheetRef.current?.present();
  }

  function handleCloseSelectCurrencyModal() {
    currencyBottomSheetRef.current?.dismiss();
  }

  function handleOpenSelectAccountModal() {
    accountBottomSheetRef.current?.present();
  }

  function handleCloseSelectAccountModal() {
    accountBottomSheetRef.current?.dismiss();
  }

  function handleOpenSelectAccountDestinationModal() {
    accountDestinationBottomSheetRef.current?.present();
  }

  function handleCloseSelectAccountDestinationModal() {
    accountDestinationBottomSheetRef.current?.dismiss();
  }

  function handleOpenSelectLinkedTransactionModal() {
    transactionBottomSheetRef.current?.present();
  }

  function handleCloseSelectLinkedTransactionModal() {
    transactionBottomSheetRef.current?.dismiss();
  }

  // TRC-16: picking an account clears a previously picked transaction.
  function handleSelectCounterpartAccount(account: AccountProps) {
    setAccountDestinationSelected(account);
    setLinkedTransactionSelected(null);
  }

  // TRC-14/TRC-15: picking a transaction clears a previously picked account.
  function handleSelectLinkedTransaction(transaction: TransactionProps) {
    setLinkedTransactionSelected(transaction);
    setAccountDestinationSelected(null);
    handleCloseSelectLinkedTransactionModal();
  }

  // TRC-14/TRC-15/TRC-16 chooser: one tap target for both attach paths on
  // an unlinked leg (existing alert-options pattern). Linked legs and
  // create mode keep the direct account sheet.
  function handleOpenCounterpartChoice() {
    const buttons = [
      {
        text: 'Selecionar conta',
        onPress: () => handleOpenSelectAccountDestinationModal(),
      },
      {
        text: 'Vincular transação existente',
        onPress: () => handleOpenSelectLinkedTransactionModal(),
      },
    ];
    if (accountDestinationSelected || linkedTransactionSelected) {
      buttons.push({
        text: 'Remover seleção',
        onPress: () => {
          setAccountDestinationSelected(null);
          setLinkedTransactionSelected(null);
        },
      });
    }
    buttons.push({ text: 'Cancelar', onPress: () => undefined });
    Alert.alert(
      'Vincular contraparte',
      'Escolha a conta da contraparte ou vincule uma transação existente',
      buttons
    );
  }

  function handleSelectTag(tag: TagProps) {
    const tagAlreadySelected = tagsSelected.includes(tag);

    if (!tagAlreadySelected) {
      setTagsSelected((prevState) => [...prevState, tag]);
    } else {
      setTagsSelected((prevState) =>
        prevState.filter((item) => item.id !== tag.id)
      );
    }
  }

  async function handleSelectImage() {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (status !== 'granted') {
        Alert.alert(
          'Permissão necessária',
          'Para selecionar imagens, permita o acesso à biblioteca de fotos nas configurações do dispositivo.'
        );
        return;
      }

      const imageSelected = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 1,
        base64: true,
      });

      if (!imageSelected.canceled && imageSelected.assets[0].base64) {
        setImage(imageSelected.assets[0].base64);
        setImageUrl(imageSelected.assets[0].uri);
      }
    } catch (error) {
      //
    }
  }

  async function handleTakePhoto() {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();

      if (status !== 'granted') {
        Alert.alert(
          'Permissão necessária',
          'Para tirar fotos, permita o acesso à câmera nas configurações do dispositivo.'
        );
        return;
      }

      const photoTacked = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 1,
        base64: true,
      });

      if (!photoTacked.canceled && photoTacked.assets[0].base64) {
        setImage(photoTacked.assets[0].base64);
        setImageUrl(photoTacked.assets[0].uri);
      }
    } catch (error) {
      //
    }
  }

  function handleClickSelectImage() {
    Alert.alert('Selecionar imagem', 'Escolha uma opção', [
      { text: 'Tirar foto', onPress: handleTakePhoto },
      { text: 'Selecionar da biblioteca', onPress: handleSelectImage },
    ]);
  }

  function handleOpenImage() {
    setOpenImage(true);
  }

  function handleCloseImage() {
    setOpenImage(false);
  }

  function checkIfAllSame<T>(arr: T[]): boolean {
    if (arr.length === 0) return true;
    return arr.every((val) => JSON.stringify(val) === JSON.stringify(arr[0]));
  }

  function getCommonValue<T>(arr: T[]): T | null {
    return checkIfAllSame(arr) ? arr[0] : null;
  }

  async function handleBulkEditTransaction(form: FormData) {
    if (!bulkTransactionsData || bulkTransactionsData.length === 0) {
      Alert.alert('Erro', 'Nenhuma transação selecionada para editar.');
      return;
    }

    let tagsList: any = [];
    tagsSelected.forEach((tag) => {
      const tagId = tag.id;
      if (!Object.prototype.hasOwnProperty.call(tagsList, tagId)) {
        tagsList[tagId] = {
          tag_id: tag.id,
        };
      }
    });
    tagsList = Object.values(tagsList);

    const updatePromises = bulkTransactionsData.map(async (transaction) => {
      const transactionEditedPayload = buildBulkEditPayload({
        formDescription: form.description,
        formAmount: form.amount,
        transaction,
        transactionType,
        categorySelected,
        currencySelected,
        accountID,
        accountCurrency,
        date: date || new Date(transaction.created_at),
        tagsList,
        isRecurring,
        recurrenceInterval,
        recurrencePeriod,
        userID,
        quotes: {
          brlQuoteBtc,
          brlQuoteEur,
          brlQuoteUsd,
          btcQuoteBrl,
          btcQuoteEur,
          btcQuoteUsd,
          eurQuoteBrl,
          eurQuoteBtc,
          eurQuoteUsd,
          usdQuoteBrl,
          usdQuoteBtc,
          usdQuoteEur,
        },
      });

      return api.patch('transaction/edit', transactionEditedPayload);
    });

    try {
      await Promise.all(updatePromises);
      Alert.alert(
        'Edição em massa',
        `${bulkTransactionsData.length} transações editadas com sucesso!`,
        [
          {
            text: 'OK',
            onPress: () => {
              clearSelection();
              closeRegisterTransaction();
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível editar as transações.');
    }
  }

  async function handleEditTransaction(form: FormData) {
    if (accountID === null || !accountCurrency || !accountType) {
      Alert.alert('Edição de Transação', 'Selecione a conta da transação');
      return;
    }
    // DEBIT transactions must be saved as negative numbers so that
    // downstream calculations (cash flow, patrimonial evolution) can
    // distinguish expenses from revenues purely by sign.
    const amount =
      transactionType === 'DEBIT' ? -Math.abs(form.amount) : form.amount;

    let tagsList: any = [];
    tagsSelected.forEach((tag) => {
      const tagId = tag.id;
      if (!Object.prototype.hasOwnProperty.call(tagsList, tagId)) {
        tagsList[tagId] = {
          tag_id: tag.id,
        };
      }
    });
    tagsList = Object.values(tagsList);

    // Preserve existing image URL when no new image is selected.
    // If `image` (base64) is empty but `imageUrl` was pre-filled from
    // transaction data, we keep the current image.
    let transactionImageUrl: string | null = imageUrl || null;
    if (image) {
      const newImage = {
        file: `data:image/jpeg;base64,${image}`,
      };
      try {
        const uploadImage = await api.post('transaction/image', {
          file: newImage.file,
        });
        if (uploadImage.status === 200) {
          transactionImageUrl = uploadImage.data.url;
        }
      } catch (error) {
        // BEN-45: quota rejections show the usage/limit message and abort
        // the save (the chosen image cannot be stored).
        const quotaMessage = formatQuotaMessage(
          axios.isAxiosError(error) ? error.response?.data : null
        );
        if (quotaMessage) {
          Alert.alert('Armazenamento de imagens', quotaMessage);
          return;
        }
        throw error;
      }
    }

    // FX-11 / D-02: the rate drives the conversion — the account-currency
    // value is recomputed from the applied rate (same formula as the derived
    // display), not from live quotes.
    const appliedRate = appliedExchangeRate();
    const amountConverted =
      conversionApplies && appliedRate
        ? convertWithRate(
            amount,
            appliedRate,
            currencySelected.code,
            accountCurrency.code
          )
        : null;

    // --- Transfer Transaction ---
    if (transactionType === 'TRANSFER') {
      // TRC-14/TRC-15: link to a picked existing transaction. Only the
      // link flips (the pick becomes the opposite side and both ids
      // cross-link); the backend moves no balances for this arm.
      if (linkedTransactionSelected) {
        updateTransaction(
          {
            transaction_id: id,
            created_at: date,
            transaction_date: date,
            description: form.description,
            type: pendingTransferSide,
            account_id: accountID,
            category_id: categorySelected.id,
            updateRelated: true,
            counterpartTransactionId: linkedTransactionSelected.id,
          },
          {
            onSuccess: () => {
              Alert.alert('Edição de Transação', 'Transação editada com sucesso!', [
                {
                  text: 'Voltar para a tela anterior',
                  onPress: closeRegisterTransaction,
                },
              ]);
            },
          }
        );
        return;
      }

      // TRC-09/TRC-10: nothing picked on an unlinked base saves a
      // single-leg transfer (type flip only, net-zero primary balance).
      // A linked leg always carries its counterpart pick, so reaching
      // here linked means something is off — keep the original block.
      if (!accountDestinationSelected || accountDestinationSelected.id === 0) {
        if (relatedTransactionID === null) {
          const singleLegPayload = buildSingleLegTransferPayload({
            transactionId: id,
            description: form.description,
            amount: form.amount,
            selectedCurrency: currencySelected,
            account: { id: Number(accountID), currency: accountCurrency },
            categoryId: categorySelected.id,
            tags: tagsList,
            date,
            imageUrl: transactionImageUrl,
            isRecurring,
            recurrenceInterval,
            recurrencePeriod,
            quotes,
            exchangeRate: appliedRate,
            primaryType: pendingTransferSide,
          });

          updateTransaction(singleLegPayload, {
            onSuccess: () => {
              Alert.alert('Edição de Transação', 'Transação editada com sucesso!', [
                {
                  text: 'Voltar para a tela anterior',
                  onPress: closeRegisterTransaction,
                },
              ]);
            },
          });
          return;
        }
        Alert.alert(
          'Edição de Transação',
          transferDirection === 'source'
            ? 'Selecione a conta de origem para transferências'
            : 'Selecione a conta de destino para transferências'
        );
        return;
      }

      const transferEditedPayload = buildTransferEditPayload({
        transactionId: id,
        description: form.description,
        amount: form.amount,
        selectedCurrency: currencySelected,
        originAccount: { id: Number(accountID), currency: accountCurrency },
        destinationAccount: accountDestinationSelected,
        categoryId: categorySelected.id,
        tags: tagsList,
        date,
        imageUrl: transactionImageUrl,
        isRecurring,
        recurrenceInterval,
        recurrencePeriod,
        quotes,
        // FX-11 / D-01: the user-modified rate applies to the single
        // converting leg (null → each leg keeps its own quote)
        exchangeRate: appliedRate,
        // TRC-03/TRC-04: linked legs keep the stored side; conversions and
        // unlinked bases take the pending side (direction toggle or stored
        // single-leg side) — the counterpart becomes the opposite in the
        // picked account.
        primaryType: pendingTransferSide,
      });

      updateTransaction(transferEditedPayload, {
        onSuccess: () => {
          Alert.alert('Edição de Transação', 'Transação editada com sucesso!', [
            {
              text: 'Voltar para a tela anterior',
              onPress: closeRegisterTransaction,
            },
          ]);
        },
      });
      return;
    }

    // --- Plain Transaction, NO transfer ---
    const transactionEditedPayload = {
      transaction_id: id,
      created_at: date,
      transaction_date: date,
      bank_transaction_id: bankTransactionID,
      date: transactionDate,
      description: form.description,
      amount,
      amount_in_account_currency: amountConverted,
      // FX-11: the applied rate rides along whenever conversion applies
      exchange_rate: conversionApplies ? appliedRate : null,
      currency_id: currencySelected.id,
      currency_code: currencySelected.code,
      currency: currencySelected,
      type: transactionType,
      account_id: accountID,
      category_id: categorySelected.id,
      category: categorySelected,
      tags: normalizeTags(tagsList),
      image_url: transactionImageUrl,
      is_recurring: isRecurring,
      recurrence_interval: isRecurring ? recurrenceInterval : null,
      recurrence_period: isRecurring ? recurrencePeriod : null,
      // SD-24: the explicit toggle value - false un-designates an existing
      // subscription.
      ...buildSubscriptionDesignationPayload(isSubscription, 'edit'),
      // Editing a transaction that is (or was) a transfer with a plain type
      // un-transfers it: the backend severs the link and removes the
      // counterpart leg (TR-4.5).
      updateRelated: relatedTransactionID !== null,
      user_id: userID,
    };

    updateTransaction(transactionEditedPayload, {
      onSuccess: () => {
        Alert.alert('Edição de Transação', 'Transação editada com sucesso!', [
          {
            text: 'Voltar para a tela anterior',
            onPress: closeRegisterTransaction,
          },
        ]);
      },
    });
  }

  async function handleRegisterTransaction(form: FormData) {
    if (accountID === null || !accountCurrency || !accountType) {
      Alert.alert('Cadastro de Transação', 'Selecione a conta da transação');
      return;
    }
    // DEBIT transactions must be saved as negative numbers so that
    // downstream calculations (cash flow, patrimonial evolution) can
    // distinguish expenses from revenues purely by sign.
    const amount =
      transactionType === 'DEBIT' ? -Math.abs(form.amount) : form.amount;

    let tagsList: any = [];
    tagsSelected.forEach((tag) => {
      const tagId = tag.id;
      if (!Object.prototype.hasOwnProperty.call(tagsList, tagId)) {
        tagsList[tagId] = {
          tag_id: tag.id,
        };
      }
    });
    tagsList = Object.values(tagsList);

    let transactionImageUrl: string | null = imageUrl || null;
    if (image) {
      const newImage = {
        file: `data:image/jpeg;base64,${image}`,
      };
      try {
        const { data, status } = await api.post('transaction/image', {
          file: newImage.file,
        });
        if (status === 200) {
          transactionImageUrl = data.url;
        }
      } catch (error) {
        // BEN-45: quota rejections show the usage/limit message and abort
        // the save (the chosen image cannot be stored).
        const quotaMessage = formatQuotaMessage(
          axios.isAxiosError(error) ? error.response?.data : null
        );
        if (quotaMessage) {
          Alert.alert('Armazenamento de imagens', quotaMessage);
          return;
        }
        throw error;
      }
    }

    // FX-11: the applied rate (null → builders fall back to the pair quotes)
    const appliedRate = appliedExchangeRate();
    let amountConverted = null;

    // --- Transfer transaction ---
    if (transactionType === 'TRANSFER') {
      if (!accountDestinationSelected) {
        Alert.alert(
          'Cadastro de Transação',
          'Selecione a conta de destino para transferências'
        );
        return;
      }

      const transferPayload = buildTransferCreatePayload({
        description: form.description,
        amount: form.amount,
        selectedCurrency: currencySelected,
        originAccount: { id: Number(accountID), currency: accountCurrency },
        destinationAccount: accountDestinationSelected,
        categoryId: categorySelected.id,
        tags: tagsList,
        date,
        imageUrl: transactionImageUrl,
        isRecurring,
        recurrenceInterval,
        recurrencePeriod,
        quotes,
        // FX-11 / D-01: the user-modified rate applies to the single
        // converting leg (null → each leg keeps its own quote)
        exchangeRate: appliedRate,
      });

      createTransaction(transferPayload, {
        onSuccess: () => {
          Alert.alert(
            'Cadastro de Transação',
            'Transação cadastrada com sucesso!',
            [
              { text: 'Cadastrar nova transação' },
              {
                text: 'Voltar para a tela anterior',
                onPress: closeRegisterTransaction,
              },
            ]
          );
          reset();
        },
      });
      return;
    }

    // --- Plain Transaction, NO transfer ---
    // FX-11 / D-02: the rate drives the conversion — the account-currency
    // value is recomputed from the applied rate (same formula as the derived
    // display), not from live quotes.
    amountConverted =
      conversionApplies && appliedRate
        ? convertWithRate(
            amount,
            appliedRate,
            currencySelected.code,
            accountCurrency.code
          )
        : null;

    // --- Build full account object for optimistic cache update ---
    const accountForOptimistic = {
      id: Number(accountID) || 0,
      name: accountName || '',
      currency: accountCurrency,
      type: accountType,
      balance: 0,
      initialAmount: accountInitialAmount,
    };

    const transactionPayload = {
      transaction_date: date,
      created_at: date,
      description: form.description,
      amount,
      amount_in_account_currency: amountConverted,
      // FX-11: the applied rate rides along whenever conversion applies
      exchange_rate: conversionApplies ? appliedRate : null,
      currency_id: currencySelected.id,
      currency_code: currencySelected.code,
      currency: currencySelected,
      type: transactionType,
      account_id: accountID,
      account: accountForOptimistic,
      category_id: categorySelected.id,
      category: categorySelected,
      tags: normalizeTags(tagsList),
      image_url: transactionImageUrl,
      is_recurring: isRecurring,
      recurrence_interval: isRecurring ? recurrenceInterval : null,
      recurrence_period: isRecurring ? recurrencePeriod : null,
      // SD-22/SD-23: explicit designation when on; omitted when off so the
      // backend auto-classifies recurring monthly/yearly creates.
      ...buildSubscriptionDesignationPayload(isSubscription, 'create'),
      user_id: userID,
    };

    createTransaction(transactionPayload, {
      onSuccess: () => {
        Alert.alert(
          'Cadastro de Transação',
          'Transação cadastrada com sucesso!',
          [
            { text: 'Cadastrar nova transação' },
            {
              text: 'Voltar para a tela anterior',
              onPress: closeRegisterTransaction,
            },
          ]
        );
        reset();
      },
    });
  }

  async function onSubmit(form: FormData) {
    // --- Validation Form - Start ---
    if (!transactionType) {
      return Alert.alert(
        'Cadastro de Transação',
        'Selecione o tipo da transação',
        [
          {
            text: 'OK',
          },
        ]
      );
    }

    if (accountID === null) {
      return Alert.alert(
        'Cadastro de Transação',
        'Selecione a conta da transação',
        [
          {
            text: 'OK',
          },
        ]
      );
    }

    if (categorySelected.id === '') {
      return Alert.alert(
        'Cadastro de Transação',
        'Selecione a categoria da transação',
        [
          {
            text: 'OK',
          },
        ]
      );
    }

    // FX-09 / AC P2-9: a converting transaction requires a positive rate.
    const rate = getValues('exchangeRate');
    if (rateFieldVisible && (rate == null || rate <= 0)) {
      return Alert.alert(
        'Cadastro de Transação',
        'Digite a cotação da conversão',
        [
          {
            text: 'OK',
          },
        ]
      );
    }
    // --- Validation Form - End ---

    // --- Bulk Edit Transaction ---
    if (isBulkEdit) {
      handleBulkEditTransaction(form);
    }
    // --- Edit Transaction ---
    else if (id !== '') {
      handleEditTransaction(form);
    }
    // --- Register Transaction ---
    else {
      handleRegisterTransaction(form);
    }

    return undefined;
  }

  async function handleDeleteTransaction(transactionId: string) {
    try {
      deleteTransaction(transactionId, {
        onSuccess: () => {
          resetId();
          closeRegisterTransaction();
        },
      });
    } catch (error) {
      Alert.alert('Exclusão de transação', `${error}`);
    }
  }

  async function handleClickDeleteTransaction(transactionId: string) {
    Alert.alert(
      'Exclusão de transação',
      'Tem certeza que deseja excluir a transação?',
      [
        { text: 'Não, cancelar a exclusão' },
        {
          text: 'Sim, excluir a transação',
          style: 'destructive',
          onPress: () => handleDeleteTransaction(transactionId),
        },
      ]
    );
  }

  useEffect(() => {
    if (isBulkEdit && bulkTransactionsData && bulkTransactionsData.length > 0) {
      // Process bulk transactions to detect mixed or common values
      const descriptions = bulkTransactionsData.map((t) => t.description);
      const amounts = bulkTransactionsData.map((t) => t.amount);
      const categories = bulkTransactionsData.map((t) => t.category);
      const currencies = bulkTransactionsData.map((t) => t.currency);
      const accounts = bulkTransactionsData.map((t) => t.account);
      const dates = bulkTransactionsData.map((t) =>
        new Date(t.created_at).toDateString()
      );
      const types = bulkTransactionsData.map((t) => t.type);

      // Set common values or placeholders for mixed values
      const commonDescription = getCommonValue(descriptions);
      if (commonDescription) {
        setValue('description', commonDescription);
      } else {
        setValue('description', 'várias descrições*');
      }

      const commonAmount = getCommonValue(amounts);
      if (commonAmount) {
        setValue('amount', commonAmount);
      } else {
        setValue('amount', 0);
      }

      const commonCategory = getCommonValue(categories);
      if (commonCategory) {
        setCategorySelected(commonCategory);
      } else {
        setCategorySelected({
          id: '',
          name: 'várias categorias*',
          color: { color_code: theme.colors.primary },
        } as CategoryProps);
      }

      const commonCurrency = getCommonValue(currencies);
      if (commonCurrency) {
        setCurrencySelected(commonCurrency);
      } else {
        setCurrencySelected({
          id: 0,
          name: 'várias moedas*',
          code: 'BRL',
          symbol: '*',
        } as CurrencyProps);
      }

      const commonAccount = getCommonValue(accounts);
      if (commonAccount) {
        setAccountID(String(commonAccount.id));
        setAccountName(commonAccount.name);
        setAccountCurrency(commonAccount.currency);
        setAccountType(commonAccount.type);
      } else {
        setAccountID(null);
        setAccountName('várias contas*');
      }

      const commonDate = getCommonValue(dates);
      if (commonDate) {
        setDate(new Date(bulkTransactionsData[0].created_at));
      }
      // If dates are different, keep current date as default

      const commonType = getCommonValue(types);
      if (commonType) {
        const { type, tab } = resolveTransactionTab(commonType);
        setTransactionType(type);
        setSelectedTransactionTab(tab);
      }
    } else if (transactionData && id !== '' && !isBulkEdit) {
      setCategorySelected(transactionData?.category);
      setValue('amount', transactionData.amount);
      setValue(
        'amountInAccountCurrency',
        transactionData.amount_in_account_currency
      );
      // FX-09 / AC P2-3/P2-4: pre-fill the applied rate — the stored value, or
      // the implied |aic| / |amount| for legacy rows converted before this
      // field existed.
      setValue(
        'exchangeRate',
        transactionData.exchange_rate ??
          (transactionData.amount_in_account_currency && transactionData.amount
            ? Math.abs(transactionData.amount_in_account_currency) /
              Math.abs(transactionData.amount)
            : null)
      );
      setCurrencySelected(transactionData.currency);
      setAccountID(transactionData.account.id);
      setAccountName(transactionData.account.name);
      setAccountCurrency(transactionData.account.currency);
      setAccountType(transactionData.account.type);
      setAccountBankingIntegration(transactionData.account.bankingIntegration);
      const parsedDate = new Date(
        transactionData.transaction_date ?? transactionData.created_at
      );
      setDate(parsedDate);
      setValue('description', transactionData.description);
      setTagsSelected(transactionData.tags);
      setImageUrl(transactionData?.image_url);
      // Collapse stored transfer leg types into the 'TRANSFER' tab — keeping
      // the raw backend enum here made the edit fall into the plain branch
      // and the backend rejected it with 400 (TR-6).
      const { type, tab } = resolveTransactionTab(transactionData.type);
      setTransactionType(type);
      setSelectedTransactionTab(tab);
      setTransactionDate(transactionData.date);
      setBankTransactionID(transactionData.bank_transaction_id);
      setRelatedTransactionID(transactionData.related_transaction_id);

      // Pre-fill the destination selector when editing a transfer leg
      // (D-08): GET /transaction/:id now returns the related leg's account.
      setAccountDestinationSelected(
        resolveTransferDestinationAccount(
          transactionData.type,
          transactionData.related_transaction?.account ?? null
        )
      );

      // Manual designation retains legacy recurrence inference. Synced series
      // hydration trusts only the transaction's independent recurrence flag.
      const designated = Boolean(transactionData.is_subscription);
      const isSyncedTransaction = Boolean(
        transactionData.account.bankingIntegration
      );
      const recurring = resolveRecurrenceHydration(
        {
          isRecurring: Boolean(transactionData.is_recurring),
          isSubscription: designated,
        },
        isSyncedTransaction
      );
      if (recurring) {
        setIsRecurring(true);
        if (transactionData.recurrence_interval) {
          setRecurrenceInterval(transactionData.recurrence_interval);
        }
        if (
          transactionData.recurrence_period &&
          ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(
            transactionData.recurrence_period
          )
        ) {
          setRecurrencePeriod(
            transactionData.recurrence_period as
              | 'DAILY'
              | 'WEEKLY'
              | 'MONTHLY'
              | 'YEARLY'
          );
        } else if (designated && !isSyncedTransaction) {
          setRecurrencePeriod('MONTHLY');
        }
      } else {
        setIsRecurring(false);
      }

      // SD-20: hydrate the subscription designation from the stored flag
      setIsSubscription(designated);
    }
  }, [transactionData, bulkTransactionsData, isBulkEdit]);

  // default-account spec AC-5/AC-6: when creating a new transaction with no
  // account context selected, pre-select the user's default account.
  useEffect(() => {
    if (id !== '' || isBulkEdit) {
      return;
    }
    if (accountID) {
      return;
    }
    const defaultAccount = pickDefaultAccount(accountsData);
    if (!defaultAccount) {
      return;
    }
    setAccountID(String(defaultAccount.id));
    setAccountName(defaultAccount.name);
    setAccountCurrency(defaultAccount.currency);
    setAccountType(defaultAccount.type);
    setAccountInitialAmount(defaultAccount.initialAmount ?? 0);
    setAccountBankingIntegration(defaultAccount.bankingIntegration);
    setCurrencySelected(defaultAccount.currency);
  }, [id, isBulkEdit, accountID, accountsData]);

  useEffect(() => {
    if (
      !tour.visible ||
      isLoadingTags ||
      isLoadingDetails ||
      isLoadingBulkTransactions
    ) {
      return;
    }

    if (tour.stepIndex === 0) {
      contentScrollRef.current?.scrollToEnd({ animated: false });
      return;
    }

    contentScrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [
    isLoadingBulkTransactions,
    isLoadingDetails,
    isLoadingTags,
    tour.stepIndex,
    tour.visible,
  ]);

  if (isLoadingTags || isLoadingDetails || isLoadingBulkTransactions) {
    return false;
  }

  const bankName = accountBankingIntegration?.bankName;

  // TRC-03: editing an unlinked plain leg as a transfer is a conversion:
  // the only place the direction swap appears (linked legs keep the
  // plain counterpart selector, create mode keeps destination behavior).
  const isConversionToTransfer =
    id !== '' &&
    !isBulkEdit &&
    (transactionData?.type === 'CREDIT' ||
      transactionData?.type === 'DEBIT') &&
    relatedTransactionID === null;

  // TRC-14/TRC-15/TRC-16: the pending transfer side, shared by the save
  // arms and the link picker. Linked legs keep the stored side; anything
  // else takes the direction toggle (conversion) or the stored side of an
  // unlinked leg (single-leg edit).
  const storedTransferSide =
    transactionData?.type === 'TRANSFER_CREDIT' ||
    transactionData?.type === 'TRANSFER_DEBIT'
      ? transactionData.type
      : null;
  const pendingTransferSide =
    storedTransferSide ?? resolveConversionPrimaryType(transferDirection);

  // An unlinked transfer leg being edited can grow a counterpart later
  // (account pick creates it, transaction pick links it).
  const isUnlinkedTransferEdit =
    id !== '' &&
    !isBulkEdit &&
    storedTransferSide !== null &&
    relatedTransactionID === null;
  const showCounterpartChooser =
    isConversionToTransfer || isUnlinkedTransferEdit;

  function getAccountButtonText():string {
    if (bankName && accountName)  return `${bankName} • ${accountName}`;

    if (accountName) return accountName;

    return 'Selecione a conta';
  }

  function getSecondAccountButtonText(): string {
    const accountDestinationLabel = formatAccountLabel(
      accountDestinationSelected?.name,
      accountDestinationBankName
    );
    if (accountDestinationLabel) return accountDestinationLabel;

    // TRC-11: conversion shows the mode label; an unlinked transfer leg
    // shows the single-leg state. Linked legs always have a pick above.
    const storedType = transactionData?.type;
    const isUnlinkedTransfer =
      (storedType === 'TRANSFER_CREDIT' || storedType === 'TRANSFER_DEBIT') &&
      relatedTransactionID === null;
    return resolveCounterpartSlotTitle({
      mode: transferDirection,
      pickedName: null,
      isUnlinkedTransfer,
    });
  }

  function getCounterpartButtonTitle(): string {
    if (linkedTransactionSelected) {
      const linkedAccountLabel = formatAccountLabel(
        linkedTransactionSelected.account.name,
        linkedTransactionSelected.account.bankingIntegration?.bankName
      );

      return linkedAccountLabel
        ? `Vincular: ${linkedTransactionSelected.description} (${linkedAccountLabel})`
        : `Vincular: ${linkedTransactionSelected.description}`;
    }
    return getSecondAccountButtonText();
  }

  function getFormTitle() {
    if (isBulkEdit) {
      return `Editar ${selectedTransactionIds.length} Transações`;
    }

    if (id !== '') {
      return `Editar Transação \n ${getValues('description')}`;
    }

    return 'Adicionar Transação';
  }

  function getSubmitButtonText() {
    if (isBulkEdit) {
      return `Editar ${selectedTransactionIds.length} Transações`;
    }

    if (id !== '') {
      return 'Editar Transação';
    }

    return 'Adicionar Transação';
  }

  return (
    <Screen edges={Platform.OS === 'ios' ? ['left', 'right'] : undefined}>
      <Container>
        <Gradient roundCorners />

        <MainContent>
          <TouchableWithoutFeedback
            onPress={Keyboard.dismiss}
            accessible={false}
          >
            <Header color={categorySelected.color.color_code}>
              <TitleContainer style={{ paddingHorizontal: 32 }}>
                <BorderlessButton
                  onPress={closeRegisterTransaction}
                  style={{ position: 'absolute', top: 0, left: 0 }}
                >
                  <XIcon size={24} color={headerTextColor} weight='bold' />
                </BorderlessButton>
                <Title color={headerTextColor}>{getFormTitle()}</Title>

                {id === '' && (
                  <BorderlessButton
                    testID='register-transaction-tour-help'
                    accessibilityLabel='Abrir tutorial da transação'
                    onPress={tour.openManually}
                    style={{
                      position: 'absolute',
                      top: 0,
                      right: id !== '' && !isBulkEdit ? 32 : 0,
                    }}
                  >
                    <QuestionIcon
                      size={24}
                      color={headerTextColor}
                      weight='bold'
                    />
                  </BorderlessButton>
                )}

                {id !== '' && !isBulkEdit && (
                  <BorderlessButton
                    onPress={() => handleClickDeleteTransaction(id)}
                    style={{ position: 'absolute', top: 0, right: 0 }}
                  >
                    <TrashIcon
                      size={24}
                      color={headerTextColor}
                      weight='bold'
                    />
                  </BorderlessButton>
                )}
              </TitleContainer>

              <HeaderRow>
                <View
                  ref={tour.targets.category}
                  testID='register-tour-target-category'
                  collapsable={false}
                >
                  <CategorySelectButton
                    categorySelected={categorySelected}
                    icon={categorySelected.icon?.name}
                    color={categorySelected.color.color_code}
                    placeholderColor={headerTextColor}
                    onPress={() => handleOpenSelectCategoryModal()}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <InputTransactionValuesContainer>
                    <View
                      ref={tour.targets.amount}
                      testID='register-tour-target-amount'
                      collapsable={false}
                      pointerEvents='none'
                      style={{
                        position: 'absolute',
                        top: 0,
                        right: 0,
                        width: 180,
                        height: Platform.OS === 'ios' ? 40 : 48,
                      }}
                    />

                    <InputTransactionValueGroup>
                      <ControlledInputValue
                        placeholder='0,00'
                        keyboardType='decimal-pad'
                        textAlign='right'
                        defaultValue={defaultAmountValue}
                        name='amount'
                        control={control}
                        error={errors.amount}
                      />

                      <CurrencySelectButton
                        title={currencySelected.symbol}
                        color={headerTextColor}
                        onPress={() => handleOpenSelectCurrencyModal()}
                      />
                    </InputTransactionValueGroup>

                    {rateFieldVisible && (
                      <InputTransactionValueGroup>
                        <ControlledInputValue
                          placeholder='Cotação'
                          keyboardType='decimal-pad'
                          textAlign='right'
                          style={{ minHeight: 32, maxHeight: 32, fontSize: 14 }}
                          defaultValue={String(getValues('exchangeRate') ?? '')}
                          name='exchangeRate'
                          control={control}
                          error={errors.exchangeRate}
                        />

                        <CurrencySelectButton
                          title={`= 1 ${currencySelected.code}`}
                          color={headerTextColor}
                          hideArrow
                          style={{ minHeight: 20, maxHeight: 20 }}
                        />
                      </InputTransactionValueGroup>
                    )}

                    {/* FX-09 / AC P2-2: derived, read-only conversion result —
                        recomputed from amount × rate, shown in the account
                        currency (plain tab only: transfers convert per leg). */}
                    {!isBulkEdit && isPlainTab && conversionApplies && getValues('amountInAccountCurrency') && (
                      <InputTransactionValueGroup>
                        <ControlledInputValue
                          keyboardType='decimal-pad'
                          textAlign='right'
                          style={{ minHeight: 32, maxHeight: 32, fontSize: 14 }}
                          editable={false}
                          defaultValue={String(
                            getValues('amountInAccountCurrency')
                          )}
                          name='amountInAccountCurrency'
                          control={control}
                          error={errors.amountInAccountCurrency}
                        />

                        <CurrencySelectButton
                          title={accountCurrency?.symbol || ''}
                          iconSize={10}
                          color={headerTextColor}
                          hideArrow
                          style={{ width: 25, minHeight: 20, maxHeight: 20 }}
                        />
                      </InputTransactionValueGroup>
                    )}
                  </InputTransactionValuesContainer>
                </View>
              </HeaderRow>
            </Header>
          </TouchableWithoutFeedback>

          <ContentScroll
            ref={contentScrollRef}
            keyboardDismissMode='on-drag'
            onScroll={(event) => {
              scrollOffsetY.current = event.nativeEvent.contentOffset.y;
            }}
          >
            <View
              ref={tour.targets.account}
              testID='register-tour-target-account'
              collapsable={false}
            >
              <SelectButton
                title={getAccountButtonText()}
                icon={<WalletIcon color={categorySelected.color.color_code} />}
                onPress={() => handleOpenSelectAccountModal()}
              />
            </View>
            {/* TRC-03: conversion offers the direction swap; linked legs keep the plain counterpart selector */}
            {transactionType === 'TRANSFER' && isConversionToTransfer && (
              <SelectButton
                title={getCounterpartButtonTitle()}
                icon={<WalletIcon color={categorySelected.color.color_code} />}
                onPress={() => handleOpenCounterpartChoice()}
                altButton={{
                  onPress: toggleTransferDirection,
                  icon: (
                    <ArrowsLeftRightIcon
                      size={24}
                      color={categorySelected.color.color_code}
                    />
                  ),
                }}
                style={{ flex: 1 }}
              />
            )}
            {transactionType === 'TRANSFER' && !isConversionToTransfer && (
              <SelectButton
                title={getCounterpartButtonTitle()}
                icon={<WalletIcon color={categorySelected.color.color_code} />}
                onPress={() =>
                  showCounterpartChooser
                    ? handleOpenCounterpartChoice()
                    : handleOpenSelectAccountDestinationModal()
                }
              />
            )}

            <DateSelectorContainer>
              <CalendarIcon
                size={24}
                color={categorySelected.color.color_code}
              />

              {/* Quick-date mode: show pills */}
              {dateLabelKey !== null ? (
                <DatePillsLeft>
                  <DatePill
                    active={getActivePill() === 'isToday'}
                    accentColor={categorySelected.color.color_code}
                    onPress={() => handleQuickDateSelect('isToday')}
                  >
                    <DatePillText
                      active={getActivePill() === 'isToday'}
                      accentColor={categorySelected.color.color_code}
                    >
                      Hoje
                    </DatePillText>
                  </DatePill>

                  <DatePill
                    active={getActivePill() === 'isYesterday'}
                    accentColor={categorySelected.color.color_code}
                    onPress={() => handleQuickDateSelect('isYesterday')}
                  >
                    <DatePillText
                      active={getActivePill() === 'isYesterday'}
                      accentColor={categorySelected.color.color_code}
                    >
                      Ontem
                    </DatePillText>
                  </DatePill>

                  <DatePill
                    active={getActivePill() === 'isTomorrow'}
                    accentColor={categorySelected.color.color_code}
                    onPress={() => handleQuickDateSelect('isTomorrow')}
                  >
                    <DatePillText
                      active={getActivePill() === 'isTomorrow'}
                      accentColor={categorySelected.color.color_code}
                    >
                      Amanhã
                    </DatePillText>
                  </DatePill>

                  <DatePill
                    active={false}
                    accentColor={categorySelected.color.color_code}
                    onPress={() => handleQuickDateSelect('other')}
                  >
                    <DatePillText
                      active={false}
                      accentColor={categorySelected.color.color_code}
                    >
                      Outra
                    </DatePillText>
                  </DatePill>
                </DatePillsLeft>
              ) : (
                /* Custom-date mode: show formatted text */
                <DateSelectorLeft onPress={() => setShowDatePicker(true)}>
                  <DateSelectorLabel>{formattedDate}</DateSelectorLabel>
                </DateSelectorLeft>
              )}
            </DateSelectorContainer>

            {showDatePicker && (
              <DateTimePicker
                testID='dateTimePicker'
                value={date}
                mode='date'
                is24Hour
                onValueChange={onChangeDate}
                textColor={theme.colors.text}
              />
            )}

            <View ref={descriptionWrapperRef} collapsable={false}>
              <ControlledInputWithIcon
                icon={
                  <PencilSimpleIcon color={categorySelected.color.color_code} />
                }
                placeholder='Descrição'
                numberOfLines={2}
                autoCapitalize='sentences'
                autoCorrect={false}
                returnKeyType='go'
                defaultValue={String(getValues('description'))}
                name='description'
                control={control}
                error={errors.description}
                onSubmitEditing={handleSubmit(onSubmit)}
                onFocus={() => {
                  descriptionFocused.current = true;
                  if (keyboardHeight.current > 0) {
                    scrollDescriptionIntoView();
                  }
                }}
                onBlur={() => {
                  descriptionFocused.current = false;
                }}
              />
            </View>

            {/* ── Recurrence Toggle ─────────────────────────────── */}
            <ButtonToggle
              icon={<RepeatIcon color={categorySelected.color.color_code} />}
              title='Recorrente'
              subTitle={getRecurrenceSubtitle()}
              onValueChange={() => {
                const next = resolveRecurringSwitch(
                  { isSubscription, isRecurring, recurrencePeriod },
                  !isRecurring,
                  Boolean(accountBankingIntegration)
                );
                setIsRecurring(next.isRecurring);
                setIsSubscription(next.isSubscription);
                if (!isRecurring) {
                  handleOpenRecurrenceModal();
                }
              }}
              value={isRecurring}
              isEnabled={isRecurring}
            />

            <SelectButton
              title='Etiquetas'
              icon={<TagIcon color={categorySelected.color.color_code} />}
            />
            <FlatList
              data={tagsData}
              keyExtractor={(item) => item.id}
              renderItem={({ item }: any) => (
                <TagListItemRegisterTransaction
                  data={item}
                  isChecked={tagsSelected.includes(item)}
                  color={categorySelected.color.color_code}
                  onPress={() => handleSelectTag(item)}
                />
              )}
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0 }}
              contentContainerStyle={{
                paddingHorizontal: 12,
                paddingBottom: 12,
              }}
            />

            {/* ── Transfer counterpart link (TLINK-01..05) ──── */}
            {shouldShowTransferLink({
              transactionType,
              isBulkEdit,
              transactionId: id,
              relatedTransactionId: relatedTransactionID,
            }) && (
              <SelectButton
                title={resolveTransferLinkTitle(
                  transactionData?.related_transaction?.account?.name,
                  transactionData?.related_transaction?.account
                    ?.bankingIntegration?.bankName
                )}
                subTitle='Toque para ver a contraparte desta transferência'
                icon={
                  <ArrowsLeftRightIcon
                    color={categorySelected.color.color_code}
                  />
                }
                onPress={
                  onOpenTransaction
                    ? () => onOpenTransaction(String(relatedTransactionID))
                    : undefined
                }
              />
            )}

            {/* ── Advanced selectors (under accordion) ──── */}
            {!isBulkEdit && (
              <Accordion
                expanded={advancedSelectorsExpanded}
                onToggle={() =>
                  setAdvancedSelectorsExpanded((expanded) => !expanded)
                }
              >
                <ButtonToggle
                  icon={
                    <ReceiptIcon color={categorySelected.color.color_code} />
                  }
                  title='Assinatura'
                  subTitle={getSubscriptionSubtitle()}
                  onValueChange={() => handleSubscriptionToggle()}
                  value={isSubscription}
                  isEnabled={isSubscription}
                />

                <SelectButton
                  title={imageUrl ? 'Alterar imagem' : 'Selecionar imagem'}
                  icon={<ImageIcon color={categorySelected.color.color_code} />}
                  onPress={() => handleClickSelectImage()}
                />
                {imageUrl && (
                  <TransactionImageContainer onPress={() => handleOpenImage()}>
                    <TransactionImage source={{ uri: imageUrl }} />
                  </TransactionImageContainer>
                )}
              </Accordion>
            )}

            <View
              ref={tour.targets.type}
              testID='register-tour-target-type'
              collapsable={false}
            >
              <TransactionsTypes>
                <TransactionTypeButton
                  buttons={categoriesSectionButtons}
                  selectedTab={selectedTransactionTab}
                  setSelectedTab={(tabIdx: number) =>
                    handleTransactionsTypeSelect(tabIdx)
                  }
                />
              </TransactionsTypes>
            </View>

            <Footer>
              <Button.Root
                isLoading={isCreating || isUpdating || isDeleting}
                onPress={() => handleSubmit(onSubmit)()}
              >
                <Button.Text text={getSubmitButtonText()} />
              </Button.Root>
            </Footer>
          </ContentScroll>
        </MainContent>

        <ModalViewSelection
          $modal
          title='Selecione a categoria'
          bottomSheetRef={categoryBottomSheetRef}
          snapPoints={['75%']}
        >
          <CategorySelect
            categorySelected={categorySelected}
            setCategory={setCategorySelected}
            closeSelectCategory={() => handleCloseSelectCategoryModal()}
          />
        </ModalViewSelection>

        <ModalViewSelection
          $modal
          title='Selecione a moeda'
          bottomSheetRef={currencyBottomSheetRef}
          snapPoints={['50%']}
        >
          <CurrencySelect
            currency={currencySelected}
            setCurrency={(currency: CurrencyProps) => {
              setCurrencySelected(currency);
              // A-03: changing the pair resets the rate to the new pair's quote
              setValue(
                'exchangeRate',
                defaultRateForPair(currency.code, accountCurrency?.code)
              );
            }}
            closeSelectCurrency={() => handleCloseSelectCurrencyModal()}
          />
        </ModalViewSelection>

        <ModalViewSelection
          $modal
          title='Selecione a conta'
          bottomSheetRef={accountBottomSheetRef}
          snapPoints={['75%']}
        >
          <AccountSelect
            account={{
              id: accountID ? Number(accountID) : 0,
              name: accountName || 'Selecione a conta',
              currency: accountCurrency || {
                id: 4,
                name: 'Real Brasileiro',
                code: 'BRL',
                symbol: 'R$',
              },
              type: accountType || 'BANK',
              balance: 0,
              initialAmount: accountInitialAmount,
              bankingIntegration: accountBankingIntegration
            }}
            setAccount={(account: AccountProps) => {
              setAccountID(String(account.id));
              setAccountName(account.name);
              setAccountCurrency(account.currency);
              setAccountType(account.type);
              setCurrencySelected(account.currency);
              setAccountInitialAmount(account.initialAmount ?? 0);
              setAccountBankingIntegration(account.bankingIntegration);
              // A-03: the account selector also sets the selected currency to
              // the account's — the pair collapses to same-currency
              setValue(
                'exchangeRate',
                defaultRateForPair(account.currency.code, account.currency.code)
              );
            }}
            closeSelectAccount={() => handleCloseSelectAccountModal()}
          />
        </ModalViewSelection>

        <ModalViewSelection
          $modal
          title='Selecione a conta de destino'
          bottomSheetRef={accountDestinationBottomSheetRef}
          snapPoints={['75%']}
          onClose={() => handleCloseSelectAccountDestinationModal()}
        >
          <AccountSelect
            account={
              accountDestinationSelected || {
                id: 0,
                name: '',
                currency: {
                  id: 4,
                  name: 'Real Brasileiro',
                  code: 'BRL',
                  symbol: 'R$',
                },
                type: 'BANK',
                balance: 0,
                initialAmount: 0,
              }
            }
            setAccount={(account: AccountProps) => {
              handleSelectCounterpartAccount(account);
              // A-03: a new destination re-resolves the single converting leg
              setValue(
                'exchangeRate',
                defaultRateForPair(
                  currencySelected.code,
                  accountCurrency?.code,
                  account.currency?.code
                )
              );
            }}
            closeSelectAccount={() =>
              handleCloseSelectAccountDestinationModal()
            }
          />
        </ModalViewSelection>

        {/* ── Link existing counterpart (TRC-14/TRC-15/TRC-19) ──── */}
        <ModalViewSelection
          $modal
          title='Vincular transação existente'
          bottomSheetRef={transactionBottomSheetRef}
          snapPoints={['75%']}
          onClose={() => handleCloseSelectLinkedTransactionModal()}
        >
          <TransactionSelect
            setTransaction={(transaction: TransactionProps) =>
              handleSelectLinkedTransaction(transaction)
            }
            closeSelectTransaction={() =>
              handleCloseSelectLinkedTransactionModal()
            }
            candidatesFilter={(transactions) =>
              filterCounterpartTransactions({
                existingSide: pendingTransferSide,
                ownTransactionId: id,
                ownAccountId: accountID,
                transactions,
              })
            }
          />
        </ModalViewSelection>

        {/* ── Recurrence Select Modal ───────────────────────── */}
        <ModalViewSelection
          $modal
          title='Recorrência'
          bottomSheetRef={recurrenceSelectBottomSheetRef}
          snapPoints={['65%']}
          onClose={() => handleCloseRecurrenceModal()}
        >
          <RecurrenceSelect
            initialInterval={recurrenceInterval}
            initialPeriod={recurrencePeriod}
            onSave={(data: {
              interval: number;
              period: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
            }) => handleRecurrenceSave(data)}
          />
        </ModalViewSelection>

        <ImageView
          images={[{ uri: imageUrl ?? '' }]}
          imageIndex={0}
          visible={openImage}
          onRequestClose={() => handleCloseImage()}
          swipeToCloseEnabled={false}
        />

        <SpotlightWalkthrough
          visible={tour.visible}
          stepIndex={tour.stepIndex}
          targets={tour.targets}
          onNext={tour.next}
          onSkip={tour.skip}
          onFinish={tour.finish}
        />
      </Container>
    </Screen>
  );
}
