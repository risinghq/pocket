import { CategoryPicker } from '@rising/ui/money';
import { useState } from 'react';
import { Demo } from '../Demo';
import { categories } from './categories';

export function CategoryDemo() {
  const [selected, setSelected] = useState('food');

  return (
    <Demo title="Categorías">
      <CategoryPicker categories={categories} selected={selected} onSelect={setSelected} />
    </Demo>
  );
}
