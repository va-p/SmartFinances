import React, { useState } from 'react';
import { Alert, Button, Text } from 'react-native';

import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { AuthProvider, useAuth } from '@providers/AuthProvider';
import { DATABASE_CONFIGS, storageConfig } from '@database/database';
import api from '@api/api';

jest.mock('@clerk/clerk-expo', () => ({
  useUser: () => ({ user: null, isLoaded: true, isSignedIn: false }),
  getClerkInstance: () => ({ signOut: jest.fn() }),
}));

jest.mock('@providers/RevenueCatProvider', () => ({
  useRevenueCat: () => ({ user: { premium: false } }),
}));

jest.mock('expo-secure-store', () => ({
  setItemAsync: jest.fn().mockResolvedValue(undefined),
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

jest.mock('@database/database', () => ({
  DATABASE_CONFIGS: 'config',
  DATABASE_USERS: 'user',
  DATABASE_TOKENS: 'token',
  storageConfig: { set: jest.fn(), getBoolean: jest.fn() },
  storageUser: { set: jest.fn() },
  storageToken: { set: jest.fn() },
}));

jest.mock('@api/api', () => ({
  __esModule: true,
  default: {
    post: jest.fn(),
    get: jest.fn(),
    patch: jest.fn(),
  },
}));

const userData = {
  id: 'user-1',
  name: 'Ada',
  last_name: 'Lovelace',
  email: 'ada@example.com',
  phone: null,
  role: 'USER',
  image: null,
  profile_image: null,
  use_local_authentication: false,
  hide_amount: false,
  insights: true,
  notifications_enabled: true,
  skip_welcome_screen: false,
};

function SignInHarness() {
  const { signInWithEmail, isSignedIn } = useAuth();
  const [resultEmail, setResultEmail] = useState('');

  return (
    <>
      <Text>{isSignedIn ? 'signed-in' : 'anonymous'}</Text>
      <Text>{resultEmail}</Text>
      <Button
        title='Entrar'
        onPress={async () => {
          const result = await signInWithEmail({
            email: 'ada@example.com',
            password: 'secret',
          });
          setResultEmail(result?.email ?? 'no-user');
        }}
      />
    </>
  );
}

function renderProvider() {
  return render(
    <AuthProvider>
      <SignInHarness />
    </AuthProvider>
  );
}

describe('AuthProvider welcome preference hydration', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    (api.post as jest.Mock).mockResolvedValue({
      status: 200,
      data: { authToken: 'jwt', refreshToken: 'refresh' },
    });
    (api.get as jest.Mock).mockImplementation((path: string) => {
      if (path === 'auth/me') {
        return Promise.resolve({ data: userData });
      }
      return Promise.reject(new Error('benefits unavailable'));
    });
    (api.patch as jest.Mock).mockResolvedValue({ status: 200 });
  });

  it('ONB-32/33 signs in, stores local true and synchronizes the remote false flag', async () => {
    const screen = renderProvider();

    fireEvent.press(screen.getByText('Entrar'));

    expect(await screen.findByText('ada@example.com')).toBeTruthy();
    expect(screen.getByText('signed-in')).toBeTruthy();
    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('user/user-1/configs', {
        skip_welcome_screen: true,
      });
    });
    expect(storageConfig.set).toHaveBeenCalledWith(
      `${DATABASE_CONFIGS}.skipWelcomeScreen`,
      true
    );
  });

  it('ONB-34 completes sign-in without an alert when the remote preference write fails', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    (api.patch as jest.Mock).mockRejectedValue(new Error('offline'));

    const screen = renderProvider();
    fireEvent.press(screen.getByText('Entrar'));

    expect(await screen.findByText('ada@example.com')).toBeTruthy();
    expect(screen.getByText('signed-in')).toBeTruthy();
    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('user/user-1/configs', {
        skip_welcome_screen: true,
      });
    });
    expect(storageConfig.set).toHaveBeenCalledWith(
      `${DATABASE_CONFIGS}.skipWelcomeScreen`,
      true
    );
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it('ONB-34 retries the remote preference on the next authentication with a false DTO', async () => {
    (api.patch as jest.Mock)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ status: 200 });
    const screen = renderProvider();

    fireEvent.press(screen.getByText('Entrar'));
    expect(await screen.findByText('ada@example.com')).toBeTruthy();
    await waitFor(() => expect(api.patch).toHaveBeenCalledTimes(1));

    fireEvent.press(screen.getByText('Entrar'));
    await waitFor(() => expect(api.patch).toHaveBeenCalledTimes(2));
    expect(api.patch).toHaveBeenNthCalledWith(
      2,
      'user/user-1/configs',
      { skip_welcome_screen: true }
    );
    expect(screen.getByText('signed-in')).toBeTruthy();
  });
});
