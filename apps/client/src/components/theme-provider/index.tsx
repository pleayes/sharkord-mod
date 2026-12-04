import {
  DEFAULT_APPEARANCE_PREFS,
  type TAppIconStyle,
  type TAppearancePrefs,
  type TCustomThemeConfig,
  type TUiColorTheme,
  type TUiThemeMode
} from '@/features/server/cosmetics/types';
import {
  buildAppIconSvgDataUrl,
  buildCustomThemeCssVars,
  normalizeAppearancePrefs
} from '@/helpers/appearance-themes';
import {
  getLocalStorageItem,
  getLocalStorageItemAsJSON,
  LocalStorageKey,
  setLocalStorageItem,
  setLocalStorageItemAsJSON
} from '@/helpers/storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';

type Theme = TUiThemeMode;

type TThemeLivePreview = {
  theme?: Theme;
  colorTheme?: TUiColorTheme;
  customTheme?: TCustomThemeConfig;
};

type ThemeProviderProps = {
  children: React.ReactNode;
  defaultTheme?: Theme;
  storageKey?: LocalStorageKey;
};

type ThemeProviderState = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  colorTheme: TUiColorTheme;
  setColorTheme: (colorTheme: TUiColorTheme) => void;
  appIconStyle: TAppIconStyle;
  setAppIconStyle: (style: TAppIconStyle) => void;
  appearancePrefs: TAppearancePrefs;
  setAppearancePrefs: (prefs: TAppearancePrefs) => void;
  themePreview: TThemeLivePreview | null;
  setThemePreview: (preview: TThemeLivePreview | null) => void;
};

const initialState: ThemeProviderState = {
  theme: 'dark',
  setTheme: () => null,
  colorTheme: 'default',
  setColorTheme: () => null,
  appIconStyle: 'default',
  setAppIconStyle: () => null,
  appearancePrefs: DEFAULT_APPEARANCE_PREFS,
  setAppearancePrefs: () => null,
  themePreview: null,
  setThemePreview: () => null
};

const ThemeProviderContext = createContext<ThemeProviderState>(initialState);

const DEFAULT_FAVICON_HREF = '/favicon.ico';

function ThemeProvider({
  children,
  defaultTheme = 'dark',
  storageKey = LocalStorageKey.VITE_UI_THEME,
  ...props
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(
    () => (getLocalStorageItem(storageKey) as Theme) || defaultTheme
  );
  const [colorTheme, setColorThemeState] = useState<TUiColorTheme>(
    () =>
      (getLocalStorageItem(LocalStorageKey.UI_COLOR_THEME) as TUiColorTheme) ||
      'default'
  );
  const [appIconStyle, setAppIconStyleState] = useState<TAppIconStyle>(
    () =>
      (getLocalStorageItem(LocalStorageKey.APP_ICON_STYLE) as TAppIconStyle) ||
      'default'
  );
  const [appearancePrefs, setAppearancePrefsState] = useState<TAppearancePrefs>(
    () =>
      normalizeAppearancePrefs(
        getLocalStorageItemAsJSON<Partial<TAppearancePrefs>>(
          LocalStorageKey.APPEARANCE_PREFS
        )
      )
  );
  const [themePreview, setThemePreviewState] =
    useState<TThemeLivePreview | null>(null);

  const effectiveTheme = themePreview?.theme ?? theme;
  const effectiveColorTheme = themePreview?.colorTheme ?? colorTheme;
  const effectiveCustomTheme =
    themePreview?.customTheme ?? appearancePrefs.customTheme;

  useEffect(() => {
    const root = window.document.documentElement;

    const applyMode = () => {
      root.classList.remove('light', 'dark', 'ash', 'amoled');

      if (effectiveTheme === 'system') {
        const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
          .matches
          ? 'dark'
          : 'light';

        root.classList.add(systemTheme);
        return;
      }

      if (effectiveTheme === 'ash') {
        root.classList.add('dark', 'ash');
        return;
      }

      if (effectiveTheme === 'amoled') {
        root.classList.add('dark', 'amoled');
        return;
      }

      root.classList.add(effectiveTheme);
    };

    applyMode();

    if (effectiveTheme !== 'system') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => applyMode();

    mediaQuery.addEventListener('change', listener);

    return () => mediaQuery.removeEventListener('change', listener);
  }, [effectiveTheme]);

  useEffect(() => {
    const root = window.document.documentElement;

    if (effectiveColorTheme === 'default') {
      delete root.dataset.colorTheme;
    } else {
      root.dataset.colorTheme = effectiveColorTheme;
    }

    if (effectiveColorTheme === 'custom') {
      const vars = buildCustomThemeCssVars(effectiveCustomTheme);

      root.style.setProperty('--custom-theme-primary', vars.primary);
      root.style.setProperty(
        '--custom-theme-primary-foreground',
        vars.primaryForeground
      );
      root.style.setProperty('--custom-theme-ring', vars.ring);
      root.style.setProperty('--custom-theme-gradient', vars.surfaceGradient);
    } else {
      root.style.removeProperty('--custom-theme-primary');
      root.style.removeProperty('--custom-theme-primary-foreground');
      root.style.removeProperty('--custom-theme-ring');
      root.style.removeProperty('--custom-theme-gradient');
    }
  }, [effectiveColorTheme, effectiveCustomTheme]);

  useEffect(() => {
    const root = window.document.documentElement;

    root.dataset.messageDensity = appearancePrefs.messageDensity;
    root.style.setProperty(
      '--message-font-size',
      `${appearancePrefs.messageFontSize}px`
    );
    root.style.setProperty(
      '--message-group-spacing',
      `${appearancePrefs.messageGroupSpacing}px`
    );
  }, [appearancePrefs]);

  useEffect(() => {
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');

    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }

    if (appearancePrefs.customAppIcon) {
      const mimeMatch = appearancePrefs.customAppIcon.match(
        /^data:(image\/[^;]+);base64,/
      );

      if (mimeMatch?.[1]) {
        link.type = mimeMatch[1];
      } else {
        link.removeAttribute('type');
      }

      link.href = appearancePrefs.customAppIcon;
      return;
    }

    if (appIconStyle === 'default') {
      link.type = 'image/x-icon';
      link.href = DEFAULT_FAVICON_HREF;
      return;
    }

    link.type = 'image/svg+xml';
    link.href = buildAppIconSvgDataUrl(appIconStyle);
  }, [appearancePrefs.customAppIcon, appIconStyle]);

  const setTheme = useCallback(
    (nextTheme: Theme) => {
      setLocalStorageItem(storageKey, nextTheme);
      setThemeState(nextTheme);
    },
    [storageKey]
  );

  const setColorTheme = useCallback((nextColorTheme: TUiColorTheme) => {
    setLocalStorageItem(LocalStorageKey.UI_COLOR_THEME, nextColorTheme);
    setColorThemeState(nextColorTheme);
  }, []);

  const setAppIconStyle = useCallback((nextStyle: TAppIconStyle) => {
    setLocalStorageItem(LocalStorageKey.APP_ICON_STYLE, nextStyle);
    setAppIconStyleState(nextStyle);
  }, []);

  const setAppearancePrefs = useCallback((nextPrefs: TAppearancePrefs) => {
    const normalized = normalizeAppearancePrefs(nextPrefs);

    setLocalStorageItemAsJSON(LocalStorageKey.APPEARANCE_PREFS, normalized);
    setAppearancePrefsState(normalized);
  }, []);

  const setThemePreview = useCallback(
    (nextPreview: TThemeLivePreview | null) => {
      setThemePreviewState(nextPreview);
    },
    []
  );

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      colorTheme,
      setColorTheme,
      appIconStyle,
      setAppIconStyle,
      appearancePrefs,
      setAppearancePrefs,
      themePreview,
      setThemePreview
    }),
    [
      appIconStyle,
      appearancePrefs,
      colorTheme,
      setAppIconStyle,
      setAppearancePrefs,
      setColorTheme,
      setTheme,
      setThemePreview,
      theme,
      themePreview
    ]
  );

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  );
}

const useTheme = () => useContext(ThemeProviderContext);

export { ThemeProvider, useTheme };
export type { Theme, TThemeLivePreview };
