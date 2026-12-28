import { GoogleSans_400Regular } from '@expo-google-fonts/google-sans/400Regular';
import { GoogleSans_500Medium } from '@expo-google-fonts/google-sans/500Medium';
import { GoogleSans_600SemiBold } from '@expo-google-fonts/google-sans/600SemiBold';
import { GoogleSans_700Bold } from '@expo-google-fonts/google-sans/700Bold';
import type { Look } from '../theme/look';

/** Pass to `useFonts` from expo-font before rendering any text in this look. */
export const softFontAssets = {
  GoogleSans_400Regular,
  GoogleSans_500Medium,
  GoogleSans_600SemiBold,
  GoogleSans_700Bold,
};

/** White cards on a blue-grey page, a blue accent, black floating controls, and Google Sans. */
export const softLook: Look = {
  typeface: {
    families: {
      regular: 'GoogleSans_400Regular',
      medium: 'GoogleSans_500Medium',
      semibold: 'GoogleSans_600SemiBold',
      bold: 'GoogleSans_700Bold',
    },
    tracking: (fontSize) => (fontSize < 20 ? 0 : Math.round(fontSize * -2) / 100),
  },

  palettes: {
    light: {
      background: '#F1F3F8',
      surface: '#F1F3F8',
      card: '#FFFFFF',
      text: '#1E1E1E',
      textMuted: '#666A73',
      textFaint: '#A9ACB4',
      border: '#EBEBEB',
      track: '#D9DADF',
      raised: '#FFFFFF',
      accent: '#0B57D0',
      onAccent: '#FFFFFF',
      accentMuted: '#D3E2FD',
      onAccentMuted: '#0B4FC4',
      inverse: '#1E1E1E',
      onInverse: '#FFFFFF',
      icon: '#1E1E1E',
      iconMuted: '#8A8D96',
      income: '#1B7343',
      incomeMuted: '#DEF3E7',
      progress: '#0B57D0',
      progressMuted: '#D3E2FD',
      warning: '#E8A100',
      danger: '#B3261E',
      dangerMuted: '#FAE1DF',
      overBudget: '#D9574E',
      knob: '#FFFFFF',
      scrim: 'rgba(0, 0, 0, 0.3)',
    },
    dark: {
      background: '#0E1013',
      surface: '#282B31',
      card: '#1A1C20',
      text: '#F1F3F4',
      textMuted: '#A3A7B0',
      textFaint: '#666A73',
      border: '#2C2F35',
      track: '#454951',
      raised: '#3A3E46',
      accent: '#A8C7FA',
      onAccent: '#062E6F',
      accentMuted: '#1B3A6B',
      onAccentMuted: '#D3E2FD',
      inverse: '#33363D',
      onInverse: '#F1F3F4',
      icon: '#F1F3F4',
      iconMuted: '#8A8D96',
      income: '#7FD6A6',
      incomeMuted: '#173526',
      progress: '#4C8DF6',
      progressMuted: '#1B3A6B',
      warning: '#FFC947',
      danger: '#FFB4AB',
      dangerMuted: '#4A1D1A',
      overBudget: '#F17879',
      knob: '#FFFFFF',
      scrim: 'rgba(0, 0, 0, 0.6)',
    },
  },
};
