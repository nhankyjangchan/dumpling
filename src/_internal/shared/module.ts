import type { SharedTypes } from './types';

export namespace Shared {
  export function assertFunction(input: unknown, message: string): void {
    if (typeof input === 'function') {
      return;
    }
    throw new TypeError(message);
  }

  export function isPlainObject(input: unknown): input is SharedTypes.PlainObject {
    return (
      input !== null
      && typeof input === 'object'
      && Object.getPrototypeOf(input) === Object.prototype
    );
  }

  export function hasOwn<Target extends object, Key extends PropertyKey>(
    target: Target,
    key: PropertyKey
  ): target is Target & Record<Key, unknown> {
    return Object.hasOwn(target, key);
  }
}
