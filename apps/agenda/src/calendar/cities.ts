import { plain } from './format';
import type { Zone } from './zones';

export interface City {
  name: string;
  country: string;
  zone: Zone;
}

const table: [name: string, country: string, zone: Zone][] = [
  ['Lima', 'Perú', 'America/Lima'],
  ['Bogotá', 'Colombia', 'America/Bogota'],
  ['Quito', 'Ecuador', 'America/Guayaquil'],
  ['Islas Galápagos', 'Ecuador', 'Pacific/Galapagos'],
  ['La Paz', 'Bolivia', 'America/La_Paz'],
  ['Santiago', 'Chile', 'America/Santiago'],
  ['Punta Arenas', 'Chile', 'America/Punta_Arenas'],
  ['Isla de Pascua', 'Chile', 'Pacific/Easter'],
  ['Buenos Aires', 'Argentina', 'America/Argentina/Buenos_Aires'],
  ['Montevideo', 'Uruguay', 'America/Montevideo'],
  ['Asunción', 'Paraguay', 'America/Asuncion'],
  ['Caracas', 'Venezuela', 'America/Caracas'],
  ['São Paulo', 'Brasil', 'America/Sao_Paulo'],
  ['Manaos', 'Brasil', 'America/Manaus'],
  ['Ciudad de México', 'México', 'America/Mexico_City'],
  ['Cancún', 'México', 'America/Cancun'],
  ['Hermosillo', 'México', 'America/Hermosillo'],
  ['Tijuana', 'México', 'America/Tijuana'],
  ['Ciudad de Guatemala', 'Guatemala', 'America/Guatemala'],
  ['San Salvador', 'El Salvador', 'America/El_Salvador'],
  ['Tegucigalpa', 'Honduras', 'America/Tegucigalpa'],
  ['Managua', 'Nicaragua', 'America/Managua'],
  ['San José', 'Costa Rica', 'America/Costa_Rica'],
  ['Ciudad de Panamá', 'Panamá', 'America/Panama'],
  ['La Habana', 'Cuba', 'America/Havana'],
  ['Santo Domingo', 'República Dominicana', 'America/Santo_Domingo'],
  ['San Juan', 'Puerto Rico', 'America/Puerto_Rico'],
  ['Kingston', 'Jamaica', 'America/Jamaica'],
  ['Puerto Príncipe', 'Haití', 'America/Port-au-Prince'],
  ['Nueva York', 'Estados Unidos', 'America/New_York'],
  ['Miami', 'Estados Unidos', 'America/New_York'],
  ['Washington', 'Estados Unidos', 'America/New_York'],
  ['Chicago', 'Estados Unidos', 'America/Chicago'],
  ['Houston', 'Estados Unidos', 'America/Chicago'],
  ['Denver', 'Estados Unidos', 'America/Denver'],
  ['Phoenix', 'Estados Unidos', 'America/Phoenix'],
  ['Los Ángeles', 'Estados Unidos', 'America/Los_Angeles'],
  ['San Francisco', 'Estados Unidos', 'America/Los_Angeles'],
  ['Anchorage', 'Estados Unidos', 'America/Anchorage'],
  ['Honolulu', 'Estados Unidos', 'Pacific/Honolulu'],
  ['Toronto', 'Canadá', 'America/Toronto'],
  ['Montreal', 'Canadá', 'America/Toronto'],
  ['Winnipeg', 'Canadá', 'America/Winnipeg'],
  ['Calgary', 'Canadá', 'America/Edmonton'],
  ['Vancouver', 'Canadá', 'America/Vancouver'],
  ['Halifax', 'Canadá', 'America/Halifax'],
  ['Madrid', 'España', 'Europe/Madrid'],
  ['Barcelona', 'España', 'Europe/Madrid'],
  ['Islas Canarias', 'España', 'Atlantic/Canary'],
  ['Lisboa', 'Portugal', 'Europe/Lisbon'],
  ['Londres', 'Reino Unido', 'Europe/London'],
  ['Dublín', 'Irlanda', 'Europe/Dublin'],
  ['París', 'Francia', 'Europe/Paris'],
  ['Bruselas', 'Bélgica', 'Europe/Brussels'],
  ['Ámsterdam', 'Países Bajos', 'Europe/Amsterdam'],
  ['Berlín', 'Alemania', 'Europe/Berlin'],
  ['Zúrich', 'Suiza', 'Europe/Zurich'],
  ['Viena', 'Austria', 'Europe/Vienna'],
  ['Roma', 'Italia', 'Europe/Rome'],
  ['Milán', 'Italia', 'Europe/Rome'],
  ['Praga', 'República Checa', 'Europe/Prague'],
  ['Varsovia', 'Polonia', 'Europe/Warsaw'],
  ['Budapest', 'Hungría', 'Europe/Budapest'],
  ['Copenhague', 'Dinamarca', 'Europe/Copenhagen'],
  ['Oslo', 'Noruega', 'Europe/Oslo'],
  ['Estocolmo', 'Suecia', 'Europe/Stockholm'],
  ['Helsinki', 'Finlandia', 'Europe/Helsinki'],
  ['Reikiavik', 'Islandia', 'Atlantic/Reykjavik'],
  ['Atenas', 'Grecia', 'Europe/Athens'],
  ['Bucarest', 'Rumania', 'Europe/Bucharest'],
  ['Kiev', 'Ucrania', 'Europe/Kiev'],
  ['Moscú', 'Rusia', 'Europe/Moscow'],
  ['Estambul', 'Turquía', 'Europe/Istanbul'],
  ['Jerusalén', 'Israel', 'Asia/Jerusalem'],
  ['Beirut', 'Líbano', 'Asia/Beirut'],
  ['El Cairo', 'Egipto', 'Africa/Cairo'],
  ['Casablanca', 'Marruecos', 'Africa/Casablanca'],
  ['Argel', 'Argelia', 'Africa/Algiers'],
  ['Lagos', 'Nigeria', 'Africa/Lagos'],
  ['Malabo', 'Guinea Ecuatorial', 'Africa/Malabo'],
  ['Nairobi', 'Kenia', 'Africa/Nairobi'],
  ['Johannesburgo', 'Sudáfrica', 'Africa/Johannesburg'],
  ['Riad', 'Arabia Saudita', 'Asia/Riyadh'],
  ['Doha', 'Catar', 'Asia/Qatar'],
  ['Dubái', 'Emiratos Árabes Unidos', 'Asia/Dubai'],
  ['Teherán', 'Irán', 'Asia/Tehran'],
  ['Karachi', 'Pakistán', 'Asia/Karachi'],
  ['Nueva Delhi', 'India', 'Asia/Calcutta'],
  ['Bombay', 'India', 'Asia/Calcutta'],
  ['Katmandú', 'Nepal', 'Asia/Katmandu'],
  ['Daca', 'Bangladés', 'Asia/Dhaka'],
  ['Bangkok', 'Tailandia', 'Asia/Bangkok'],
  ['Ho Chi Minh', 'Vietnam', 'Asia/Saigon'],
  ['Yakarta', 'Indonesia', 'Asia/Jakarta'],
  ['Kuala Lumpur', 'Malasia', 'Asia/Kuala_Lumpur'],
  ['Singapur', 'Singapur', 'Asia/Singapore'],
  ['Manila', 'Filipinas', 'Asia/Manila'],
  ['Hong Kong', 'China', 'Asia/Hong_Kong'],
  ['Pekín', 'China', 'Asia/Shanghai'],
  ['Shanghái', 'China', 'Asia/Shanghai'],
  ['Taipéi', 'Taiwán', 'Asia/Taipei'],
  ['Seúl', 'Corea del Sur', 'Asia/Seoul'],
  ['Tokio', 'Japón', 'Asia/Tokyo'],
  ['Perth', 'Australia', 'Australia/Perth'],
  ['Adelaida', 'Australia', 'Australia/Adelaide'],
  ['Brisbane', 'Australia', 'Australia/Brisbane'],
  ['Sídney', 'Australia', 'Australia/Sydney'],
  ['Melbourne', 'Australia', 'Australia/Melbourne'],
  ['Auckland', 'Nueva Zelanda', 'Pacific/Auckland'],
];

export const cities: readonly City[] = table.map(([name, country, zone]) => ({
  name,
  country,
  zone,
}));

/** A city of a zone. For one without a city here, the name the zone itself has. */
export function cityOf(zone: Zone): City {
  const listed = cities.find((city) => city.zone === zone);
  const name = zone.split('/').at(-1) ?? zone;

  return listed ?? { name: name.replaceAll('_', ' '), country: '', zone };
}

/** The cities whose name or country has a word that starts with each word of `query`. */
export function searchCities(query: string): City[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  return cities.filter(({ name, country }) => {
    const text = ` ${plain(`${name} ${country}`)}`;
    return words.every((word) => text.includes(` ${word}`));
  });
}
