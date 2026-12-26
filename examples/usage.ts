import { Factory, RequestContextError } from '../build/index.mjs';

const m1 = Factory.defineMiddleware({
  name: 'say_hi@middleware',
  hook: 'onRequest',
  mode: 'async',
  flow: 'halt',
  prefix: '/user',
  method: 'GET',
  handler: async (rc) => {
    if (rc.request.headers.get('x-hello') !== 'Hi!') {
      return rc.build({ status: 200, body: 'Hi!' });
    }
    rc.raise({ status: 444, body: 'Woops!' });
  }
});

const m2 = Factory.defineMiddleware({
  name: 'on_error@middleware',
  hook: 'onError',
  mode: 'sync',
  flow: 'halt',
  prefix: '/user',
  method: 'GET',
  handler: (rc) => {
    if (rc.caught instanceof RequestContextError) {
      return rc.build(rc.caught.response);
    }
  }
});

const p1 = Factory.definePlugin({
  name: 'p1@plugin',
  prefix: '/api'
})
  .use(m1, m2)
  .ready();

const r1 = Factory.compileRoutes(p1);

console.log(r1, r1['/api/user']['GET'].toString());
