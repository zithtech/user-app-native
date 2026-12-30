import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';
import { useLocation } from './useLocation';

export type PickupStatus = 'locating' | 'ready' | 'denied' | 'failed';
export interface Coordinates {
  latitude: number;
  longitude: number;
}

/** Where the customer is now. One request shared by the pickup row and nearby places. */
export const usePickupLocation = () => {
  const { getCurrentLocation, getAddressFromCoords } = useLocation();
  const [status, setStatus] = useState<PickupStatus>('locating');
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const mounted = useRef(true);

  const locate = async () => {
    setStatus('locating');
    try {
      const { coords: found } = await getCurrentLocation();
      if (!mounted.current) return;
      setCoords({ latitude: found.latitude, longitude: found.longitude });
      const place = await getAddressFromCoords(found.latitude, found.longitude);
      if (!mounted.current) return;
      setAddress(place?.formatted || place?.area || null);
      setStatus('ready');
    } catch (error) {
      if (mounted.current) setStatus(error === 'Permission denied' ? 'denied' : 'failed');
      return error;
    }
  };

  const locateRef = useRef(locate);
  locateRef.current = locate;

  /** Once the system stops showing its prompt, only Settings can turn location back on. */
  const retry = useCallback(async () => {
    const startedAt = Date.now();
    const error = await locateRef.current();
    if (error === 'Permission denied' && Date.now() - startedAt < 500) Linking.openSettings();
  }, []);

  useEffect(() => {
    mounted.current = true;
    locateRef.current();
    return () => {
      mounted.current = false;
    };
  }, []);

  return { status, coords, address, retry };
};
