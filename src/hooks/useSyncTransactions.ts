import { Alert } from 'react-native';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import api from '@api/api';

function syncAndFetchTransactions() {
  return api.get('/banking-integration/sync');
}

export function useSyncTransactions() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: syncAndFetchTransactions,

    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });

      if (response.data.status === 'UPDATING') {
        Alert.alert(
          'Atualização em andamento',
          'Suas contas estão sendo sincronizadas em segundo plano. Avisaremos quando novas transações estiverem disponíveis.'
        );
      }
    },

    onError: () => {
      Alert.alert(
        'Sincronização Falhou',
        'Não foi possível atualizar suas contas. Por favor, tente novamente mais tarde.'
      );
    },
  });
}
