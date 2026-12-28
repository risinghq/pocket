import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

/** The name of a glyph in the icon set every component draws from. */
export type IconName = ComponentProps<typeof Ionicons>['name'];
