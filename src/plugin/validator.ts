import { Guards } from '~guards/module';
import { PluginError } from './errors';
import { Plugin } from './module';
import type { UtilityTypes } from '~utility/types';
import type { PluginTypes } from './types';

export namespace PluginValidator {
  const rules: UtilityTypes.ValidationRulesOf<Plugin> = [
    ['name', /^[a-zA-Z0-9_-]+@plugin$/],
    ['prefix', /^\//]
  ];

  const EOL = '~/e';
  const CODE = 'PLUGIN::';

  export function assertInstance(input: unknown): asserts input is Plugin {
    if (!(input instanceof Plugin)) {
      throw new TypeError(CODE + 'Input is not an instance of Plugin;');
    }
    let messages: string = '';
    for (const [prop, rule] of rules) {
      if (typeof input[prop] !== 'string' || !rule.test(input[prop])) {
        messages += CODE + `Invalid format of "Plugin.${prop}";` + EOL;
      }
    }
    if (messages.length > 0) {
      const message: string = messages.split(EOL).join('\n');
      throw new PluginError(message);
    }
  }

  export function assertInit(input: unknown): asserts input is PluginTypes.Init {
    Guards.assertPlainObject(input, CODE + 'Plugin init must be a plain object;');
    let messages: string = '';
    for (const [prop, rule] of rules) {
      if (!Guards.hasOwn(input, prop)) {
        messages += CODE + `Plugin must have own property "${prop}";` + EOL;
      } else if (typeof input[prop] !== 'string' || !rule.test(input[prop])) {
        messages += CODE + `Invalid format of "Plugin.${prop}";` + EOL;
      }
    }
    if (messages.length > 0) {
      const message: string = messages.split(EOL).join('\n');
      throw new PluginError(message);
    }
  }
}
