/**
 * Pass to `useFonts` from expo-font before rendering any text in the quiet
 * look. The main entry leaves the files out, so an app in another look does not ship them.
 * `scripts/subset-fonts.sh` writes the files.
 */
export const quietFontAssets = {
  Inter_400Regular: require('../../assets/inter/Inter_400Regular.ttf'),
  Inter_500Medium: require('../../assets/inter/Inter_500Medium.ttf'),
  Inter_600SemiBold: require('../../assets/inter/Inter_600SemiBold.ttf'),
  Inter_700Bold: require('../../assets/inter/Inter_700Bold.ttf'),
};
