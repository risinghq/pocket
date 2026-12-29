import { dirname, resolve } from 'node:path';
import type { Context, Node } from './types.mts';

/** The folder or file directly under `src` that holds a path, such as `data` or `format`. */
function partOf(path: string): string | undefined {
  return path.match(/^.*?\/(?:apps|packages)\/[^/]+\/src\/([^/.]+)/)?.[1];
}

/**
 * Keeps imports going one way. The option lists the parts of `src` from the
 * lowest layer up, and those in one layer do not know each other. A part that
 * is not listed, such as the shell, is above them all.
 */
export const layers = {
  meta: {
    type: 'problem',
    schema: [{ type: 'array', items: { type: 'array', items: { type: 'string' } } }],
  },
  create(context: Context) {
    const order = context.options[0] as readonly (readonly string[])[];
    const from = partOf(context.filename);

    function heightOf(part: string): number {
      const height = order.findIndex((layer) => layer.includes(part));
      return height < 0 ? order.length : height;
    }

    function check(node: Node) {
      const path = node.source?.value;
      if (!from || typeof path !== 'string' || !path.startsWith('.')) return;

      const to = partOf(resolve(dirname(context.filename), path));
      if (!to || to === from) return;

      const [own, other] = [heightOf(from), heightOf(to)];
      if (other < own || (own === order.length && other === own)) return;

      context.report({
        node,
        message: `\`${from}\` is not above \`${to}\`, so it cannot import it. The order is in .oxlintrc.json.`,
      });
    }

    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
    };
  },
};
