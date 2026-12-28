#!/usr/bin/env bash
# Cuts the fonts of the looks down to Latin. The full files hold every script
# their makers support. Text in another script falls back to the phone's own font.
#
# Run it after an update of an @expo-google-fonts package. It needs uv.
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)

# Latin and its accents, combining marks, punctuation, currency, arrows and math.
latin=U+0020-024F,U+02B0-036F,U+1E00-1EFF,U+2000-206F,U+2070-209F,U+20A0-20CF,U+2100-214F,U+2190-21FF,U+2200-22FF,U+FB00-FB06

cut_font() {
  local package=$1 file_prefix=$2
  local source_dir=$root/node_modules/@expo-google-fonts/$package
  local target_dir=$root/packages/ui/assets/$package

  mkdir -p "$target_dir"
  # The license of both fonts asks for a copy beside every version of them.
  cp "$source_dir/LICENSE_FONT" "$target_dir/LICENSE_FONT"

  for weight in 400Regular 500Medium 600SemiBold 700Bold; do
    uvx --from fonttools==4.60.1 pyftsubset \
      "$source_dir/$weight/${file_prefix}_$weight.ttf" \
      --unicodes="$latin" \
      --layout-features+=tnum,lnum \
      --output-file="$target_dir/${file_prefix}_$weight.ttf"
  done
}

cut_font inter Inter
cut_font google-sans GoogleSans
