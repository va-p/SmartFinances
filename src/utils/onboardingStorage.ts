import { DATABASE_CONFIGS, storageConfig } from '@database/database';

const WELCOME_SKIP_KEY = `${DATABASE_CONFIGS}.skipWelcomeScreen`;
const REGISTER_TRANSACTION_TOUR_KEY = `${DATABASE_CONFIGS}.registerTransactionTourCompleted`;

export function markWelcomeScreenSeenLocally(): void {
  storageConfig.set(WELCOME_SKIP_KEY, true);
}

export function getUnauthenticatedDestination(
  skipWelcomeScreen: boolean | undefined
): '/(auth)/signIn' | '/(auth)' {
  return skipWelcomeScreen ? '/(auth)/signIn' : '/(auth)';
}

function getRegisterTransactionTourKey(userId: string): string {
  return `${REGISTER_TRANSACTION_TOUR_KEY}.${userId}`;
}

export function hasCompletedRegisterTransactionTour(userId: string): boolean {
  if (!userId) return false;

  try {
    return (
      storageConfig.getBoolean(getRegisterTransactionTourKey(userId)) ?? false
    );
  } catch {
    return false;
  }
}

export function markRegisterTransactionTourCompleted(userId: string): void {
  if (!userId) return;

  try {
    storageConfig.set(getRegisterTransactionTourKey(userId), true);
  } catch {
    // Manual replay remains available when MMKV is unavailable.
  }
}
