import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { venomAtlasTheme } from '@/venom-atlas';
import { ColorModeContext, type ColorMode } from '@/color-mode';

function readStoredMode(): ColorMode {
  const saved = window.localStorage.getItem('vkb-theme');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function AtlasProviders({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ColorMode>(readStoredMode);

  useEffect(() => {
    window.localStorage.setItem('vkb-theme', mode);
  }, [mode]);

  const toggleMode = useCallback(() => {
    setMode((previous) => (previous === 'dark' ? 'light' : 'dark'));
  }, []);

  const value = useMemo(() => ({ mode, toggleMode }), [mode, toggleMode]);

  return (
    <Theme theme={venomAtlasTheme} mode={mode}>
      <ColorModeContext.Provider value={value}>{children}</ColorModeContext.Provider>
    </Theme>
  );
}
