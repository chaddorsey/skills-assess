// iframe-phone 1.4 ships no types. Only the parent endpoint this host uses is
// declared (lib/parent-endpoint.js).
declare module "iframe-phone" {
  export interface ParentEndpointInstance {
    post(type: string, content?: unknown): void;
    addListener(type: string, handler: (content: unknown) => void): void;
    removeListener(type: string): void;
    removeAllListeners(): void;
    disconnect(): void;
    getTargetWindow(): Window;
    readonly targetOrigin: string;
  }
  export const ParentEndpoint: new (
    target: HTMLIFrameElement | Window,
    targetOrigin: string,
    afterConnected?: () => void,
  ) => ParentEndpointInstance;
}
