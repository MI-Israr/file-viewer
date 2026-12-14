/**
 * Type declarations for @duckdb/duckdb-wasm browser module.
 *
 * The package's exports map doesn't correctly resolve the .d.ts file
 * for the browser entry point, so we declare the minimal API surface
 * we use here.
 */

declare module "@duckdb/duckdb-wasm/dist/duckdb-browser" {
  export class AsyncDuckDB {
    constructor(logger: any, worker: Worker | null);
    instantiate(mainModulePath: string, pthreadWorkerPath?: string | null, onProgress?: (p: any) => void): Promise<void>;
    open(config?: any): Promise<void>;
    connect(): Promise<AsyncDuckDBConnection>;
    registerFileBuffer(name: string, buffer: Uint8Array): Promise<void>;
    registerFileText(name: string, text: string): Promise<void>;
    registerFileHandle(name: string, handle: any, protocol: number, directIO: boolean): Promise<void>;
    dropFile(name: string): Promise<void>;
    dropFiles(names?: string[]): Promise<void>;
    copyFileToBuffer(name: string): Promise<Uint8Array>;
    copyFileToPath(name: string, path: string): Promise<void>;
    terminate(): Promise<void>;
    reset(): Promise<void>;
  }

  export class AsyncDuckDBConnection {
    query(text: string): Promise<any>;
    close(): Promise<void>;
    prepare(text: string): Promise<any>;
    send(text: string, allowStreamResult?: boolean): Promise<any>;
    cancelSent(): boolean;
  }

  export function selectBundle(bundles: any): Promise<any>;
  export function createWorker(url: string): Promise<Worker>;
  export function getJsDelivrBundles(): any[];
  export function getPlatformFeatures(): any;
  export function isFirefox(): boolean;
  export function isSafari(): boolean;
}
