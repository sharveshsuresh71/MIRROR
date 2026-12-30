export type Section =
  | 'home'
  | 'capture'
  | 'twin'
  | 'physics'
  | 'scenario'
  | 'environment'
  | 'ai'
  | 'analytics'
  | 'history'
  | 'settings';

export const SECTIONS: { id: Section; label: string; implemented: boolean }[] = [
  { id: 'home', label: 'Home', implemented: true },
  { id: 'capture', label: 'Capture', implemented: false },
  { id: 'twin', label: 'Twin Studio', implemented: true },
  { id: 'physics', label: 'Physics Lab', implemented: true },
  { id: 'scenario', label: 'Scenario Lab', implemented: false },
  { id: 'environment', label: 'Environment Lab', implemented: false },
  { id: 'ai', label: 'AI Engineer', implemented: false },
  { id: 'analytics', label: 'Analytics', implemented: false },
  { id: 'history', label: 'History', implemented: false },
  { id: 'settings', label: 'Settings', implemented: false },
];
