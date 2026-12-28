import { tints } from '@rising/ui';
import type { CategoryOption } from '@rising/ui/money';

export const food: CategoryOption = {
  id: 'food',
  name: 'Comida',
  emoji: '🍜',
  color: tints.orange,
};

export const transport: CategoryOption = {
  id: 'transport',
  name: 'Transporte',
  emoji: '🚕',
  color: tints.yellow,
};

export const fun: CategoryOption = { id: 'fun', name: 'Ocio', emoji: '🎬', color: tints.red };

export const categories: CategoryOption[] = [
  food,
  transport,
  fun,
  { id: 'home', name: 'Casa', emoji: '🏠', color: tints.blue },
  { id: 'health', name: 'Salud', emoji: '💊', color: tints.green },
];
