import React, { PropsWithChildren } from 'react';
import { Alert } from 'react-native';

import { act, renderHook } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import api from '@api/api';
import { useSyncAccounts } from '@hooks/useSyncAccounts';

jest.mock('@api/api', () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));

const getMock = api.get as jest.Mock;

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    );
  };
}

function renderSyncAccounts() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { gcTime: 0 } },
  });
  const rendered = renderHook(() => useSyncAccounts(), {
    wrapper: createWrapper(queryClient),
  });
  return { ...rendered, queryClient };
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('useSyncAccounts', () => {
  it('CAB-07: requests hybrid sync, alerts once for UPDATING, and invalidates accounts and transactions', async () => {
    getMock.mockResolvedValue({
      data: { success: true, status: 'UPDATING' },
    });
    const { result, queryClient } = renderSyncAccounts();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');

    await act(async () => {
      await result.current.mutateAsync();
      await new Promise((resolve) => {
        setTimeout(resolve, 0);
      });
    });

    expect(getMock).toHaveBeenCalledWith('/banking-integration/sync/accounts');
    expect(Alert.alert).toHaveBeenCalledTimes(1);
    expect(Alert.alert).toHaveBeenCalledWith(
      'Atualização em andamento',
      'Suas contas e saldos estão sendo sincronizados em segundo plano.'
    );
    expect(invalidate).toHaveBeenCalledTimes(2);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['accounts'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['transactions'] });
  });

  it('CAB-08: refetches without a background alert when no background update is returned', async () => {
    getMock.mockResolvedValue({ data: { success: true, status: 'SYNCED' } });
    const { result, queryClient } = renderSyncAccounts();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');

    await act(async () => {
      await result.current.mutateAsync();
      await new Promise((resolve) => {
        setTimeout(resolve, 0);
      });
    });

    expect(Alert.alert).not.toHaveBeenCalled();
    expect(invalidate).toHaveBeenCalledTimes(2);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['accounts'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['transactions'] });
  });

  it('CAB-08: shows the failure alert and still invalidates accounts and transactions', async () => {
    getMock.mockRejectedValue(new Error('offline'));
    const { result, queryClient } = renderSyncAccounts();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');

    await act(async () => {
      await expect(result.current.mutateAsync()).rejects.toThrow('offline');
      await new Promise((resolve) => {
        setTimeout(resolve, 0);
      });
    });

    expect(Alert.alert).toHaveBeenCalledTimes(1);
    expect(Alert.alert).toHaveBeenCalledWith(
      'Sincronização Falhou',
      'Não foi possível atualizar suas contas. Por favor, tente novamente mais tarde.'
    );
    expect(invalidate).toHaveBeenCalledTimes(2);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['accounts'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['transactions'] });
  });
});
