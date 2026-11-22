import { Alert as RNAlert, Platform, type AlertButton } from 'react-native';

// Su Web Alert.alert di React Native non fa nulla: questa versione usa confirm/alert del browser.
export const Alert = {
  alert(title: string, message?: string, buttons?: AlertButton[]) {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const text = message ? `${title}\n\n${message}` : title;
      if (buttons && buttons.length > 1) {
        const ok = window.confirm(text);
        if (ok) {
          buttons.find(b => b.style !== 'cancel')?.onPress?.();
        } else {
          buttons.find(b => b.style === 'cancel')?.onPress?.();
        }
      } else {
        window.alert(text);
        buttons?.[0]?.onPress?.();
      }
      return;
    }
    RNAlert.alert(title, message, buttons);
  },
};
