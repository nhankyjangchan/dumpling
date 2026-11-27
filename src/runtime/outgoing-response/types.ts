export namespace OutgoingResponseTypes {
  export interface Init {
    readonly status?: number;
    readonly statusText?: string;
    readonly headers?: Headers;
    readonly body?: Bun.BodyInit | null;
  }
}
