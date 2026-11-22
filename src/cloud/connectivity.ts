import NetInfo from '@react-native-community/netinfo';

// Segnala quando il dispositivo va offline o torna online (telefono e browser).
// Ritorna la funzione per smettere di ascoltare.
export function subscribeToConnectivity(onChange: (online: boolean) => void): () => void {
  return NetInfo.addEventListener(state => {
    onChange(state.isConnected !== false);
  });
}
