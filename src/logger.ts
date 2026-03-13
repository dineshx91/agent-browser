export function makeLogger(node: string) {
  return {
    info: (msg: string, ...args: unknown[]) => console.log(`[${node}] ${msg}`, ...args),
    warn: (msg: string, ...args: unknown[]) => console.warn(`[${node}] ${msg}`, ...args),
    error: (msg: string, ...args: unknown[]) => console.error(`[${node}] ${msg}`, ...args),
  };
}
