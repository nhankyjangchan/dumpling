import { Shared, type SharedTypes } from '~internal/shared';
import { MiddlewareError } from './errors';
import { Middleware } from './module';

export namespace MiddlewareValidator {
  const rules: SharedTypes.ValidationRulesOf<Middleware> = [
    ['name', /^[a-z0-9_-]+@middleware$/i],
    ['hook', /^on(?:Request|Response|Error)$/],
    ['mode', /^(?:async|sync)$/],
    ['flow', /^(?:halt|pass)$/],
    ['path', /^\//],
    ['method', /^(?:GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS|ALL)$/]
  ];

  const EOL = '~/e';
  const CODE = 'MIDDLEWARE::';

  export function assertInstance(input: unknown): void {
    if (!(input instanceof Middleware)) {
      throw new MiddlewareError(CODE + 'Input is not an instance of Middleware;');
    }
    Shared.assertFunction(input.handler, CODE + '"Middleware.handler" must be a function;');
    let messages: string = '';
    for (const [prop, rule] of rules) {
      if (typeof input[prop] !== 'string' || !rule.test(input[prop])) {
        messages += CODE + `Invalid format of "Middleware.${prop}";` + EOL;
      }
    }
    if (messages.length > 0) {
      const message: string = messages.split(EOL).join('\n');
      throw new MiddlewareError(message);
    }
  }

  export function assertInit(input: unknown): void {
    if (!Shared.isPlainObject(input)) {
      throw new MiddlewareError(CODE + 'Middleware init must be a plain object;');
    }
    if (!Shared.hasOwn(input, 'handler')) {
      throw new MiddlewareError(CODE + 'Middleware must have own property "handler";');
    }
    Shared.assertFunction(input['handler'], CODE + '"Middleware.handler" must be a function;');
    let messages: string = '';
    for (const [prop, rule] of rules) {
      if (!Shared.hasOwn(input, prop)) {
        messages += CODE + `Middleware must have own property "${prop}";` + EOL;
      } else if (typeof input[prop] !== 'string' || !rule.test(input[prop])) {
        messages += CODE + `Invalid format of "Middleware.${prop}";` + EOL;
      }
    }
    if (messages.length > 0) {
      const message: string = messages.split(EOL).join('\n');
      throw new MiddlewareError(message);
    }
  }
}
