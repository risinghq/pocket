#!/usr/bin/env bash
# Cuts Google Sans down to Latin for the soft look. The full files hold every
# script Google supports, about 2 MB a weight. Text in another script falls
# back to the phone's own font.
#
# Run it after an update of @expo-google-fonts/google-sans. It needs uv.
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
source_dir=$root/node_modules/@expo-google-fonts/google-sans
target_dir=$root/packages/ui/assets/google-sans

# Latin and its accents, combining marks, punctuation, currency, arrows and math.
latin=U+0020-024F,U+02B0-036F,U+1E00-1EFF,U+2000-206F,U+2070-209F,U+20A0-20CF,U+2100-214F,U+2190-21FF,U+2200-22FF,U+FB00-FB06

mkdir -p "$target_dir"
# The font's license asks for a copy beside every version of it.
cp "$source_dir/LICENSE_FONT" "$target_dir/LICENSE_FONT"

for weight in 400Regular 500Medium 600SemiBold 700Bold; do
  uvx --from fonttools==4.60.1 pyftsubset \
    "$source_dir/$weight/GoogleSans_$weight.ttf" \
    --unicodes="$latin" \
    --layout-features+=tnum,lnum \
    --output-file="$target_dir/GoogleSans_$weight.ttf"
done
