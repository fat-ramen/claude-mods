export type Usage = {
  contextPercent: number | null
  contextTokens: number | null
  contextWindow: number
  limits: { kind: string; percentUsed: number; resetsAt: number | null }[]
  usd: number | null
}

declare module 'claude-code' {
  interface PluginState {
    'usage-band': { usage: Usage | null; now: number; boxColumns: number }
  }
}
