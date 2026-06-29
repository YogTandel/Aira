/**
 * Minimal type declarations for @logtail/node (@logtail v0.5.x).
 * The Logtail constructor and its logging methods.
 */
declare module '@logtail/node' {
  export class Logtail {
    constructor(sourceToken: string, options?: LogtailOptions);
    info(msg: string, meta?: Record<string, unknown>): Promise<any>;
    warn(msg: string, meta?: Record<string, unknown>): Promise<any>;
    error(msg: string, meta?: Record<string, unknown>): Promise<any>;
    debug(msg: string, meta?: Record<string, unknown>): Promise<any>;
    flush(): Promise<void>;
  }
  export interface LogtailOptions {
    endpoint?: string;
  }
}
