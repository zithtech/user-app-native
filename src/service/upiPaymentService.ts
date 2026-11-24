import { Linking, Platform } from 'react-native';

export type UPIAppKey = 'GPAY' | 'PHONEPE' | 'PAYTM' | 'OTHER_UPI';

export interface UPIAppOption {
  key: UPIAppKey;
  name: string;
  subtitle: string;
  iconName: string;
  iconType: 'material-community' | 'font-awesome-5';
  brandColor: string;
  bgColor: string;
  darkBgColor: string;
  badge?: string;
}

export const UPI_APPS: UPIAppOption[] = [
  {
    key: 'GPAY',
    name: 'Google Pay',
    subtitle: 'Fast UPI payment via GPay',
    iconName: 'google',
    iconType: 'material-community',
    brandColor: '#4285F4',
    bgColor: '#EFF6FF',
    darkBgColor: 'rgba(66, 133, 244, 0.15)',
    badge: 'Popular',
  },
  {
    key: 'PHONEPE',
    name: 'PhonePe',
    subtitle: 'UPI & Linked Bank Accounts',
    iconName: 'cellphone-wireless',
    iconType: 'material-community',
    brandColor: '#5F259F',
    bgColor: '#FAF5FF',
    darkBgColor: 'rgba(95, 37, 159, 0.15)',
    badge: 'Instant',
  },
  {
    key: 'PAYTM',
    name: 'Paytm UPI',
    subtitle: 'Pay directly using Paytm',
    iconName: 'wallet-outline',
    iconType: 'material-community',
    brandColor: '#00BAF2',
    bgColor: '#F0F9FF',
    darkBgColor: 'rgba(0, 186, 242, 0.15)',
  },
  {
    key: 'OTHER_UPI',
    name: 'Other UPI Apps',
    subtitle: 'BHIM, Cred, Amazon Pay & more',
    iconName: 'bank-transfer',
    iconType: 'material-community',
    brandColor: '#10B981',
    bgColor: '#ECFDF5',
    darkBgColor: 'rgba(16, 185, 129, 0.15)',
  },
];

/**
 * Check if the UPI app is installed / accessible on device.
 */
export const checkUPIAppInstalled = async (appKey: UPIAppKey): Promise<boolean> => {
  try {
    if (appKey === 'OTHER_UPI') {
      return await Linking.canOpenURL('upi://pay');
    }

    if (Platform.OS === 'android') {
      if (appKey === 'PHONEPE') {
        const canPhonePe = await Linking.canOpenURL('phonepe://pay');
        if (canPhonePe) return true;
      } else if (appKey === 'PAYTM') {
        const canPaytm = await Linking.canOpenURL('paytmmp://pay');
        if (canPaytm) return true;
      }
      // On Android, generic UPI is universally registered
      return await Linking.canOpenURL('upi://pay');
    } else {
      // iOS
      if (appKey === 'GPAY') {
        return await Linking.canOpenURL('gpay://');
      } else if (appKey === 'PHONEPE') {
        return await Linking.canOpenURL('phonepe://');
      } else if (appKey === 'PAYTM') {
        return await Linking.canOpenURL('paytmmp://') || (await Linking.canOpenURL('paytm://'));
      }
      return await Linking.canOpenURL('upi://pay');
    }
  } catch (e) {
    return false;
  }
};

/**
 * Launch the selected UPI payment application using deep link / intent.
 */
export const launchUPIPayment = async (
  appKey: UPIAppKey,
  upiIntentUrl: string,
  appUrls?: {
    gpay?: string;
    phonepe?: string;
    paytm?: string;
    generic?: string;
  }
): Promise<{ success: boolean; error?: string }> => {
  try {
    let targetUrl = upiIntentUrl;
    const query = upiIntentUrl.includes('?') ? upiIntentUrl.split('?')[1] : '';

    if (Platform.OS === 'android') {
      // Direct package intent for guaranteed targeting on Android
      if (appKey === 'GPAY') {
        targetUrl = `intent://pay?${query}#Intent;scheme=upi;package=com.google.android.apps.nbu.paisa.user;end`;
      } else if (appKey === 'PHONEPE') {
        targetUrl = `intent://pay?${query}#Intent;scheme=upi;package=com.phonepe.app;end`;
      } else if (appKey === 'PAYTM') {
        targetUrl = `intent://pay?${query}#Intent;scheme=upi;package=net.one97.paytm;end`;
      } else {
        targetUrl = upiIntentUrl;
      }
    } else {
      // iOS App Schemes
      if (appKey === 'GPAY' && appUrls?.gpay) {
        targetUrl = appUrls.gpay;
      } else if (appKey === 'PHONEPE' && appUrls?.phonepe) {
        targetUrl = appUrls.phonepe;
      } else if (appKey === 'PAYTM' && appUrls?.paytm) {
        targetUrl = appUrls.paytm;
      } else {
        targetUrl = upiIntentUrl;
      }
    }

    try {
      await Linking.openURL(targetUrl);
      return { success: true };
    } catch (primaryError) {
      // If direct intent failed, fallback to generic UPI intent URI
      if (targetUrl !== upiIntentUrl) {
        await Linking.openURL(upiIntentUrl);
        return { success: true };
      }
      throw primaryError;
    }
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || 'Unable to open UPI payment app. Please ensure the app is installed.',
    };
  }
};
