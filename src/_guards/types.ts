export namespace GuardsTypes {
  export type AnyConstructor = new (...args: never[]) => unknown;
  export type AnyFunction = (...args: never[]) => unknown;
  export type PlainObject = Record<PropertyKey, unknown>;
}
