import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform, View, Alert } from 'react-native';

import Purchases, {
  PurchasesPackage,
  PurchasesOfferings,
  CustomerInfo,
} from 'react-native-purchases';

import { Gradient } from '@components/Gradient';

import { resolveTierFromEntitlements } from '@utils/entitlementTier';
import { useUser } from '@stores/userStorage';
import { useBenefits } from '@stores/benefitsStorage';
import { Load } from '@components/Button/components/Load';

const API_KEYS = {
  apple: '',
  google: 'goog_yACJEerdROBKywaVVejvqfPBHDY',
};

interface UserProps {
  items: string[];
  premium: boolean;
}

interface RevenueCatProps {
  user: UserProps;
  purchasePackage: (pack: PurchasesPackage) => Promise<void>;
  restorePurchasesUser: () => Promise<CustomerInfo>;
  packages: PurchasesPackage[];
  offerings: PurchasesOfferings | null;
}

const RevenueCatContext = createContext<RevenueCatProps | null>(null);

export function RevenueCatProvider({ children }: { children: ReactNode }) {
  const { id: userID } = useUser();
  const [user, setUser] = useState<UserProps>({
    items: [],
    premium: false,
  });
  const [isReady, setIsReady] = useState(false);
  const [packages, setPackages] = useState<PurchasesPackage[]>([]);
  const [offerings, setOfferings] = useState<PurchasesOfferings | null>(null);

  const loadOfferings = useCallback(async () => {
    try {
      const fetchedOfferings = await Purchases.getOfferings();
      setOfferings(fetchedOfferings);

      if (fetchedOfferings.current) {
        setPackages(fetchedOfferings.current.availablePackages);
      }
    } catch (error) {
      Alert.alert(
        'Erro',
        'Não foi possível buscar as ofertas. Por favor, tente novamente mais tarde.'
      );
    }
  }, []);

  const updateCustomerInfo = useCallback(async (customerInfo: CustomerInfo) => {
    // BEN-46: active entitlements map to tiers (plus/pro/max, highest wins);
    // `premium` stays a derived compatibility flag (tier > STARTER).
    const activeEntitlementIds = Object.keys(
      customerInfo?.entitlements.active ?? {}
    );
    const tier = resolveTierFromEntitlements(activeEntitlementIds);

    const newUser: UserProps = {
      items: activeEntitlementIds,
      premium: tier !== 'STARTER',
    };

    setUser(newUser);

    // Benefits-tiers: customer-info changes (purchase/restore/expiry) alter
    // entitlements — refresh the backend view so limits follow the plan.
    await useBenefits.getState().fetchBenefits();
  }, []);

  useEffect(() => {
    async function init() {
      if (Platform.OS === 'ios') {
        setIsReady(true);
        return;
      }

      if (Platform.OS === 'android') {
        Purchases.configure({ apiKey: API_KEYS.google, appUserID: userID });
      }

      setIsReady(true);

      Purchases.addCustomerInfoUpdateListener(async (info) => {
        await updateCustomerInfo(info);
      });

      await loadOfferings();

      try {
        const customerInfo = await Purchases.getCustomerInfo();
        await updateCustomerInfo(customerInfo);
      } catch (error) {
        // Silencia falha inicial de rede ao buscar CustomerInfo
      }
    }

    init();
  }, [loadOfferings, updateCustomerInfo, userID]);

  const purchasePackage = useCallback(
    async (pack: PurchasesPackage) => {
      try {
        const { customerInfo } = await Purchases.purchasePackage(pack);
        await updateCustomerInfo(customerInfo);
      } catch (err: any) {
        if (!err.userCancelled) {
          Alert.alert('Erro', `${err}`);
        }
      }
    },
    [updateCustomerInfo]
  );

  const restorePurchasesUser = useCallback(async () => {
    const customer = await Purchases.restorePurchases();
    await updateCustomerInfo(customer);
    return customer;
  }, [updateCustomerInfo]);

  const value = useMemo(
    () => ({
      user,
      packages,
      offerings,
      purchasePackage,
      restorePurchasesUser,
    }),
    [user, packages, offerings, purchasePackage, restorePurchasesUser]
  );

  if (!isReady) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Gradient />
        <Load type='secondary' />
      </View>
    );
  }

  return (
    <RevenueCatContext.Provider value={value}>
      {children}
    </RevenueCatContext.Provider>
  );
}

export const useRevenueCat = () =>
  useContext(RevenueCatContext) as RevenueCatProps;
