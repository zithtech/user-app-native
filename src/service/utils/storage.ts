import * as Keychain from "react-native-keychain";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from "react-native";

export const RECENT_LOCATIONS_KEY = '@recent_locations';

const ACCESS_KEY = "ACCESS_TOKEN";
const REFRESH_KEY = "REFRESH_TOKEN";

let currentSocketId: string | null = null;

// Tokens live in the Keychain / Android Keystore. AsyncStorage is not encrypted, so it is
// only used on devices whose secure storage refuses to save, and cleaned up otherwise.
const saveToken = async (key: string, token: string) => {
    const saveSecurely = () => Keychain.setGenericPassword(key, token, { service: key });
    try {
        try {
            await saveSecurely();
        } catch {
            // A corrupted Keystore entry blocks writes until it is reset.
            await Keychain.resetGenericPassword({ service: key });
            await saveSecurely();
        }
    } catch (error) {
        console.warn(`Secure storage unavailable for ${key}, using fallback:`, error);
        await AsyncStorage.setItem(key, token).catch(() => {});
        return;
    }
    await AsyncStorage.removeItem(key).catch(() => {});
};

const readToken = async (key: string): Promise<string | null> => {
    try {
        const creds = await Keychain.getGenericPassword({ service: key });
        if (creds && creds.password) {
            return creds.password;
        }
    } catch (error: any) {
        console.warn(`Secure storage read failed for ${key}, resetting it:`, error?.message || error);
        await Keychain.resetGenericPassword({ service: key }).catch(() => {});
    }
    return AsyncStorage.getItem(key).catch(() => null);
};

const removeToken = async (key: string) => {
    await Keychain.resetGenericPassword({ service: key }).catch(error =>
        console.warn(`Secure storage remove failed for ${key}:`, error),
    );
    await AsyncStorage.removeItem(key).catch(() => {});
};

export const storage = {
    setAccessToken: (token: string) => saveToken(ACCESS_KEY, token),
    getAccessToken: () => readToken(ACCESS_KEY),
    removeAccessToken: () => removeToken(ACCESS_KEY),

    setRefreshToken: (token: string) => saveToken(REFRESH_KEY, token),
    getRefreshToken: () => readToken(REFRESH_KEY),
    removeRefreshToken: () => removeToken(REFRESH_KEY),

    // Older versions kept an unencrypted copy of the tokens. Move them to secure storage.
    async secureLegacyTokens() {
        for (const key of [ACCESS_KEY, REFRESH_KEY]) {
            const copy = await AsyncStorage.getItem(key).catch(() => null);
            if (!copy) continue;
            const current = await readToken(key);
            await saveToken(key, current || copy);
        }
    },

    async clearAll() {
        await Promise.all([removeToken(ACCESS_KEY), removeToken(REFRESH_KEY)]);
    },

    // In-memory Socket ID
    setSocketId(id: string | null) {
        currentSocketId = id;
    },
    getSocketId() {
        return currentSocketId;
    }
};


export interface SavedLocation {
    id: string;
    name: string;
    showname?: string;
    address: string;
    lat: number;
    lng: number;
    icon?: string;
}


export const saveToRecents = async (location: SavedLocation) => {
    try {
        const existingRecents = await AsyncStorage.getItem(RECENT_LOCATIONS_KEY);
        let recents = existingRecents ? JSON.parse(existingRecents) : [];

        // Remove if it already exists (to move it to the top)
        recents = recents.filter((item: SavedLocation) => item.address !== location.address);

        // Add to the beginning of the array
        recents.unshift(location);

        // Keep only the 5 most recent
        const limitedRecents = recents.slice(0, 5);

        await AsyncStorage.setItem(RECENT_LOCATIONS_KEY, JSON.stringify(limitedRecents));
    } catch (e) {
        Alert.alert('Something Went Wrong!!!', 'Try Again Later');
        // console.error("Error saving recents", e);
    }
};
