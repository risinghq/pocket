import { webAddress } from './invitation';

/** The name of a call whose service agenda does not know. */
export const unknownCall = 'Videollamada';

const services: [host: string, name: string][] = [
  ['meet.google.com', 'Google Meet'],
  ['zoom.us', 'Zoom'],
  ['teams.microsoft.com', 'Microsoft Teams'],
  ['teams.live.com', 'Microsoft Teams'],
  ['whatsapp.com', 'WhatsApp'],
];

/** The service a link belongs to, such as "Zoom" for us02web.zoom.us. */
export function callName(link: string): string {
  const [, host = ''] = /^https?:\/\/([^/?#:]+)/i.exec(webAddress(link)) ?? [];
  const service = services.find(([each]) => `.${host.toLowerCase()}`.endsWith(`.${each}`));

  return service?.[1] ?? unknownCall;
}
