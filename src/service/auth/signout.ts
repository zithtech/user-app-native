import { ToastAndroid } from 'react-native';
import { useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { logout } from '../../redux/userSlice';
import { useSignOutUserMutation } from '../userApi';
import { getDeviceId } from '../utils/device';
import { storage } from '../utils/storage';

// Don't keep the user waiting on a bad connection.
const SERVER_TIMEOUT_MS = 5000;

export const useSignOut = () => {
    const dispatch = useDispatch();
    const navigation = useNavigation<any>();
    const [signOutUser] = useSignOutUserMutation();

    const signOut = async (id: string) => {
        // Tell the server if we can, but always log out on this phone.
        try {
            const device_id = await getDeviceId();
            const request = signOutUser({ id, device_id, role: 'customer' });
            // Aborting also stops retries, which could otherwise end the next login.
            const timer = setTimeout(() => request.abort(), SERVER_TIMEOUT_MS);
            await request.unwrap().finally(() => clearTimeout(timer));
        } catch {
            // Offline or rejected: the local log out below still protects the account.
        }

        await storage.clearAll();
        dispatch(logout());

        navigation.reset({
            index: 0,
            routes: [{ name: 'AuthNavigation', params: { screen: 'LoginScreen' } }],
        });
        ToastAndroid.show('Signed out successfully!', ToastAndroid.SHORT);
    };

    return { signOut };
};
