import type { GuardsTypes } from './types';

export namespace Guards {
  export function assertFunction(
    input: unknown,
    message: string
  ): asserts input is GuardsTypes.AnyFunction {
    if (typeof input === 'function') {
      return;
    }
    throw new TypeError(message);
  }

  export function assertPlainObject(
    input: unknown,
    message: string
  ): asserts input is GuardsTypes.PlainObject {
    if (isPlainObject(input)) {
      return;
    }
    throw new TypeError(message);
  }

  export function isPlainObject(input: unknown): input is GuardsTypes.PlainObject {
    return (
      input !== null
      && typeof input === 'object'
      && Object.getPrototypeOf(input) === Object.prototype
    );
  }

  export function hasOwn<Target extends object, Key extends PropertyKey>(
    target: Target,
    key: Key
  ): target is Target & Record<Key, unknown> {
    return Object.hasOwn(target, key);
  }
}
