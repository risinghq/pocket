import type { Context, Node } from './types.mts';

/** What decides where a box goes or how much room it takes. That is the parent's to say. */
const placing = /^(margin.*|flex|flexGrow|flexShrink|flexBasis|alignSelf)$/;

type Options = {
  /** Lets the outermost element set `flex`, for a screen, which fills the phone. */
  fills?: boolean;
};

const functions = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);

function enclosingFunction(node: Node): Node | undefined {
  let current = node.parent;
  while (current && !functions.has(current.type)) current = current.parent;
  return current;
}

/** The name of a function, its own or that of the constant it is kept in: `const Row = memo(() => …)`. */
function nameOf(node: Node): string {
  if (node.id) return node.id.name;

  const holder = node.parent?.type === 'CallExpression' ? node.parent.parent : node.parent;
  return holder?.type === 'VariableDeclarator' ? (holder.id.name ?? '') : '';
}

/** The values an expression can turn out to be. */
function outcomes(node: Node | null | undefined): Node[] {
  if (node?.type === 'ConditionalExpression') {
    return [...outcomes(node.consequent), ...outcomes(node.alternate)];
  }
  if (node?.type === 'LogicalExpression') return outcomes(node.right);
  if (node?.type === 'ArrayExpression') return node.elements.flatMap(outcomes);
  return node ? [node] : [];
}

/** The outermost elements a component draws. A fragment has no box, so its children count. */
function rootsOf(drawn: Node): Node[] {
  return outcomes(drawn).flatMap((node) => {
    if (node.type === 'JSXFragment') return node.children.flatMap(rootsOf);
    if (node.type === 'JSXExpressionContainer') return rootsOf(node.expression);
    return node.type === 'JSXElement' ? [node] : [];
  });
}

function propertiesOf(node: Node): Node[] {
  return node.properties.filter((each: Node) => each.type === 'Property');
}

/** The styles of each name in `StyleSheet.create({ … })`. */
function sheetOf(call: Node): [string, Node][] {
  const { callee, arguments: given } = call;
  const creates = callee.object?.name === 'StyleSheet' && callee.property?.name === 'create';
  if (!creates || given[0]?.type !== 'ObjectExpression') return [];

  return propertiesOf(given[0]).map((each) => [each.key.name, each.value]);
}

/** Reports a component whose outermost element places itself among its siblings. */
export const ownBox = {
  meta: {
    type: 'problem',
    schema: [
      {
        type: 'object',
        properties: { fills: { type: 'boolean' } },
        additionalProperties: false,
      },
    ],
  },
  create(context: Context) {
    const { fills = false } = (context.options[0] ?? {}) as Options;
    const sheet = new Map<string, Node>();
    const roots = new Set<Node>();

    function collect(drawn: Node | null, owner: Node | undefined) {
      if (!drawn || !owner || !/^[A-Z]/.test(nameOf(owner))) return;
      for (const root of rootsOf(drawn)) roots.add(root);
    }

    function check(root: Node) {
      const attribute = root.openingElement.attributes.find(
        (each: Node) => each.name?.name === 'style'
      );

      for (const style of outcomes(attribute?.value?.expression)) {
        const isNamed = style.type === 'MemberExpression' && style.object.name === 'styles';
        const written = isNamed ? sheet.get(style.property.name) : style;
        if (written?.type !== 'ObjectExpression') continue;

        for (const property of propertiesOf(written)) {
          const name = property.key.name ?? '';
          if (!placing.test(name) || (fills && name === 'flex')) continue;

          context.report({
            node: property,
            message: `\`${name}\` on the outermost element places the component. Let its parent pass it as \`style\`.`,
          });
        }
      }
    }

    return {
      CallExpression(node: Node) {
        for (const [name, style] of sheetOf(node)) sheet.set(name, style);
      },
      ReturnStatement(node: Node) {
        collect(node.argument, enclosingFunction(node));
      },
      ArrowFunctionExpression(node: Node) {
        if (node.body.type !== 'BlockStatement') collect(node.body, node);
      },
      'Program:exit'() {
        for (const root of roots) check(root);
      },
    };
  },
};
