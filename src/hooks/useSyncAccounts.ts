import { Alert } from 'react-native';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import api from '@api/api';

function syncAndFetchAccounts() {
  return api.get('/banking-integration/sync/accounts');
}

export function useSyncAccounts() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: syncAndFetchAccounts,

    onSuccess: (response) => {
      if (response.data.status === 'UPDATING') {
        Alert.alert(
          'Atualização em andamento',
          'Suas contas e saldos estão sendo sincronizados em segundo plano.'
        );
      }
    },

    onError: () => {
      Alert.alert(
        'Sincronização Falhou',
        'Não foi possível atualizar suas contas. Por favor, tente novamente mais tarde.'
      );
    },

    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['accounts'] }),
        queryClient.invalidateQueries({ queryKey: ['transactions'] }),
      ]);
    },
  });
}
