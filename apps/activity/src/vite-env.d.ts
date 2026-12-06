/// <reference types="vite/client" />

// Plan 018, unit DF1: the defaults profile's build-time value (src/defaults.ts): "off" turns the profile off when the
// URL does not say `defaults=on|off`; anything else, or unset, means on.
interface ImportMetaEnv {
  readonly VITE_HAZBOT_DEFAULTS?: string;
}
