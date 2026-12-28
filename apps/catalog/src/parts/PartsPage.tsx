import { ButtonDemo } from './ButtonDemo';
import { ChartDemo } from './ChartDemo';
import { EmptyDemo } from './EmptyDemo';
import { LabelDemo } from './LabelDemo';
import { ListDemo } from './ListDemo';
import { ProgressDemo } from './ProgressDemo';
import { SheetDemo } from './SheetDemo';
import { SwitcherDemo } from './SwitcherDemo';

export function PartsPage() {
  return (
    <>
      <ButtonDemo />
      <SwitcherDemo />
      <LabelDemo />
      <ListDemo />
      <SheetDemo />
      <ChartDemo />
      <ProgressDemo />
      <EmptyDemo />
    </>
  );
}
