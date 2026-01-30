import { useState, useEffect } from 'react';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';

export const useNetworkStatus = () => {
  const [isConnected, setIsConnected] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // Check initial state
    const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
      const connected = state.isConnected && state.isInternetReachable;
      setIsConnected(connected ?? true);
      setIsLoading(false);
    });

    // Initial check
    NetInfo.fetch().then((state: NetInfoState) => {
      const connected = state.isConnected && state.isInternetReachable;
      setIsConnected(connected ?? true);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return { isConnected, isLoading };
};
