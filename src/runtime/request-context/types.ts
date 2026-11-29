import type { Plugin } from '~entities/plugin/module';

export namespace RequestContextTypes {
  export interface Init {
    readonly app: Plugin;
    readonly server: Bun.Server<WebSocketData>;
    readonly request: Bun.BunRequest<string>;
  }

  export interface ResponseInit extends globalThis.ResponseInit {
    readonly body?: Bun.BodyInit | null;
  }

  export interface StateRegistry {}
  export type State = StateRegistry;

  export interface WebSocketRegistry {}
  export type WebSocketData = WebSocketRegistry;
}
