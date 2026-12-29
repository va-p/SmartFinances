import api from '@api/api';

import { syncWelcomeScreenPreference } from '@utils/onboardingSync';
import { markWelcomeScreenSeenLocally } from '@utils/onboardingStorage';

jest.mock('@api/api', () => ({
  __esModule: true,
  default: { patch: jest.fn() },
}));

jest.mock('@utils/onboardingStorage', () => ({
  markWelcomeScreenSeenLocally: jest.fn(),
}));

const patchMock = api.patch as jest.Mock;
const localWriteMock = markWelcomeScreenSeenLocally as jest.Mock;

describe('syncWelcomeScreenPreference', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    patchMock.mockResolvedValue({ status: 200 });
  });

  it('ONB-32/33 writes local true before patching a false remote flag with the exact payload', async () => {
    await syncWelcomeScreenPreference({
      id: 'user-1',
      skip_welcome_screen: false,
    });

    expect(localWriteMock).toHaveBeenCalledTimes(1);
    expect(patchMock).toHaveBeenCalledWith('user/user-1/configs', {
      skip_welcome_screen: true,
    });
    expect(localWriteMock.mock.invocationCallOrder[0]).toBeLessThan(
      patchMock.mock.invocationCallOrder[0]
    );
  });

  it('ONB-32/33 writes local true without patching a remote flag already true', async () => {
    await syncWelcomeScreenPreference({
      id: 'user-1',
      skip_welcome_screen: true,
    });

    expect(localWriteMock).toHaveBeenCalledTimes(1);
    expect(patchMock).not.toHaveBeenCalled();
  });

  it('ONB-32 synchronizes a legacy DTO where the remote flag is missing', async () => {
    await syncWelcomeScreenPreference({ id: 'legacy-user' });

    expect(localWriteMock).toHaveBeenCalledTimes(1);
    expect(patchMock).toHaveBeenCalledWith('user/legacy-user/configs', {
      skip_welcome_screen: true,
    });
  });

  it('ONB-34 resolves after a remote failure and keeps the local completion write', async () => {
    patchMock.mockRejectedValue(new Error('offline'));

    await expect(
      syncWelcomeScreenPreference({
        id: 'user-offline',
        skip_welcome_screen: false,
      })
    ).resolves.toBeUndefined();

    expect(localWriteMock).toHaveBeenCalledTimes(1);
    expect(patchMock).toHaveBeenCalledWith('user/user-offline/configs', {
      skip_welcome_screen: true,
    });
  });

  it('ONB-33 still writes local true but cannot patch without a user ID', async () => {
    await syncWelcomeScreenPreference({
      id: '',
      skip_welcome_screen: false,
    });

    expect(localWriteMock).toHaveBeenCalledTimes(1);
    expect(patchMock).not.toHaveBeenCalled();
  });

  it('ONB-34 retries the exact patch on the next hydration while the server still reports false', async () => {
    patchMock
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ status: 200 });
    const user = { id: 'user-retry', skip_welcome_screen: false };

    await syncWelcomeScreenPreference(user);
    await syncWelcomeScreenPreference(user);

    expect(localWriteMock).toHaveBeenCalledTimes(2);
    expect(patchMock).toHaveBeenCalledTimes(2);
    expect(patchMock).toHaveBeenNthCalledWith(
      2,
      'user/user-retry/configs',
      { skip_welcome_screen: true }
    );
  });
});
