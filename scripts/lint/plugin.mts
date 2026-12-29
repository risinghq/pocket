import { layers } from './layers.mts';
import { ownBox } from './ownBox.mts';

/** The rules of docs/architecture.md and docs/ui.md that oxlint has none for. */
export default {
  meta: { name: 'pocket' },
  rules: { layers, 'own-box': ownBox },
};
