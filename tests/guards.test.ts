import { Guards } from '~guards/module';
import { describe, test, expect } from 'bun:test';

describe('Guards.assertFunction()', () => {
  test('rejects primitives with TypeError', () => {
    const primitives: unknown[] = ['string', 1984, 1n, true, null, undefined, Symbol('x')];
    for (const input of primitives) {
      expect(() => Guards.assertFunction(input, 'msg')).toThrow(TypeError);
    }
  });

  test('rejects objects with TypeError', () => {
    const objects: unknown[] = [new Date(), {}, new Int8Array(), [], new Map()];
    for (const input of objects) {
      expect(() => Guards.assertFunction(input, 'msg')).toThrow(TypeError);
    }
  });

  test('allows functions & classes', () => {
    const funcs: unknown[] = [() => {}, class {}, function () {}];
    for (const input of funcs) {
      expect(() => Guards.assertFunction(input, 'msg')).not.toThrow();
    }
  });
});

describe('Guards.assertPlainObject()', () => {
  test('rejects primitives with TypeError', () => {
    const primitives: unknown[] = ['string', 1984, 1n, true, null, undefined, Symbol('x')];
    for (const input of primitives) {
      expect(() => Guards.assertPlainObject(input, 'msg')).toThrow(TypeError);
    }
  });

  test('rejects functions with TypeError', () => {
    const funcs: unknown[] = [() => {}, class {}, function () {}];
    for (const input of funcs) {
      expect(() => Guards.assertPlainObject(input, 'msg')).toThrow(TypeError);
    }
  });

  test('rejects non-plain-objects with TypeError', () => {
    const nonPlainObjects: object[] = [new Date(), [], Object.create(null), new Set()];
    for (const input of nonPlainObjects) {
      expect(() => Guards.assertPlainObject(input, 'msg')).toThrow(TypeError);
    }
  });

  test('allows plain objects', () => {
    const plainObjects: unknown[] = [{}, { a: 1 }, Object.create(Object.prototype)];
    for (const input of plainObjects) {
      expect(() => Guards.assertPlainObject(input, 'msg')).not.toThrow();
    }
  });
});

describe('Guards.hasOwn()', () => {
  test('rejects invalid keys with TypeError', () => {
    expect(() => Guards.hasOwn({}, Object.create(null))).toThrow(TypeError);
  });

  test('rejects null & undefined targets with TypeError', () => {
    const nullabels: any[] = [null, undefined];
    for (const input of nullabels) {
      expect(() => Guards.hasOwn(input, 'key')).toThrow(TypeError);
    }
  });

  test('works as Object.hasOwn() under normal use', () => {
    const obj = { a: 1, b: 2, [Symbol.for('x')]: 3 };
    for (const key in obj) {
      expect(Guards.hasOwn(obj, key)).toBeTrue();
    }
    expect(Guards.hasOwn(obj, Symbol.for('x'))).toBeTrue();
    expect(Guards.hasOwn(obj, 'xxx')).toBeFalse();
    expect(Guards.hasOwn(obj, 'toString')).toBeFalse();
  });
});
