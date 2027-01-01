// oxfmt-ignore
import { RequestContext, RequestContextError, type RequestContextTypes } from '~request-context/index';
import { Plugin } from '~plugin/module';
import { describe, test, expect } from 'bun:test';

function createInit(overrides: Partial<RequestContextTypes.Init> = {}): RequestContextTypes.Init {
  return {
    app: new Plugin({ name: 'p@plugin', prefix: '/' }),
    request: new Request({ url: 'http://example.com' }),
    server: createServerPlug(),
    ...overrides
  } as RequestContextTypes.Init;
}

function createServerPlug() {
  return {
    port: 9090
  };
}

describe('RequestContext', () => {
  test('creates a new instance', () => {
    const rc = new RequestContext(createInit());
    expect(rc).toBeInstanceOf(RequestContext);
  });

  test('own "app" property is instance of Plugin', () => {
    const rc = new RequestContext(createInit());
    expect(rc.app).toBeInstanceOf(Plugin);
  });

  test('own "request" property is instance of Request', () => {
    const rc = new RequestContext(createInit());
    expect(rc.request).toBeInstanceOf(Request);
  });

  test('own "server" property is BunServer (plug)', () => {
    const rc = new RequestContext(createInit());
    expect(rc.server.port).toBe(9090);
  });

  test('own "shouldBuild" property by default is true', () => {
    const rc = new RequestContext(createInit());
    expect(rc.shouldBuild).toBeTrue();
  });

  test('own "caught" property by default is undefined', () => {
    const rc = new RequestContext(createInit());
    expect(rc.caught).toBeUndefined();
  });

  test('own "state" property is open plain object', () => {
    const rc = new RequestContext(createInit());
    expect(rc.state).toBeTypeOf('object');
    (rc.state as any).prop = 'str';
    expect((rc.state as any).prop).toBe('str');
  });

  test('own "state" property is open for setter', () => {
    const rc = new RequestContext(createInit());
    const state = {};
    rc.state = state;
    expect(rc.state).toBe(state);
  });

  test('some fields are read-only (getters without setters)', () => {
    const fields = ['app', 'request', 'server', 'error'] as const;
    const rc = new RequestContext(createInit());
    for (const field of fields) {
      expect(() => ((rc as any)[field] = 'new value')).toThrow(TypeError);
    }
  });

  test('build() by default returs instance of Response', () => {
    const rc = new RequestContext(createInit());
    expect(rc.build()).toBeInstanceOf(Response);
  });

  test('build() with shouldBuild is false returs undefined', () => {
    const rc = new RequestContext(createInit());
    rc.shouldBuild = false;
    expect(rc.build()).toBeUndefined();
  });

  test('is() return true on existing headers, else false', () => {
    const request: any = new Request({
      url: 'http://e.com',
      headers: { 'content-type': 'app/xml' }
    });
    const rc = new RequestContext(createInit({ request }));
    expect(rc.is('app/xml')).toBeTrue();
    expect(rc.is('app/json')).toBeFalse();
  });

  test('raise() throws RequestContextError', () => {
    const rc = new RequestContext(createInit());
    expect(() => rc.raise()).toThrow(RequestContextError);
  });

  test('raise() throws and puts error into "error" own property', () => {
    const rc = new RequestContext(createInit());
    try {
      rc.raise({ status: 400 });
    } catch {
      expect(rc.error).toBeInstanceOf(RequestContextError);
      expect(rc.error?.response.status).toBe(400);
    }
  });

  test('raise() throws RequestContextError with custom properties', () => {
    const rc = new RequestContext(createInit());
    try {
      rc.raise({ status: 400 });
    } catch (err: any) {
      expect(err).toBeInstanceOf(RequestContextError);
      expect(err.response).toBeInstanceOf(Response);
      expect(err.response.status).toBe(400);
    }
  });
});

describe('RequestContextError', () => {
  test('is an instance of Error', () => {
    expect(new RequestContextError()).toBeInstanceOf(Error);
  });

  test('has qualified name', () => {
    expect(new RequestContextError().name).toBe('RequestContextError');
  });

  test('preserves message', () => {
    expect(new RequestContextError().message).toBe('Request context error with status 500');
  });

  test('response property is instance of Response', () => {
    expect(new RequestContextError().response).toBeInstanceOf(Response);
  });
});
