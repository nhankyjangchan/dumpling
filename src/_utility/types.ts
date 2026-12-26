import type { GuardsTypes } from '~guards/types';

export namespace UtilityTypes {
  export type MaybeResponse = Response | undefined;
  export type ValidationRulesOf<Entity> = [keyof Entity, RegExp][];

  export type MembersOf<Instance> = {
    [Member in keyof Instance & string]: Instance[Member] extends GuardsTypes.AnyFunction
      ? `${Member}()`
      : Member;
  }[keyof Instance & string];
}
