import { Shared, type SharedTypes } from '~internal/shared';
import { PluginError } from './errors';
import { Plugin } from './module';

export namespace PluginValidator {
  const rules: SharedTypes.ValidationRulesOf<Plugin> = [
    ['name', /^[a-z0-9_-]+@plugin$/i],
    ['scope', /^(?:self|global)$/]
  ];

  const EOL = '~/e';
  const CODE = 'PLUGIN::';

  export function assertInstance(input: unknown): void {
    if (!(input instanceof Plugin)) {
      throw new PluginError(CODE + 'Input is not an instance of Plugin;');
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

  export function assertInit(input: unknown): void {
    if (!Shared.isPlainObject(input)) {
      throw new PluginError(CODE + 'Plugin init must be a plain object;');
    }
    let messages: string = '';
    for (const [prop, rule] of rules) {
      if (!Shared.hasOwn(input, prop)) {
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
