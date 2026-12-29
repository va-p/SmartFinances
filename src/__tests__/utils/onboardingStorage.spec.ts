import {
  getUnauthenticatedDestination,
  hasCompletedRegisterTransactionTour,
  markRegisterTransactionTourCompleted,
  markWelcomeScreenSeenLocally,
} from '@utils/onboardingStorage';

import { DATABASE_CONFIGS, storageConfig } from '@database/database';

jest.mock('@database/database', () => ({
  DATABASE_CONFIGS: 'config',
  storageConfig: {
    getBoolean: jest.fn(),
    set: jest.fn(),
  },
}));

const getBooleanMock = storageConfig.getBoolean as jest.Mock;
const setMock = storageConfig.set as jest.Mock;

describe('onboardingStorage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('ONB-06 stores the welcome skip as true under the existing config key on every explicit completion', () => {
    markWelcomeScreenSeenLocally();
    markWelcomeScreenSeenLocally();

    expect(setMock).toHaveBeenCalledTimes(2);
    expect(setMock).toHaveBeenNthCalledWith(
      1,
      `${DATABASE_CONFIGS}.skipWelcomeScreen`,
      true
    );
    expect(setMock).toHaveBeenNthCalledWith(
      2,
      `${DATABASE_CONFIGS}.skipWelcomeScreen`,
      true
    );
  });

  it('ONB-31 routes a returning user directly to sign in', () => {
    expect(getUnauthenticatedDestination(true)).toBe('/(auth)/signIn');
  });

  it('ONB-31 routes first-use and missing flags to the welcome flow', () => {
    expect(getUnauthenticatedDestination(false)).toBe('/(auth)');
    expect(getUnauthenticatedDestination(undefined)).toBe('/(auth)');
  });

  it('ONB-22 treats an absent per-user tour flag as not completed', () => {
    getBooleanMock.mockReturnValue(undefined);

    expect(hasCompletedRegisterTransactionTour('user-1')).toBe(false);
    expect(getBooleanMock).toHaveBeenCalledWith(
      `${DATABASE_CONFIGS}.registerTransactionTourCompleted.user-1`
    );
  });

  it('ONB-22 reads only the current user tour flag', () => {
    getBooleanMock.mockImplementation(
      (key: string) => key === 'config.registerTransactionTourCompleted.user-1'
    );

    expect(hasCompletedRegisterTransactionTour('user-1')).toBe(true);
    expect(hasCompletedRegisterTransactionTour('user-2')).toBe(false);
  });

  it('ONB-28 stores tour completion as true under the current user key', () => {
    markRegisterTransactionTourCompleted('user-42');

    expect(setMock).toHaveBeenCalledWith(
      `${DATABASE_CONFIGS}.registerTransactionTourCompleted.user-42`,
      true
    );
  });

  it('ONB-28 keeps completion writes isolated between two users', () => {
    markRegisterTransactionTourCompleted('user-1');
    markRegisterTransactionTourCompleted('user-2');

    expect(setMock).toHaveBeenNthCalledWith(
      1,
      'config.registerTransactionTourCompleted.user-1',
      true
    );
    expect(setMock).toHaveBeenNthCalledWith(
      2,
      'config.registerTransactionTourCompleted.user-2',
      true
    );
  });

  it('ONB-28 edge case never reads or writes a shared tour flag when the user ID is empty', () => {
    expect(hasCompletedRegisterTransactionTour('')).toBe(false);

    markRegisterTransactionTourCompleted('');

    expect(getBooleanMock).not.toHaveBeenCalled();
    expect(setMock).not.toHaveBeenCalled();
  });

  it('storage edge case treats an unavailable MMKV read as not completed without throwing', () => {
    getBooleanMock.mockImplementation(() => {
      throw new Error('MMKV unavailable');
    });

    expect(hasCompletedRegisterTransactionTour('user-1')).toBe(false);
  });

  it('storage edge case absorbs an unavailable MMKV write without a fallback key', () => {
    setMock.mockImplementation(() => {
      throw new Error('MMKV unavailable');
    });

    expect(() => markRegisterTransactionTourCompleted('user-1')).not.toThrow();
    expect(setMock).toHaveBeenCalledTimes(1);
    expect(setMock).toHaveBeenCalledWith(
      'config.registerTransactionTourCompleted.user-1',
      true
    );
  });
});
