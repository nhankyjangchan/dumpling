// oxfmt-ignore
import { Middleware, MiddlewareError, MiddlewareValidator, type MiddlewareTypes } from '~middleware/index';
import { describe, test, expect } from 'bun:test';

function createInit(overrides: Partial<MiddlewareTypes.Init> = {}): MiddlewareTypes.Init {
  return {
    name: 'example@middleware',
    hook: 'onRequest',
    mode: 'sync',
    flow: 'pass',
    prefix: '/',
    method: 'GET',
    handler: () => {},
    ...overrides
  } as MiddlewareTypes.Init;
}

describe('Middleware', () => {
  test('creates a new instance', () => {
    const middleware = new Middleware(createInit());
    expect(middleware).toBeInstanceOf(Middleware);
  });

  test('stores name as-is', () => {
    const name = 'auth@middleware';
    const middleware = new Middleware(createInit({ name }));
    expect(middleware.name).toBe(name);
  });

  test('stores hooks as-is', () => {
    const hooks = ['onRequest', 'onResponse', 'onError'] as const;
    for (const hook of hooks) {
      const middleware = new Middleware(createInit({ hook }));
      expect(middleware.hook).toBe(hook);
    }
  });

  test('stores modes as-is', () => {
    const modes = ['sync', 'async'] as const;
    for (const mode of modes) {
      const middleware = new Middleware(createInit({ mode }));
      expect(middleware.mode).toBe(mode);
    }
  });

  test('stores flows as-is', () => {
    const flows = ['halt', 'pass'] as const;
    for (const flow of flows) {
      const middleware = new Middleware(createInit({ flow }));
      expect(middleware.flow).toBe(flow);
    }
  });

  test('stores prefixes as-is', () => {
    const prefixes = ['/', '/posts', '/api/user/:id'] as const;
    for (const prefix of prefixes) {
      const middleware = new Middleware(createInit({ prefix }));
      expect(middleware.prefix).toBe(prefix);
    }
  });

  test('stores method as-is', () => {
    const methods = ['ALL', 'GET', 'PUT', 'OPTIONS'] as const;
    for (const method of methods) {
      const middleware = new Middleware(createInit({ method }));
      expect(middleware.method).toBe(method);
    }
  });

  test('stores the exact handler reference', () => {
    const init = createInit({ handler: () => undefined });
    const middleware = new Middleware(init);
    expect(middleware.handler).toBe(init.handler);
  });

  test('fields are read-only (getters without setters)', () => {
    const fields = ['name', 'hook', 'mode', 'flow', 'prefix', 'method', 'handler'] as const;
    const middleware = new Middleware(createInit());
    for (const field of fields) {
      expect(() => ((middleware as any)[field] = 'new value')).toThrow(TypeError);
    }
  });
});

describe('MiddlewareError', () => {
  test('is an instance of Error', () => {
    expect(new MiddlewareError()).toBeInstanceOf(Error);
  });

  test('has qualified name', () => {
    expect(new MiddlewareError().name).toBe('MiddlewareError');
  });

  test('preserves message', () => {
    expect(new MiddlewareError('some message').message).toBe('some message');
  });

  test('preserves cause', () => {
    const cause = new Error('root');
    expect(new MiddlewareError('msg', { cause }).cause).toBe(cause);
  });
});

describe('MiddlewareValidator', () => {
  const { assertInit, assertInstance } = MiddlewareValidator;

  describe('assertInit()', () => {
    test('accepts a valid init', () => {
      expect(() => assertInit(createInit())).not.toThrow();
    });

    test('error messages carry MIDDLEWARE:: prefix', () => {
      expect(() => assertInit(null)).toThrow(/^MIDDLEWARE::/);
    });

    test('rejects name postfix that has the wrong case', () => {
      const names = ['Auth@Middleware', 'auth@MIDDLEWARE'] as any;
      for (const name of names) {
        expect(() => assertInit(createInit({ name }))).toThrow(MiddlewareError);
      }
    });

    test('rejects non-plain-object input', () => {
      const primitives: unknown[] = ['string', 1984, 1n, true, null, undefined, Symbol('x')];
      const nonPlainObjects: object[] = [new Set(), [], Object.create(null), () => {}, class {}];
      for (const invalid of [...primitives, ...nonPlainObjects]) {
        expect(() => assertInit(invalid)).toThrow(TypeError);
      }
    });

    test('rejects init without a valid handler', () => {
      const missing = createInit();
      const notFunction = createInit({ handler: 'not-a-function' as any });
      delete (missing as any).handler;
      expect(() => assertInit(missing)).toThrow(/must have own property "handler"/);
      expect(() => assertInit(notFunction)).toThrow(/must be a function/);
    });

    test('rejects init with missing required property', () => {
      const fields = ['name', 'hook', 'mode', 'flow', 'prefix', 'method'] as const;
      for (const field of fields) {
        const init = createInit();
        delete (init as any)[field];
        expect(() => assertInit(init)).toThrow(/must have own property/);
      }
    });

    test('rejects init with invalid field format', () => {
      const cases = [
        { name: 'invalid' },
        { hook: 'onInvalid' },
        { mode: 'invalid' },
        { flow: 'invalid' },
        { prefix: 'no-slash' },
        { method: 'INVALID' }
      ] as const;
      for (const override of cases) {
        const init = { ...createInit(), ...override } as any;
        expect(() => assertInit(init)).toThrow(/Invalid format/);
      }
    });

    test('aggregates multiple violations into a single multi-line error', () => {
      const init = { ...createInit(), name: 'invalid', hook: 'invalid' } as any;
      try {
        MiddlewareValidator.assertInit(init);
        throw new Error('expected to throw');
      } catch (error) {
        const message = (error as Error).message;
        expect(error).toBeInstanceOf(MiddlewareError);
        expect(message).toContain('Middleware.name');
        expect(message).toContain('Middleware.hook');
        expect(message).toContain('\n');
      }
    });
  });

  describe('assertInstance()', () => {
    test('accepts a valid Middleware instance', () => {
      const middleware = new Middleware(createInit());
      expect(() => assertInstance(middleware)).not.toThrow();
    });

    test('rejects non-Middleware input', () => {
      const invalids: unknown[] = [null, undefined, {}, createInit(), 'x'];
      for (const invalid of invalids) {
        expect(() => assertInstance(invalid)).toThrow(/not an instance of Middleware/);
      }
    });

    test('rejects Middleware instance with invalid field', () => {
      const cases = [
        { name: 'invalid' },
        { hook: 'onInvalid' },
        { mode: 'invalid' },
        { flow: 'invalid' },
        { prefix: 'no-slash' },
        { method: 'INVALID' }
      ] as const;
      for (const override of cases) {
        const init = { ...createInit(), ...override } as any;
        const invalid = new Middleware(init);
        expect(() => assertInstance(invalid)).toThrow();
      }
    });
  });
});
