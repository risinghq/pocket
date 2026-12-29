import type { Look } from '../theme/look';

/**
 * Pass to `useFonts` from expo-font before rendering any text in this look.
 * `scripts/subset-fonts.sh` writes the files.
 */
export const quietFontAssets = {
  Inter_400Regular: require('../../assets/inter/Inter_400Regular.ttf'),
  Inter_500Medium: require('../../assets/inter/Inter_500Medium.ttf'),
  Inter_600SemiBold: require('../../assets/inter/Inter_600SemiBold.ttf'),
  Inter_700Bold: require('../../assets/inter/Inter_700Bold.ttf'),
};

/**
 * Inter's recommended tracking for a size, in points: about zero at 12 and
 * tighter as the size grows, which keeps large amounts compact.
 * https://rsms.me/inter/dynmetrics/
 */
function interTracking(fontSize: number): number {
  const em = -0.0223 + 0.185 * Math.exp(-0.1745 * fontSize);

  return Math.round(em * fontSize * 100) / 100;
}

/** White or black screens, grey surfaces, one dark accent, and Inter. */
export const quietLook: Look = {
  typeface: {
    families: {
      regular: 'Inter_400Regular',
      medium: 'Inter_500Medium',
      semibold: 'Inter_600SemiBold',
      bold: 'Inter_700Bold',
    },
    tracking: interTracking,
  },

  palettes: {
    light: {
      background: '#FFFFFF',
      surface: '#EFEFF1',
      card: '#F7F7F7',
      text: '#010101',
      textMuted: '#A6A6A6',
      textFaint: '#C7C7CC',
      border: '#ECF0F4',
      track: '#E9E9EB',
      raised: '#FFFFFF',
      accent: '#3C3C3C',
      onAccent: '#FFFFFF',
      accentMuted: '#E4E4E6',
      onAccentMuted: '#010101',
      inverse: '#1C1C1E',
      onInverse: '#FFFFFF',
      icon: '#3D3D3D',
      iconMuted: 'rgba(218, 218, 218, 0.55)',
      income: '#03CD86',
      incomeMuted: '#E6FAF2',
      progress: '#34E15B',
      progressMuted: '#EEFDF3',
      warning: '#FDCC41',
      danger: '#FE473A',
      dangerMuted: '#FFF2F0',
      overBudget: '#F17879',
      knob: '#FFFFFF',
      scrim: 'rgba(0, 0, 0, 0.3)',
    },
    dark: {
      background: '#000000',
      surface: '#2C2C2E',
      card: '#1C1C1E',
      text: '#FFFFFF',
      textMuted: '#8E8E93',
      textFaint: '#636366',
      border: '#38383A',
      track: '#39393D',
      raised: '#636366',
      accent: '#FFFFFF',
      onAccent: '#1C1C1E',
      accentMuted: '#48484A',
      onAccentMuted: '#FFFFFF',
      inverse: '#2C2C2E',
      onInverse: '#FFFFFF',
      icon: '#FBFBFB',
      iconMuted: 'rgba(118, 118, 128, 0.36)',
      income: '#0FFFA9',
      incomeMuted: '#12302A',
      progress: '#76EC95',
      progressMuted: '#1D3021',
      warning: '#FDCC41',
      danger: '#FE473A',
      dangerMuted: '#3A1D1A',
      overBudget: '#F17879',
      knob: '#FFFFFF',
      scrim: 'rgba(0, 0, 0, 0.6)',
    },
  },
};
