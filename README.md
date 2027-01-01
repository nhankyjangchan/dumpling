# **@nhankyjangchan/dumpling**

A small and predictable TypeScript backend web framework for Bun.

[![github repo](https://img.shields.io/badge/github-repo-blue?logo=github&style=for-the-badge)](https://github.com/nhankyjangchan/dumpling)
[![bun version](https://img.shields.io/badge/bun-%3E%3Dv1.5-yellow?logo=bun&style=for-the-badge)](https://bun.com/)
[![license](https://img.shields.io/npm/l/%40nhankyjangchan%2Fkoa-cors?style=for-the-badge&color=orange)](https://github.com/nhankyjangchan/dumpling/blob/main/LICENSE)

## ℹ️ **Warning!**

The package has not been published yet — it does not exist on NPM. You are only reading the README.md plug.

## 📦 **Installation**

```bash
$ bun add @nhankyjangchan/dumpling
```

## 🛠️ **Example**

```ts
import { Factory } from '@nhankyjangchan/dumpling';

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

const app = Factory.definePlugin({ name: 'api@plugin', prefix: '/api' })
  .use(onGreeting)
  .use(onError)
  .ready();

const routes = Factory.compileRoutes(app);

Bun.serve({
  routes
});
```

## ⚙️ **API**

[REFERENCE](./docs/api.d.ts)

## 📄 **Docs**

[DOCUMENTATION](./docs)

## 📋 **Releases**

[CHANGELOG](./CHANGELOG.md)

## 🪪 **License**

[MIT](./LICENSE)
