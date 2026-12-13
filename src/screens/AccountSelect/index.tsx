import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Alert, RefreshControl } from 'react-native';
import { Container, ExpandedAccountsContainer, Footer } from './styles';

// Hooks
import { useAccountsQuery } from '@hooks/useAccountsQuery';

// Utils
import {
  InvestmentAccount,
  InvestmentGroup,
  groupInvestments,
} from '@utils/groupInvestments';
import formatCurrency from '@utils/formatCurrency';
import { convertCurrency } from '@utils/convertCurrency';

// Dependencies
import { useTheme } from 'styled-components';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { FlatList } from 'react-native-gesture-handler';

// Icons
import { BankIcon } from 'phosphor-react-native/src/icons/Bank';
import { WalletIcon } from 'phosphor-react-native/src/icons/Wallet';
import { CreditCardIcon } from 'phosphor-react-native/src/icons/CreditCard';
import { CurrencyBtcIcon } from 'phosphor-react-native/src/icons/CurrencyBtc';

// Components
import { Button } from '@components/Button';
import { ModalView } from '@components/Modals/ModalView';
import { Load } from '@components/Button/components/Load';
import { AccountListItem } from '@components/AccountListItem';
import { ListEmptyComponent } from '@components/ListEmptyComponent';
import { InvestmentGroupListItem } from '@components/InvestmentGroupListItem';

// Screens
import { RegisterAccount } from '@screens/RegisterAccount';

// Storages
import { useQuotes } from '@stores/quotesStorage';
import { useUserConfigs } from '@stores/userConfigsStorage';

// Interfaces
import { ThemeProps } from '@interfaces/theme';
import { AccountProps, AccountTypes } from '@interfaces/accounts';

type Props = {
  account?: AccountProps;
  selectedAccountIds?: number[];
  setAccount: (account: AccountProps) => void;
  closeSelectAccount?: () => void;
  closeOnSelect?: boolean;
  emptyMessage?: string;
};

type SelectionItem =
  | { kind: 'account'; account: InvestmentAccount }
  | { kind: 'group'; key: string; group: InvestmentGroup };

type MemberGroup = Extract<SelectionItem, { kind: 'group' }>;

const DEFAULT_EMPTY_MESSAGE =
  'Nenhuma conta criada ainda. Crie suas contas antes de adicionar as transações.';

/**
 * InstitutionDetails is institution-scoped. Apply the same grouping key
 * inside each institution while preserving the original account order.
 */
function buildSelectionItems(
  accounts: InvestmentAccount[],
  toBase: (account: InvestmentAccount) => number
): SelectionItem[] {
  const investmentsByInstitution = new Map<string, InvestmentAccount[]>();
  accounts.forEach((account) => {
    if (account.type !== 'INVESTMENTS') {
      return;
    }
    const institutionId = account.institution?.id ?? 'without-institution';
    const members = investmentsByInstitution.get(institutionId) ?? [];
    members.push(account);
    investmentsByInstitution.set(institutionId, members);
  });

  const groupByMemberId = new Map<number, MemberGroup>();
  investmentsByInstitution.forEach((members, institutionId) => {
    groupInvestments(members, toBase).forEach((group) => {
      if (group.count <= 1) {
        return;
      }
      const selectionGroup = {
        kind: 'group' as const,
        key: `${institutionId}:${group.key}`,
        group,
      };
      group.members.forEach((member) => {
        groupByMemberId.set(member.id, selectionGroup);
      });
    });
  });

  const renderedGroups = new Set<string>();
  return accounts.flatMap<SelectionItem>((account) => {
    const selectionGroup = groupByMemberId.get(account.id);
    if (!selectionGroup) {
      return [{ kind: 'account', account }];
    }
    if (renderedGroups.has(selectionGroup.key)) {
      return [];
    }
    renderedGroups.add(selectionGroup.key);
    return [selectionGroup];
  });
}

export function AccountSelect({
  account = undefined,
  selectedAccountIds = undefined,
  setAccount,
  closeSelectAccount = undefined,
  closeOnSelect = true,
  emptyMessage = DEFAULT_EMPTY_MESSAGE,
}: Props) {
  const theme = useTheme() as ThemeProps;
  const quotes = useQuotes();
  const { hideAmount, baseCurrency } = useUserConfigs();
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const registerAccountBottomSheetRef = useRef<BottomSheetModal>(null);
  const {
    data: accounts,
    isLoading: isLoadingAccounts,
    refetch: refetchAccounts,
    isRefetching: isRefetchingAccounts,
    isError,
  } = useAccountsQuery();

  const selectableAccounts = useMemo(
    () =>
      (accounts ?? []).filter(
        (item) => !item.isVirtual && !item.hide
      ) as InvestmentAccount[],
    [accounts]
  );

  const toBase = useCallback(
    (item: InvestmentAccount) =>
      convertCurrency({
        amount: Number(item.balance),
        fromCurrency: item.currency.code,
        toCurrency: baseCurrency.code,
        accountCurrency: item.currency.code,
        quotes,
      }),
    [baseCurrency.code, quotes]
  );

  const selectionItems = useMemo(
    () => buildSelectionItems(selectableAccounts, toBase),
    [selectableAccounts, toBase]
  );

  function getAccountIcon(type: AccountTypes) {
    switch (type) {
      case 'OTHER':
      case 'WALLET':
        return <WalletIcon color={theme.colors.primary} />;
      case 'CRYPTOCURRENCY_WALLET':
        return <CurrencyBtcIcon color={theme.colors.primary} />;
      case 'INVESTMENTS':
      case 'BANK':
        return <BankIcon color={theme.colors.primary} />;
      case 'CREDIT':
        return <CreditCardIcon color={theme.colors.primary} />;
      default:
        return <WalletIcon color={theme.colors.primary} />;
    }
  }

  function isAccountSelected(item: AccountProps) {
    if (selectedAccountIds) {
      return selectedAccountIds.includes(item.id);
    }
    return account?.id === item.id;
  }

  function handleAccountSelect(selectedAccount: AccountProps) {
    setAccount(selectedAccount);
    if (closeOnSelect) {
      closeSelectAccount?.();
    }
  }

  function handleOpenRegisterAccountModal() {
    registerAccountBottomSheetRef.current?.present();
  }

  function handleCloseRegisterAccountModal() {
    registerAccountBottomSheetRef.current?.dismiss();
    refetchAccounts();
  }

  function toggleGroup(key: string) {
    setExpandedGroups((previous) => {
      const next = new Set(previous);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  function displayAccount(item: InvestmentAccount): InvestmentAccount {
    const convertedBalance = toBase(item);
    return {
      ...item,
      balance: formatCurrency(item.currency.code, Number(item.balance), false),
      totalAccountAmountConverted:
        item.currency.code !== baseCurrency.code
          ? formatCurrency(baseCurrency.code, convertedBalance, false)
          : undefined,
    };
  }

  function renderAccount(item: InvestmentAccount, index: number) {
    return (
      <AccountListItem
        data={displayAccount(item)}
        index={index}
        icon={getAccountIcon(item.type)}
        hideAmount={hideAmount}
        isActive={isAccountSelected(item)}
        testID={`account-select-account-${item.id}`}
        onPress={() => handleAccountSelect(item)}
      />
    );
  }

  if (isLoadingAccounts) {
    return <Load />;
  }

  if (isError) {
    Alert.alert(
      'Contas',
      'Não foi possível buscar as suas contas. Verifique sua conexão com a internet e tente novamente.'
    );
  }

  return (
    <Container>
      <FlatList<SelectionItem>
        data={selectionItems}
        keyExtractor={(item) =>
          item.kind === 'group' ? item.key : String(item.account.id)
        }
        renderItem={({ item, index }) => {
          if (item.kind === 'account') {
            return renderAccount(item.account, index);
          }
          const expanded = expandedGroups.has(item.key);
          return (
            <>
              <InvestmentGroupListItem
                data={item.group}
                index={index}
                currencyCode={baseCurrency.code}
                hideAmount={hideAmount}
                expanded={expanded}
                testID={`account-select-group-${item.key}`}
                onPress={() => toggleGroup(item.key)}
              />
              {expanded &&
                item.group.members.map((member, memberIndex) => (
                  <ExpandedAccountsContainer key={String(member.id)}>
                    {renderAccount(member, memberIndex)}
                  </ExpandedAccountsContainer>
                ))}
            </>
          );
        }}
        ListEmptyComponent={<ListEmptyComponent text={emptyMessage} />}
        refreshControl={
          <RefreshControl
            refreshing={isRefetchingAccounts}
            onRefresh={refetchAccounts}
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        style={{ flex: 1, width: '100%' }}
      />

      <Footer testID='account-select-create-footer'>
        <Button.Root onPress={() => handleOpenRegisterAccountModal()}>
          <Button.Text text='Criar Conta Manual' />
        </Button.Root>
      </Footer>

      <ModalView
        title='Criar Conta Manual'
        bottomSheetRef={registerAccountBottomSheetRef}
        snapPoints={['75%']}
        closeModal={() => handleCloseRegisterAccountModal()}
      >
        <RegisterAccount
          id=''
          closeAccount={() => handleCloseRegisterAccountModal()}
        />
      </ModalView>
    </Container>
  );
}
