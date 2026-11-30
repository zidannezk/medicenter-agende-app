// Diz se o celular está com internet (NetInfo).
import { useNetInfo } from '@react-native-community/netinfo';

export function useRede() {
  const net = useNetInfo();
  // null = ainda não sabe; só considera offline quando tem certeza
  const online = net.isConnected !== false && net.isInternetReachable !== false;
  return { online };
}
