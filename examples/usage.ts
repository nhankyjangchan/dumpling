import { Factory } from '../build/index.mjs';

const onGreeting = Factory.defineMiddleware({
  name: 'onGreeting@middleware',
  hook: 'onRequest',
  mode: 'sync',
  flow: 'halt',
  prefix: '/user',
  method: 'GET',
  handler: (rc) => {
    if (rc.request.headers.get('x-hello') === 'Hi!') {
      return rc.build({ status: 200, body: 'Hi!' });
    }
    rc.raise({ status: 400, body: 'Woops!' });
  }
});

const onError = Factory.defineMiddleware({
  name: 'onError@middleware',
  hook: 'onError',
  mode: 'sync',
  flow: 'halt',
  prefix: '/user',
  method: 'GET',
  handler: (rc) => {
    if (rc.error !== undefined) {
      return rc.build(rc.error.response);
    }
    rc.shouldBuild = true;
  }
});

const onPing = Factory.defineMiddleware({
  name: 'onPing@middleware',
  hook: 'onResponse',
  mode: 'async',
  flow: 'halt',
  prefix: '/ping',
  method: 'ALL',
  handler: async (rc) => {
    return rc.build({ status: 200, body: 'Pong!' });
  }
});

const app = Factory.definePlugin({ name: 'api@plugin', prefix: '/api' })
  .use(onGreeting)
  .use(onError)
  .use(onPing)
  .ready();

const routes = Factory.compileRoutes(app);

console.log(routes, '\n');
console.log(Factory.routeHandlerToString(routes, '/api/ping'), '\n');
console.log(Factory.routeHandlerToString(routes, '/api/user', 'GET'));
