import { useOwnUserCosmetics } from '@/features/server/cosmetics/hooks';
import { useOwnUserId } from '@/features/server/users/hooks';
import { memo, useEffect } from 'react';
import { useTheme } from './index';

const AppearanceSyncController = memo(() => {
  const ownUserId = useOwnUserId();
  const ownCosmetics = useOwnUserCosmetics();
  const { setTheme, setColorTheme, setAppIconStyle, setAppearancePrefs } =
    useTheme();

  useEffect(() => {
    if (ownUserId === undefined) return;

    setAppearancePrefs(ownCosmetics.appearancePrefs);
    setAppIconStyle(ownCosmetics.appIconStyle);

    if (ownCosmetics.appearancePrefs.syncTheme) {
      setTheme(ownCosmetics.uiThemeMode);
      setColorTheme(ownCosmetics.uiColorTheme);
    }
  }, [
    ownCosmetics.appIconStyle,
    ownCosmetics.appearancePrefs,
    ownCosmetics.uiColorTheme,
    ownCosmetics.uiThemeMode,
    ownUserId,
    setAppIconStyle,
    setAppearancePrefs,
    setColorTheme,
    setTheme
  ]);

  return null;
});

AppearanceSyncController.displayName = 'AppearanceSyncController';

export { AppearanceSyncController };
