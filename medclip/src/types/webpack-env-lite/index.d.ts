// Minimal typing for webpack's require.context, used by the Remotion bundle to
// auto-discover method plugins in methods/<id>/index.tsx.
interface WebpackRequireContext {
  keys(): string[];
  <T = unknown>(id: string): T;
}
declare const require: NodeRequire & {
  context(dir: string, recursive: boolean, pattern: RegExp): WebpackRequireContext;
};
