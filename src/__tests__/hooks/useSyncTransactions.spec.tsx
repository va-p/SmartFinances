import React, { PropsWithChildren } from 'react';
import { Alert } from 'react-native';

import { act, renderHook } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import api from '@api/api';
import { useSyncTransactions } from '@hooks/useSyncTransactions';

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

function renderSyncTransactions() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { gcTime: 0 } },
  });
  return renderHook(() => useSyncTransactions(), {
    wrapper: createWrapper(queryClient),
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('useSyncTransactions', () => {
  it('alerts that the asynchronous update is in progress when sync returns UPDATING', async () => {
    getMock.mockResolvedValue({
      data: { success: true, status: 'UPDATING' },
    });
    const { result } = renderSyncTransactions();

    await act(async () => {
      await result.current.mutateAsync();
      await new Promise((resolve) => {
        setTimeout(resolve, 0);
      });
    });

    expect(Alert.alert).toHaveBeenCalledTimes(1);
    expect(Alert.alert).toHaveBeenCalledWith(
      'Atualização em andamento',
      'Suas contas estão sendo sincronizadas em segundo plano. Avisaremos quando novas transações estiverem disponíveis.'
    );
  });

  it('does not alert about an asynchronous update when sync returns the current transactions', async () => {
    getMock.mockResolvedValue({ data: [] });
    const { result } = renderSyncTransactions();

    await act(async () => {
      await result.current.mutateAsync();
      await new Promise((resolve) => {
        setTimeout(resolve, 0);
      });
    });

    expect(Alert.alert).not.toHaveBeenCalled();
  });
});
