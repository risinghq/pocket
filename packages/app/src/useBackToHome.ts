import { useEffect, useEffectEvent } from 'react';
import { BackHandler, Platform } from 'react-native';

/** Makes Android's back button return to the home view before it leaves the app. */
export function useBackToHome(atHome: boolean, goHome: () => void) {
  const returnHome = useEffectEvent(goHome);

  useEffect(() => {
    if (Platform.OS !== 'android' || atHome) return;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      returnHome();
      return true;
    });

    return () => subscription.remove();
  }, [atHome]);
}
