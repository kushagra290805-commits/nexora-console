export const CAPABILITIES = {
  preview: false,
  git: false,
  terminal: false,
  browserUse: false,
  ai: false,
  deployment: false,
  ide: false,
} as const;

export type Capability = keyof typeof CAPABILITIES;

export const hasCapability = (cap: Capability): boolean => {
  return CAPABILITIES[cap];
};
