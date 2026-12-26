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
  }
});

const app = Factory.definePlugin({ name: 'api@plugin', prefix: '/api' })
  .use(onGreeting)
  .use(onError)
  .ready();

const routes = Factory.compileRoutes(app);

console.log(routes);
console.log(Factory.routeHandlerToString(routes, '/api/user', 'GET'));
