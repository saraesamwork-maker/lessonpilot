declare module 'mammoth/mammoth.browser' {
  export function extractRawText(input: { arrayBuffer: ArrayBuffer }): Promise<{ value: string; messages: unknown[] }>;
}
declare module '*.jpg' { const src: string; export default src; }
declare module '*.png' { const src: string; export default src; }
