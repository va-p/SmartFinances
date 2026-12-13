import api from '@api/api';

import { markWelcomeScreenSeenLocally } from '@utils/onboardingStorage';

type WelcomePreferenceUser = {
  id: string;
  skip_welcome_screen?: boolean;
};

export async function syncWelcomeScreenPreference(
  user: WelcomePreferenceUser
): Promise<void> {
  markWelcomeScreenSeenLocally();

  if (!user.id || user.skip_welcome_screen === true) return;

  try {
    await api.patch(`user/${user.id}/configs`, {
      skip_welcome_screen: true,
    });
  } catch {
    // The next authentication retries while the server still reports false.
  }
}
