import { Middleware, type MiddlewareTypes } from '~middleware/index';
import { Plugin, PluginError, PluginValidator, type PluginTypes } from '~plugin/index';
import { describe, test, expect } from 'bun:test';

function createMiddleware(overrides: Partial<MiddlewareTypes.Init> = {}): Middleware {
  return new Middleware({
    name: 'example@middleware',
    hook: 'onRequest',
    mode: 'sync',
    flow: 'pass',
    prefix: '/p',
    method: 'GET',
    handler: () => {},
    ...overrides
  } as MiddlewareTypes.Init);
}

function createInit(overrides: Partial<PluginTypes.Init> = {}): PluginTypes.Init {
  return {
    name: 'example@plugin',
    prefix: '/j',
    ...overrides
  };
}

function createPlugin(overrides: Partial<PluginTypes.Init> = {}): Plugin {
  return new Plugin(createInit(overrides));
}

function createReadyPlugin(overrides: Partial<PluginTypes.Init> = {}): Plugin {
  return createPlugin(overrides).ready();
}

describe('Plugin', () => {
  describe('new instance initialization', () => {
    test('creates a new instance', () => {
      expect(createPlugin()).toBeInstanceOf(Plugin);
    });

    test('stores name and scope as-is', () => {
      const name = 'users@plugin';
      const prefix = '/api';
      const plugin = createPlugin({ name, prefix });
      expect(plugin.name).toBe(name);
      expect(plugin.prefix).toBe(prefix);
    });

    test('starts in pending status', () => {
      expect(createPlugin().status).toBe('pending');
    });
  });

  describe('view', () => {
    test('returns name, scope, status', () => {
      const plugin = createPlugin({ name: 'users@plugin', prefix: '/self' });
      const view = plugin.view;
      expect(view.name).toBe('users@plugin');
      expect(view.prefix).toBe('/self');
      expect(view.status).toBe('pending');
    });

    test('works in any status', () => {
      const pending = createPlugin();
      const ready = createReadyPlugin();
      const failed = createPlugin();
      try {
        failed.use(createMiddleware({ name: 'a@middleware' }));
        failed.use(createMiddleware({ name: 'a@middleware' }));
      } catch {}

      expect(() => pending.view).not.toThrow();
      expect(() => ready.view).not.toThrow();
      expect(() => failed.view).not.toThrow();
    });

    test('shows mounted plugins and registered routes', () => {
      const child = createReadyPlugin({ name: 'child@plugin' });
      const plugin = createPlugin().mount(child);
      expect([...plugin.view.plugins]).toEqual([child]);
    });

    test('iterators are live (reflect post-access mutations)', () => {
      const plugin = createPlugin();
      const view = plugin.view;
      plugin.use(createMiddleware({ name: 'a@middleware' }));
      expect([...view.middlewares]).toHaveLength(1);
    });
  });

  describe('accessor getters require ready status', () => {
    test('middlewares, plugins, routes throw on pending', () => {
      const plugin = createPlugin();
      expect(() => plugin.middlewares).toThrow(PluginError);
      expect(() => plugin.plugins).toThrow(PluginError);
    });

    test('middlewares, plugins, routes throw on failed', () => {
      const plugin = createPlugin();
      try {
        plugin.use(createMiddleware({ name: 'a@middleware' }));
        plugin.use(createMiddleware({ name: 'a@middleware' }));
      } catch {}

      expect(() => plugin.middlewares).toThrow(PluginError);
      expect(() => plugin.plugins).toThrow(PluginError);
    });

    test('middlewares, plugins, routes work on ready', () => {
      const plugin = createReadyPlugin();
      expect([...plugin.middlewares]).toEqual([]);
      expect([...plugin.plugins]).toEqual([]);
    });

    test('throws PluginError with descriptive message on wrong status', () => {
      const plugin = createReadyPlugin({ name: 'users@plugin' });
      try {
        plugin.use(createMiddleware());
      } catch (error) {
        expect(error).toBeInstanceOf(PluginError);
        expect((error as Error).message).toBe(
          '"users@plugin.use()" expects status pending, got ready;'
        );
      }
    });
  });

  describe('use()', () => {
    test('registers middleware, returns this', () => {
      const m = createMiddleware({ name: 'auth@middleware' });
      const plugin = createPlugin();
      const returned = plugin.use(m);
      expect(returned).toBe(plugin);
      plugin.ready();
      expect([...plugin.middlewares]).toEqual([m]);
    });

    test('registers multiple at once, preserving order', () => {
      const m1 = createMiddleware({ name: 'a@middleware' });
      const m2 = createMiddleware({ name: 'b@middleware' });
      const plugin = createPlugin().use(m1, m2).ready();
      expect([...plugin.middlewares]).toEqual([m1, m2]);
    });

    test('duplicate name fails with PluginError', () => {
      const plugin = createPlugin();
      try {
        plugin.use(createMiddleware({ name: 'a@middleware' }));
        plugin.use(createMiddleware({ name: 'a@middleware' }));
      } catch (error) {
        expect(error).toBeInstanceOf(PluginError);
        expect((error as Error).message).toBe('"a@middleware" already registered;');
      }
      expect(plugin.status).toBe('failed');
    });

    test('invalid instance fails with PluginError', () => {
      const plugin = createPlugin();
      try {
        plugin.use({} as any);
      } catch (error) {
        expect(error).toBeInstanceOf(PluginError);
        expect((error as Error).message).toBe('Expected Middleware instance;');
      }
      expect(plugin.status).toBe('failed');
    });

    test('partial registration before failure is preserved in view', () => {
      const m = createMiddleware({ name: 'a@middleware' });
      const plugin = createPlugin();
      try {
        plugin.use(m, createMiddleware({ name: 'a@middleware' }));
      } catch {}
      expect([...plugin.view.middlewares]).toEqual([m]);
    });
  });

  describe('mount()', () => {
    test('registers plugin, returns this', () => {
      const child = createReadyPlugin({ name: 'child@plugin' });
      const plugin = createPlugin();
      const returned = plugin.mount(child);
      expect(returned).toBe(plugin);
      plugin.ready();
      expect([...plugin.plugins]).toEqual([child]);
    });

    test('mounting non-ready plugin fails with PluginError', () => {
      const pendingChild = createPlugin({ name: 'child@plugin' });
      const plugin = createPlugin();
      try {
        plugin.mount(pendingChild);
      } catch (error) {
        expect(error).toBeInstanceOf(PluginError);
        expect((error as Error).message).toBe('Cannot mount "child@plugin", it\'s pending;');
      }
      expect(plugin.status).toBe('failed');
    });

    test('duplicate name fails with PluginError', () => {
      const child1 = createReadyPlugin({ name: 'child@plugin' });
      const child2 = createReadyPlugin({ name: 'child@plugin' });
      const plugin = createPlugin();
      try {
        plugin.mount(child1);
        plugin.mount(child2);
      } catch (error) {
        expect(error).toBeInstanceOf(PluginError);
        expect((error as Error).message).toBe('"child@plugin" already registered;');
      }
      expect(plugin.status).toBe('failed');
    });

    test('invalid instance fails with PluginError', () => {
      const plugin = createPlugin();
      try {
        plugin.mount({} as any);
      } catch (error) {
        expect(error).toBeInstanceOf(PluginError);
        expect((error as Error).message).toBe('Expected Plugin instance;');
      }
      expect(plugin.status).toBe('failed');
    });
  });

  describe('ready()', () => {
    test('transitions pending → ready', () => {
      const plugin = createPlugin();
      plugin.ready();
      expect(plugin.status).toBe('ready');
    });

    test('does NOT flatten self children', () => {
      const m = createMiddleware({ name: 'a@middleware' });
      const child = createPlugin({ name: 'child@plugin', prefix: '/self' }).use(m).ready();
      const parent = createPlugin().mount(child).ready();
      expect([...parent.middlewares]).toEqual([]);
    });

    test('throws on already ready', () => {
      const plugin = createReadyPlugin();
      expect(() => plugin.ready()).toThrow(PluginError);
    });

    test('throws on failed', () => {
      const plugin = createPlugin();
      try {
        plugin.use({} as any);
      } catch {}
      expect(() => plugin.ready()).toThrow(PluginError);
    });

    test('returns this (chainable)', () => {
      const plugin = createPlugin();
      expect(plugin.ready()).toBe(plugin);
    });
  });

  describe('failed state', () => {
    test('all mutators throw after failure', () => {
      const plugin = createPlugin();
      try {
        plugin.use({} as any);
      } catch {}
      expect(() => plugin.use(createMiddleware())).toThrow(PluginError);
      expect(() => plugin.mount(createReadyPlugin())).toThrow(PluginError);
      expect(() => plugin.ready()).toThrow(PluginError);
    });

    test('maps are not cleared on failure (view preserves state)', () => {
      const m = createMiddleware({ name: 'a@middleware' });
      const plugin = createPlugin().use(m);
      try {
        plugin.use(createMiddleware({ name: 'a@middleware' }));
      } catch {}
      expect([...plugin.view.middlewares]).toEqual([m]);
    });
  });
});

describe('PluginError', () => {
  test('is an instance of Error', () => {
    expect(new PluginError()).toBeInstanceOf(Error);
  });

  test('has qualified name', () => {
    expect(new PluginError().name).toBe('PluginError');
  });

  test('preserves message', () => {
    expect(new PluginError('some message').message).toBe('some message');
  });

  test('preserves cause', () => {
    const cause = new Error('root');
    expect(new PluginError('msg', { cause }).cause).toBe(cause);
  });
});

describe('PluginValidator', () => {
  const { assertInit, assertInstance } = PluginValidator;

  describe('assertInit()', () => {
    test('accepts a valid init', () => {
      expect(() => assertInit(createInit())).not.toThrow();
    });

    test('error messages carry PLUGIN:: prefix', () => {
      expect(() => assertInit(null)).toThrow(/^PLUGIN::/);
    });

    test('rejects name postfix that has the wrong case', () => {
      const names = ['Auth@Plugin', 'auth@PLUGIN'] as any;
      for (const name of names) {
        expect(() => assertInit(createInit({ name }))).toThrow(PluginError);
      }
    });

    test('rejects non-plain-object input', () => {
      const primitives: unknown[] = ['string', 1984, 1n, true, null, undefined, Symbol('x')];
      const nonPlainObjects: object[] = [new Set(), [], Object.create(null), () => {}, class {}];
      for (const invalid of [...primitives, ...nonPlainObjects]) {
        expect(() => assertInit(invalid)).toThrow(TypeError);
      }
    });

    test('rejects init with missing required property', () => {
      const fields = ['name', 'prefix'] as const;
      for (const field of fields) {
        const init = createInit();
        delete (init as any)[field];
        expect(() => assertInit(init)).toThrow(/must have own property/);
      }
    });

    test('rejects init with invalid field format', () => {
      const cases = [{ name: 'invalid' }, { prefix: 'invalid' }] as const;
      for (const override of cases) {
        const init = { ...createInit(), ...override } as any;
        expect(() => assertInit(init)).toThrow(/Invalid format/);
      }
    });

    test('aggregates multiple violations into a single multi-line error', () => {
      const init = { ...createInit(), name: 'invalid', prefix: 'invalid' } as any;
      try {
        PluginValidator.assertInit(init);
        throw new Error('expected to throw');
      } catch (error) {
        const message = (error as Error).message;
        expect(error).toBeInstanceOf(PluginError);
        expect(message).toContain('Plugin.name');
        expect(message).toContain('Plugin.prefix');
        expect(message).toContain('\n');
      }
    });
  });

  describe('assertInstance()', () => {
    test('accepts a valid Middleware instance', () => {
      const plugin = new Plugin(createInit());
      expect(() => assertInstance(plugin)).not.toThrow();
    });

    test('rejects non-Middleware input', () => {
      const invalids: unknown[] = [null, undefined, {}, createInit(), 'x'];
      for (const invalid of invalids) {
        expect(() => assertInstance(invalid)).toThrow(/not an instance of Plugin/);
      }
    });

    test('rejects Middleware instance with invalid field', () => {
      const cases = [{ name: 'invalid' }, { prefix: 'invalid' }] as const;
      for (const override of cases) {
        const init = { ...createInit(), ...override } as any;
        const invalid = new Plugin(init);
        expect(() => assertInstance(invalid)).toThrow();
      }
    });
  });
});
