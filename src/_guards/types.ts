export namespace GuardsTypes {
  export type AnyFunction = (...args: never[]) => unknown;
  export type PlainObject = Record<PropertyKey, unknown>;
}
