import { Guards } from '~guards/module';
import { MiddlewareError } from './errors';
import { Middleware } from './module';
import type { UtilityTypes } from '~utility/types';
import type { MiddlewareTypes } from './types';

export namespace MiddlewareValidator {
  const rules: UtilityTypes.ValidationRulesOf<Middleware> = [
    ['name', /^[a-zA-Z0-9_-]+@middleware$/],
    ['hook', /^on(?:Request|Response|Error)$/],
    ['mode', /^(?:async|sync)$/],
    ['flow', /^(?:halt|pass)$/],
    ['prefix', /^\//],
    ['method', /^(?:GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS|ALL)$/]
  ];

  const EOL = '~/e';
  const CODE = 'MIDDLEWARE::';

  export function assertInstance(input: unknown): asserts input is Middleware {
    if (!(input instanceof Middleware)) {
      throw new TypeError(CODE + 'Input is not an instance of Middleware;');
    }
    Guards.assertFunction(input.handler, CODE + '"Middleware.handler" must be a function;');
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

  export function assertInit(input: unknown): asserts input is MiddlewareTypes.Init {
    Guards.assertPlainObject(input, CODE + 'Middleware init must be a plain object;');
    if (!Guards.hasOwn(input, 'handler')) {
      throw new TypeError(CODE + 'Middleware must have own property "handler";');
    }
    Guards.assertFunction(input.handler, CODE + '"Middleware.handler" must be a function;');
    let messages: string = '';
    for (const [prop, rule] of rules) {
      if (!Guards.hasOwn(input, prop)) {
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
