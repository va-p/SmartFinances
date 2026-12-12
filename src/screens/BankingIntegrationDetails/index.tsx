import React, { useCallback, useRef, useState } from 'react';
import { Alert, FlatList, View } from 'react-native';
import {
  AccountName,
  Container,
  Footer,
  LastSyncDate,
  SectionTitle,
  AccountRow,
  AccountRowMain,
  AccountRowName,
  AccountRowMeta,
  AccountRowBalance,
  EmptyAccountsText,
} from './styles';

// Dependencies
import axios from 'axios';
import { BottomSheetModal } from '@gorhom/bottom-sheet';

// Hooks
import { useBankingIntegrationDetailQuery } from '@hooks/useBankingIntegrationDetailQuery';
import { useDeleteBankingIntegrationMutation } from '@hooks/useBankingIntegrationMutations';
import { openConnectSession } from '@hooks/useOpeniConnect';

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { formatLastSyncDate } from '@utils/formatLastSyncDate';
import formatCurrency from '@utils/formatCurrency';

import { Screen } from '@components/Screen';
import { Header } from '@components/Header';
import { Button } from '@components/Button';
import { Gradient } from '@components/Gradient';
import { ListEmptyComponent } from '@components/ListEmptyComponent';
import { ModalView } from '@components/Modals/ModalView';

import { SkeletonAccountsScreen } from '@components/SkeletonAccountsScreen';

import { RegisterAccount } from '@screens/RegisterAccount';

import { useCurrentAccountSelected } from '@stores/currentAccountSelectedStorage';

import api from '@api/api';
import { useBottomTabBarHeight } from '@hooks/useBottomTabBarHeight';

const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  BANK: 'Conta bancária',
  CREDIT: 'Cartão de crédito',
  INVESTMENTS: 'Investimento',
  OTHER: 'Outra conta',
};

const ACCOUNT_SUBTYPE_LABELS: Record<string, string> = {
  CHECKING_ACCOUNT: 'Conta corrente',
  SAVINGS_ACCOUNT: 'Poupança',
  CREDIT_CARD: 'Cartão de crédito',
};

function accountTypeLabel(type?: string | null, subtype?: string | null) {
  if (subtype && ACCOUNT_SUBTYPE_LABELS[subtype]) {
    return ACCOUNT_SUBTYPE_LABELS[subtype];
  }
  if (type && ACCOUNT_TYPE_LABELS[type]) return ACCOUNT_TYPE_LABELS[type];
  return type ?? 'Conta';
}

export function BankingIntegrationDetails() {
  const bottomTabBarHeight = useBottomTabBarHeight();
  const editAccountBottomSheetRef = useRef<BottomSheetModal>(null);
  const accountID = useCurrentAccountSelected((state) => state.accountId);
  const setAccountId = useCurrentAccountSelected((state) => state.setAccountId);
  const {
    bankingIntegrationID,
  }: {
    bankingIntegrationID: string;
  } = useLocalSearchParams();

  const router = useRouter();
  const {
    data: bankingIntegration,
    isLoading,
    error,
  } = useBankingIntegrationDetailQuery(bankingIntegrationID);

  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const queryClient = useQueryClient();
  const { mutate: deleteBankingIntegration } =
    useDeleteBankingIntegrationMutation();

  const formattedLastSyncDate = useCallback(
    () => formatLastSyncDate(bankingIntegration?.lastSyncDate),
    [bankingIntegration]
  );

  const refreshDetails = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: ['bankingIntegration', bankingIntegrationID],
    });
  }, [bankingIntegrationID, queryClient]);

  function handleOpenAccount(id: number) {
    setAccountId(String(id));
    editAccountBottomSheetRef.current?.present();
  }

  const handleCloseRegisterAccountModal = useCallback(() => {
    editAccountBottomSheetRef.current?.dismiss();
  }, []);

  const handleCloseEditAccount = useCallback(async () => {
    try {
      await refreshDetails();
    } finally {
      setAccountId('');
      editAccountBottomSheetRef.current?.dismiss();
    }
  }, [refreshDetails, setAccountId]);

  async function handleDeleteAccount(id: string | null) {
    try {
      const { status } = await api.delete('account/delete', {
        params: { account_id: id },
      });
      if (status === 200) {
        Alert.alert('Exclusão de Conta', 'Conta excluída com sucesso!');
        await handleCloseEditAccount();
      }
    } catch (deleteError) {
      if (axios.isAxiosError(deleteError)) {
        const responseData = deleteError.response?.data as
          | { message?: string }
          | undefined;
        Alert.alert('Exclusão de Conta', responseData?.message, [
          { text: 'Tentar novamente' },
          {
            text: 'Voltar para a tela anterior',
            onPress: handleCloseEditAccount,
          },
        ]);
      }
    }
  }

  function handleClickDeleteAccount() {
    Alert.alert(
      'Exclusão de conta',
      'ATENÇÃO! Todas as transações desta conta também serão excluídas. Tem certeza que deseja excluir a conta?',
      [
        { text: 'Não, cancelar a exclusão' },
        {
          text: 'Sim, excluir a conta',
          onPress: () => handleDeleteAccount(accountID),
        },
      ]
    );
  }

  /**
   * Re-authorizes this specific item at the provider without creating a
   * new integration. Opens the provider's own authorization page; the
   * background webhooks finish the sync afterwards.
   */
  async function handlePressUpdateAccount() {
    try {
      setUpdating(true);
      const { data } = await api.post(
        `/banking-integration/${bankingIntegrationID}/reconnect`
      );
      const url: string | undefined = data?.authUrl ?? data?.consentUrl;
      if (!url) {
        Alert.alert(
          'Atualização solicitada',
          'A instituição foi notificada. Os dados serão atualizados em instantes — puxe para atualizar.'
        );
        await refreshDetails();
        return;
      }
      const params = await openConnectSession(url);
      if (!params) {
        await refreshDetails();
        return; // user dismissed the session
      }
      await refreshDetails();
      Alert.alert(
        'Conexão atualizada',
        'Sua instituição foi reconectada. Os dados serão sincronizados em instantes.'
      );
    } catch {
      Alert.alert(
        'Erro',
        'Não foi possível atualizar a conexão. Por favor, tente novamente.'
      );
    } finally {
      setUpdating(false);
    }
  }

  function handleClickDeleteIntegration() {
    Alert.alert(
      'Exclusão de conexão',
      'ATENÇÃO! Todas as contas e transações desta conexão também serão excluídas. Tem certeza que deseja excluir a conexão?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sim, excluir',
          style: 'destructive',
          onPress: () => {
            setDeleting(true);
            deleteBankingIntegration(String(bankingIntegrationID), {
              onSuccess: () => {
                Alert.alert(
                  'Exclusão de integração bancária',
                  'Integração bancária excluída com sucesso!',
                  [{ text: 'OK', onPress: () => router.back() }]
                );
              },
              onSettled: () => {
                setDeleting(false);
              },
            });
          },
        },
      ]
    );
  }

  if (isLoading || deleting) {
    return <SkeletonAccountsScreen />;
  }

  if (error || !bankingIntegrationID) {
    return (
      <Screen>
        <Header.Root>
          <Header.BackButton />
          <Header.Title title='Erro' />
        </Header.Root>
        <ListEmptyComponent text='Não foi possível carregar os detalhes da conexão. Tente novamente.' />
      </Screen>
    );
  }

  const accounts = bankingIntegration?.accounts ?? [];

  return (
    <Screen>
      <Container>
        <Gradient />

        <Header.Root>
          <Header.BackButton />
          <Header.Title
            title={`Conexão bancária ${bankingIntegration?.bankName ?? ''}`}
          />
          <Header.DeleteButton
            handleClickDeleteButton={() => handleClickDeleteIntegration()}
          />
        </Header.Root>

        <AccountName isTitle={false}>
          Instituição Financeira:{' '}
          <AccountName isTitle>
            {bankingIntegration?.bankName ?? '—'}
          </AccountName>
        </AccountName>

        <AccountName isTitle={false}>
          Status da integração:{' '}
          <AccountName isTitle>{bankingIntegration?.status ?? '—'}</AccountName>
        </AccountName>

        <LastSyncDate isTitle={false}>
          Data da últ. sincronização bem sucedida:{' '}
          <LastSyncDate isTitle>{formattedLastSyncDate()}</LastSyncDate>
        </LastSyncDate>

        <SectionTitle>Contas conectadas ({accounts.length})</SectionTitle>

        {accounts.length === 0 ? (
          <EmptyAccountsText>
            Nenhuma conta importada ainda. Conclua a autorização ou aguarde a
            sincronização.
          </EmptyAccountsText>
        ) : (
          <View>
            <FlatList
              data={accounts}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }: any) => (
                <AccountRow
                  key={item.id}
                  testID={`connected-account-${item.id}`}
                  accessibilityRole='button'
                  onPress={() => handleOpenAccount(item.id)}
                >
                  <AccountRowMain>
                    <AccountRowName>{item.name}</AccountRowName>
                    <AccountRowMeta>
                      {accountTypeLabel(item.type, item.subtype)}
                    </AccountRowMeta>
                  </AccountRowMain>
                  <AccountRowBalance>
                    {formatCurrency(
                      item.currency?.code ?? 'BRL',
                      Number(item.balance ?? 0)
                    )}
                  </AccountRowBalance>
                </AccountRow>
              )}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{paddingBottom: bottomTabBarHeight + 16}}
            />
          </View>
        )}

        <Footer>
          <Button.Root
            onPress={() => handlePressUpdateAccount()}
            isLoading={updating}
          >
            <Button.Text text={updating ? 'Abrindo...' : 'Atualizar conexão'} />
          </Button.Root>
        </Footer>

        <ModalView
          type='secondary'
          title='Editar Conta'
          bottomSheetRef={editAccountBottomSheetRef}
          snapPoints={['50%', '75%']}
          closeModal={handleCloseRegisterAccountModal}
          deleteChildren={accountID ? handleClickDeleteAccount : undefined}
        >
          {accountID && (
            <RegisterAccount
              id={accountID}
              closeAccount={handleCloseEditAccount}
            />
          )}
        </ModalView>
      </Container>
    </Screen>
  );
}
