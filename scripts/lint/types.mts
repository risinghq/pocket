/** A node of the syntax tree. Its other fields depend on its `type`. */
// oxlint-disable-next-line typescript/no-explicit-any
export type Node = { type: string; parent?: Node } & Record<string, any>;

export type Context = {
  filename: string;
  options: readonly unknown[];
  report: (problem: { node: Node; message: string }) => void;
};
