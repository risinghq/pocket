import sharp from 'sharp';

const blue = '#0B57D0';
const paleBlue = '#A8C7FA';
const assets = new URL('../assets/', import.meta.url).pathname;

function ring(x: number, grow: number): string {
  return `<rect x="${x - 22 - grow}" y="${-260 - grow}" width="${44 + grow * 2}" height="${130 + grow * 2}" rx="${22 + grow}"/>`;
}

// A calendar page in local units around (0, 0): a rounded sheet, two binding
// rings through its top edge, a line under the header, and one marked day. The
// mask cuts the line and the gap around each ring, so they show what is behind
// the page. Its box runs from (-220, -260) to (220, 230).
function glyph(page: string, day: string): string {
  const rings = [-105, 105];

  return `
    <mask id="cuts" maskUnits="userSpaceOnUse" x="-300" y="-300" width="600" height="600">
      <rect x="-300" y="-300" width="600" height="600" fill="#FFFFFF"/>
      <g fill="#000000">
        ${rings.map((x) => ring(x, 22)).join('')}
        <rect x="-220" y="-75" width="440" height="26"/>
        <circle cx="95" cy="105" r="62"/>
      </g>
    </mask>
    <rect mask="url(#cuts)" fill="${page}" x="-220" y="-200" width="440" height="430" rx="90"/>
    <g fill="${page}">${rings.map((x) => ring(x, 0)).join('')}</g>
    <circle fill="${day}" cx="95" cy="105" r="62"/>`;
}

interface Variant {
  background?: string;
  page: string;
  day: string;
  scale: number;
}

const center = { x: 0, y: -15 };

function svg({ background, page, day, scale }: Variant): string {
  const fill = background ? `<rect width="1024" height="1024" fill="${background}"/>` : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    ${fill}
    <g transform="translate(512 512) scale(${scale}) translate(${-center.x} ${-center.y})">${glyph(page, day)}</g>
  </svg>`;
}

// Android masks an adaptive icon to a circle of radius 312 around the middle;
// at 0.92 the page's rounded corners stay inside it.
const adaptive = 0.92;

const variants: Record<string, Variant> = {
  'icon.png': { background: blue, page: '#FFFFFF', day: paleBlue, scale: 1.2 },
  'adaptive-icon.png': { page: '#FFFFFF', day: paleBlue, scale: adaptive },
  'monochrome-icon.png': { page: '#FFFFFF', day: 'none', scale: adaptive },
  'splash-icon.png': { page: blue, day: paleBlue, scale: 1.9 },
  'splash-icon-dark.png': { page: paleBlue, day: '#FFFFFF', scale: 1.9 },
};

await Promise.all(
  Object.entries(variants).map(([name, variant]) =>
    sharp(Buffer.from(svg(variant)))
      .png()
      .toFile(`${assets}${name}`)
  )
);
