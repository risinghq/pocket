import sharp from 'sharp';

const blue = '#0B57D0';
const paleBlue = '#A8C7FA';
const assets = new URL('../assets/', import.meta.url).pathname;

// The mark in local units around (0, 0): a thick ring with a dot in its middle.
// Its box runs from -230 to 230 both ways.
function glyph(ring: string, dot: string): string {
  return `
    <circle fill="none" stroke="${ring}" stroke-width="80" r="190"/>
    <circle fill="${dot}" r="70"/>`;
}

interface Variant {
  background?: string;
  ring: string;
  dot: string;
  scale: number;
}

function svg({ background, ring, dot, scale }: Variant): string {
  const fill = background ? `<rect width="1024" height="1024" fill="${background}"/>` : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    ${fill}
    <g transform="translate(512 512) scale(${scale})">${glyph(ring, dot)}</g>
  </svg>`;
}

// Android masks an adaptive icon to a circle of radius 312 around the middle,
// so its mark is smaller than the one of the square icon.
const adaptive = 0.95;

const variants: Record<string, Variant> = {
  'icon.png': { background: blue, ring: '#FFFFFF', dot: paleBlue, scale: 1.2 },
  'adaptive-icon.png': { ring: '#FFFFFF', dot: paleBlue, scale: adaptive },
  'monochrome-icon.png': { ring: '#FFFFFF', dot: '#FFFFFF', scale: adaptive },
  'splash-icon.png': { ring: blue, dot: paleBlue, scale: 1.9 },
  'splash-icon-dark.png': { ring: paleBlue, dot: '#FFFFFF', scale: 1.9 },
};

await Promise.all(
  Object.entries(variants).map(([name, variant]) =>
    sharp(Buffer.from(svg(variant)))
      .png()
      .toFile(`${assets}${name}`)
  )
);
