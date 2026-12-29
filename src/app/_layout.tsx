import React, { useEffect, useState } from 'react';
import {
  Appearance,
  NativeModules,
  Platform,
  useColorScheme,
} from 'react-native';

import * as Font from 'expo-font';
import { ClerkProvider } from '@clerk/clerk-expo';
import { ThemeProvider } from 'styled-components';
import * as SplashScreen from 'expo-splash-screen';
import { Slot, useRouter, useSegments } from 'expo-router';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { SkeletonOverviewScreen } from '@components/SkeletonOverviewScreen';

import { AuthProvider, useAuth } from '@providers/AuthProvider';
import { RevenueCatProvider } from '@providers/RevenueCatProvider';
import { ExpiryNoticeModal } from '@components/ExpiryNoticeModal';
import {
  Poppins_400Regular as Poppins400Regular,
  Poppins_500Medium as Poppins500Medium,
  Poppins_700Bold as Poppins700Bold,
} from '@expo-google-fonts/poppins';

import { WidgetBridge } from 'widget-bridge';

import { useQuotes } from '@stores/quotesStorage';
import { useQuotesQuery } from '@hooks/useQuotesQuery';
import { useUserConfigs } from '@stores/userConfigsStorage';
import { useCurrenciesQuery } from '@hooks/useCurrenciesQuery';
import { DATABASE_CONFIGS, storageConfig } from '@database/database';
import { parseStoredBaseCurrency } from '@utils/baseCurrency';
import { getUnauthenticatedDestination } from '@utils/onboardingStorage';

import darkTheme from '@themes/darkTheme';
import lightTheme from '@themes/lightTheme';
import { useCurrenciesStore } from '@stores/currenciesStore';

import { setWidgetBridge, useWidgetSnapshotSync } from '../widgets/useWidgetSnapshotSync';

SplashScreen.preventAutoHideAsync();

const PUBLIC_CLERK_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

// In-memory token cache so Clerk sessions do NOT survive app restarts.
// When the app is killed and reopened, the user must authenticate again.
const inMemoryCache = new Map<string, string>();

const tokenCache = {
  async getToken(key: string) {
    return inMemoryCache.get(key) || null;
  },
  async saveToken(key: string, value: string) {
    inMemoryCache.set(key, value);
  },
};

function RootNavigationLayout() {
  // Home-screen widgets: register the native bridge (no-op in Expo Go) and
  // sync the shared snapshot on every data change.
  useEffect(() => {
    if (WidgetBridge) {
      setWidgetBridge(WidgetBridge);
    }
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android' || !NativeModules.InAppUpdate) return;

    NativeModules.InAppUpdate.checkForUpdates().catch((error: Error) => {
      // eslint-disable-next-line no-console -- update failures must remain diagnosable.
      console.warn('[InAppUpdate] Update check failed:', error);
    });
  }, []);

  useWidgetSnapshotSync();

  const { data: currenciesData } =
    useCurrenciesQuery();
  const setCurrencies = useCurrenciesStore((state) => state.setCurrencies);

  const { data: quotesData } = useQuotesQuery();
  const {
    setBrlQuoteBtc,
    setBrlQuoteEur,
    setBrlQuoteUsd,
    setBtcQuoteBrl,
    setBtcQuoteEur,
    setBtcQuoteUsd,
    setEurQuoteBrl,
    setEurQuoteBtc,
    setEurQuoteUsd,
    setUsdQuoteBrl,
    setUsdQuoteBtc,
    setUsdQuoteEur,
  } = useQuotes();

  const { isSignedIn, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  const skipWelcomeScreen = storageConfig.getBoolean(
    `${DATABASE_CONFIGS}.skipWelcomeScreen`
  );

  useEffect(() => {
    if (currenciesData) {
      setCurrencies(currenciesData);
    }
  }, [currenciesData]);

  useEffect(() => {
    if (quotesData) {
      setBrlQuoteBtc(quotesData.brlToBtc);
      setBrlQuoteEur(quotesData.brlToEur);
      setBrlQuoteUsd(quotesData.brlToUsd);

      setBtcQuoteBrl(quotesData.btcToBrl);
      setBtcQuoteEur(quotesData.btcToEur);
      setBtcQuoteUsd(quotesData.btcToUsd);

      setEurQuoteBrl(quotesData.eurToBrl);
      setEurQuoteBtc(quotesData.eurToBtc);
      setEurQuoteUsd(quotesData.eurToUsd);

      setUsdQuoteBrl(quotesData.usdToBrl);
      setUsdQuoteBtc(quotesData.usdToBtc);
      setUsdQuoteEur(quotesData.usdToEur);
    }
  }, [quotesData]);

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!isSignedIn && !inAuthGroup) {
      router.replace(getUnauthenticatedDestination(skipWelcomeScreen));
    }

    if (isSignedIn && inAuthGroup) {
      router.replace('/(app)');
    }
  }, [isSignedIn, loading, segments, router, skipWelcomeScreen]);

  if (loading) {
    return <SkeletonOverviewScreen />;
  }

  const inAuthGroup = segments[0] === '(auth)';
  if (!isSignedIn && !inAuthGroup) {
    return null;
  }

  return (
    <>
      <Slot />
      {/* Benefits-tiers (BEN-41): blocking expiry notice, rendered only for a
          signed-in user so a stale store never blocks the login screens. */}
      {isSignedIn && <ExpiryNoticeModal />}
    </>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());
  const setDarkMode = useUserConfigs((state) => state.setDarkMode);
  const setSortingOption = useUserConfigs((state) => state.setSortingOption);
  const deviceColorScheme = useColorScheme();
  const darkModeUserConfig: boolean | undefined = storageConfig.getBoolean(
    `${DATABASE_CONFIGS}.darkMode`
  );
  let useDarkMode: boolean;

  if (darkModeUserConfig !== undefined) {
    useDarkMode = darkModeUserConfig;
  } else {
    useDarkMode = deviceColorScheme === 'dark';
  }

  // Restore persisted sorting preference (client-only, not from backend).
  const savedSorting = storageConfig.getString(
    `${DATABASE_CONFIGS}.sortingOption`
  );
  if (
    savedSorting === 'name-asc' ||
    savedSorting === 'name-desc' ||
    savedSorting === 'balance-asc' ||
    savedSorting === 'balance-desc'
  ) {
    setSortingOption(savedSorting);
  }

  // Restore persisted base currency (client-only, not from backend; falls
  // back to BRL when missing, corrupt or unsupported).
  const storedBaseCurrency = storageConfig.getString(
    `${DATABASE_CONFIGS}.baseCurrency`
  );
  useUserConfigs.setState(() => ({
    baseCurrency: parseStoredBaseCurrency(storedBaseCurrency),
  }));

  const theme = useDarkMode ? darkTheme : lightTheme;
  setDarkMode(useDarkMode);

  const [fontsLoaded, fontError] = Font.useFonts({
    Poppins_400Regular: Poppins400Regular,
    Poppins_500Medium: Poppins500Medium,
    Poppins_700Bold: Poppins700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  // The app manages light/dark mode manually (independent of the OS setting),
  // but native iOS chrome — like the Liquid Glass tab bar's blur material —
  // reads the real UITraitCollection userInterfaceStyle, which the Info.plist
  // locks to Light. Without this, the native tab bar renders its light-mode
  // glass material even when the app is in dark mode, showing as a light-gray
  // tinted blur instead of a proper dark, translucent glass effect.
  useEffect(() => {
    Appearance.setColorScheme(useDarkMode ? 'dark' : 'light');
  }, [useDarkMode]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider theme={theme}>
        <RevenueCatProvider>
          <ClerkProvider
            tokenCache={tokenCache}
            publishableKey={PUBLIC_CLERK_PUBLISHABLE_KEY || ''}
          >
            <QueryClientProvider client={queryClient}>
              <AuthProvider>
                <BottomSheetModalProvider>
                  <RootNavigationLayout />
                </BottomSheetModalProvider>
              </AuthProvider>
            </QueryClientProvider>
          </ClerkProvider>
        </RevenueCatProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
