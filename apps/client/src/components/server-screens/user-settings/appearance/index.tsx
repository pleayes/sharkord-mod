import { useTheme } from '@/components/theme-provider';
import { setConvertAsciiEmoji } from '@/features/app/actions';
import { useConvertAsciiEmoji } from '@/features/app/hooks';
import { setUserCosmetics } from '@/features/server/cosmetics/actions';
import { useOwnUserCosmetics } from '@/features/server/cosmetics/hooks';
import type {
  TAppearancePrefs,
  TCustomThemeConfig,
  TUiColorTheme,
  TUiThemeMode,
  TUserCosmetics
} from '@/features/server/cosmetics/types';
import { useOwnUserId } from '@/features/server/users/hooks';
import {
  buildCustomThemeGradient,
  COLOR_THEME_CATALOG,
  getColorThemePreset,
  processAppIconFileToDataUrl
} from '@/helpers/appearance-themes';
import { getTRPCClient } from '@/lib/trpc';
import { cn } from '@/lib/utils';
import { getTrpcError } from '@sharkord/shared';
import { Button, Group, SettingsSection, Switch } from '@sharkord/ui';
import {
  Check,
  Laptop,
  MessageSquare,
  Palette,
  Radio,
  Search,
  Sparkles,
  Trash2,
  Type,
  Upload
} from 'lucide-react';
import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent
} from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { CustomThemeEditor } from './custom-theme-editor';

type TAppearanceUpdatePatch = Partial<
  Pick<
    TUserCosmetics,
    | 'uiThemeMode'
    | 'uiColorTheme'
    | 'syncThemeToProfile'
    | 'appIconStyle'
    | 'profileGradientStart'
    | 'profileGradientEnd'
    | 'profileBorderGlow'
  >
> & {
  appearancePrefs?: Partial<TAppearancePrefs>;
};

const DEFAULT_THEME_SWATCHES: {
  id: Exclude<TUiThemeMode, 'system'>;
  labelKey: string;
  descKey: string;
  circleClass: string;
}[] = [
  {
    id: 'light',
    labelKey: 'appearanceModeLight',
    descKey: 'appearanceModeLightDesc',
    circleClass: 'bg-zinc-100 border-2 border-zinc-300'
  },
  {
    id: 'ash',
    labelKey: 'appearanceModeAsh',
    descKey: 'appearanceModeAshDesc',
    circleClass: 'bg-[#313338] border-2 border-zinc-500/70'
  },
  {
    id: 'dark',
    labelKey: 'appearanceModeDark',
    descKey: 'appearanceModeDarkDesc',
    circleClass: 'bg-[#18181b] border-2 border-zinc-700'
  },
  {
    id: 'amoled',
    labelKey: 'appearanceModeAmoled',
    descKey: 'appearanceModeAmoledDesc',
    circleClass: 'bg-black border-2 border-white/25'
  }
];

const Appearance = memo(() => {
  const { t } = useTranslation('settings');
  const ownUserId = useOwnUserId();
  const ownCosmetics = useOwnUserCosmetics();
  const convertAsciiEmoji = useConvertAsciiEmoji();
  const {
    theme,
    setTheme,
    colorTheme,
    setColorTheme,
    setAppIconStyle,
    appearancePrefs,
    setAppearancePrefs
  } = useTheme();

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPatchRef = useRef<TAppearanceUpdatePatch>({});
  const latestCosmeticsRef = useRef(ownCosmetics);
  const iconInputRef = useRef<HTMLInputElement | null>(null);
  const [isUpdatingIcon, setIsUpdatingIcon] = useState(false);
  const [isCustomEditorOpen, setIsCustomEditorOpen] = useState(false);

  latestCosmeticsRef.current = ownCosmetics;

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const flushServerPatch = useCallback(async () => {
    if (ownUserId === undefined) return;

    const patch = pendingPatchRef.current;

    pendingPatchRef.current = {};

    if (Object.keys(patch).length === 0) return;

    try {
      const trpc = getTRPCClient();
      const saved = await trpc.cosmetics.updateProfileExtras.mutate(patch);

      setUserCosmetics(ownUserId, saved);
    } catch (error) {
      toast.error(getTrpcError(error, t('cosmeticsFailedSave')));
    }
  }, [ownUserId, t]);

  const applyPatch = useCallback(
    (patch: TAppearanceUpdatePatch, immediate = true) => {
      if (patch.uiThemeMode) {
        setTheme(patch.uiThemeMode);
      }

      if (patch.uiColorTheme) {
        setColorTheme(patch.uiColorTheme);
      }

      if (patch.appIconStyle) {
        setAppIconStyle(patch.appIconStyle);
      }

      if (patch.appearancePrefs) {
        setAppearancePrefs({
          ...appearancePrefs,
          ...patch.appearancePrefs
        });
      }

      if (ownUserId !== undefined) {
        const current = latestCosmeticsRef.current;

        setUserCosmetics(ownUserId, {
          ...current,
          ...patch,
          appearancePrefs: patch.appearancePrefs
            ? { ...current.appearancePrefs, ...patch.appearancePrefs }
            : current.appearancePrefs
        });
      }

      pendingPatchRef.current = {
        ...pendingPatchRef.current,
        ...patch,
        appearancePrefs:
          patch.appearancePrefs || pendingPatchRef.current.appearancePrefs
            ? {
                ...pendingPatchRef.current.appearancePrefs,
                ...patch.appearancePrefs
              }
            : undefined
      };

      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }

      if (immediate) {
        void flushServerPatch();
        return;
      }

      debounceRef.current = setTimeout(() => {
        debounceRef.current = null;
        void flushServerPatch();
      }, 200);
    },
    [
      appearancePrefs,
      flushServerPatch,
      ownUserId,
      setAppIconStyle,
      setAppearancePrefs,
      setColorTheme,
      setTheme
    ]
  );

  const handleSelectBaseTheme = useCallback(
    (nextMode: TUiThemeMode) => {
      if (!appearancePrefs.syncTheme) {
        setTheme(nextMode);
        return;
      }

      applyPatch({ uiThemeMode: nextMode }, true);
    },
    [appearancePrefs.syncTheme, applyPatch, setTheme]
  );

  const handleSelectColorTheme = useCallback(
    (nextColorTheme: TUiColorTheme) => {
      const preset = getColorThemePreset(nextColorTheme);
      const patch: TAppearanceUpdatePatch = {};

      if (appearancePrefs.syncTheme) {
        patch.uiColorTheme = nextColorTheme;
      } else {
        setColorTheme(nextColorTheme);
      }

      if (ownCosmetics.syncThemeToProfile) {
        patch.profileGradientStart = preset.profileGradientStart;
        patch.profileGradientEnd = preset.profileGradientEnd;
        patch.profileBorderGlow = preset.profileBorderGlow;
      }

      if (Object.keys(patch).length > 0) {
        applyPatch(patch, true);
      }
    },
    [
      appearancePrefs.syncTheme,
      applyPatch,
      ownCosmetics.syncThemeToProfile,
      setColorTheme
    ]
  );

  const handleToggleSyncTheme = useCallback(
    (checked: boolean) => {
      const patch: TAppearanceUpdatePatch = {
        appearancePrefs: { syncTheme: checked }
      };

      if (checked) {
        patch.uiThemeMode = theme;
        patch.uiColorTheme = colorTheme;
      }

      applyPatch(patch, true);
    },
    [applyPatch, colorTheme, theme]
  );

  const handleToggleSyncProfile = useCallback(
    (checked: boolean) => {
      const patch: TAppearanceUpdatePatch = {
        syncThemeToProfile: checked
      };

      if (checked) {
        if (colorTheme === 'custom') {
          const customColors = appearancePrefs.customTheme.colors;

          patch.profileGradientStart = customColors[0] ?? '#5865f2';
          patch.profileGradientEnd =
            customColors[customColors.length - 1] ?? '#8b5cf6';
          patch.profileBorderGlow = customColors[0] ?? '#5865f2';
        } else {
          const preset = getColorThemePreset(colorTheme);

          patch.profileGradientStart = preset.profileGradientStart;
          patch.profileGradientEnd = preset.profileGradientEnd;
          patch.profileBorderGlow = preset.profileBorderGlow;
        }
      }

      applyPatch(patch, true);
    },
    [appearancePrefs.customTheme.colors, applyPatch, colorTheme]
  );

  const handleApplyCustomTheme = useCallback(
    (nextCustomTheme: TCustomThemeConfig) => {
      const patch: TAppearanceUpdatePatch = {
        appearancePrefs: { customTheme: nextCustomTheme }
      };

      if (appearancePrefs.syncTheme) {
        patch.uiColorTheme = 'custom';
        patch.uiThemeMode = nextCustomTheme.base;
      } else {
        setColorTheme('custom');
        setTheme(nextCustomTheme.base);
      }

      if (ownCosmetics.syncThemeToProfile) {
        patch.profileGradientStart = nextCustomTheme.colors[0] ?? '#5865f2';
        patch.profileGradientEnd =
          nextCustomTheme.colors[nextCustomTheme.colors.length - 1] ??
          '#8b5cf6';
        patch.profileBorderGlow = nextCustomTheme.colors[0] ?? '#5865f2';
      }

      applyPatch(patch, true);
      setIsCustomEditorOpen(false);
      toast.success(t('appearanceCustomApplied'));
    },
    [
      appearancePrefs.syncTheme,
      applyPatch,
      ownCosmetics.syncThemeToProfile,
      setColorTheme,
      setTheme,
      t
    ]
  );

  const handlePrefsChange = useCallback(
    (prefsPatch: Partial<TAppearancePrefs>, immediate = true) => {
      applyPatch({ appearancePrefs: prefsPatch }, immediate);
    },
    [applyPatch]
  );

  const handleUploadAppIcon = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];

      event.target.value = '';

      if (!file) return;

      setIsUpdatingIcon(true);

      try {
        const customAppIcon = await processAppIconFileToDataUrl(file);

        applyPatch(
          {
            appIconStyle: 'default',
            appearancePrefs: { customAppIcon }
          },
          true
        );
        toast.success(t('appearanceAppIconUploaded'));
      } catch {
        toast.error(t('appearanceAppIconInvalid'));
      } finally {
        setIsUpdatingIcon(false);
      }
    },
    [applyPatch, t]
  );

  const handleRemoveAppIcon = useCallback(() => {
    applyPatch(
      {
        appIconStyle: 'default',
        appearancePrefs: { customAppIcon: null }
      },
      true
    );
    toast.success(t('appearanceAppIconRemoved'));
  }, [applyPatch, t]);

  return (
    <SettingsSection
      title={t('appearanceTitle')}
      description={t('appearanceDesc')}
    >
      <div className="space-y-5">
        {/* Theme (Discord structure: Default themes + Match device) */}
        <div className="rounded-xl border border-border/70 bg-card/75 p-4 space-y-4">
          <div className="flex items-center gap-2">
            <Laptop className="h-4 w-4 text-primary" />
            <div>
              <h4 className="text-sm font-semibold text-foreground">
                {t('appearanceThemeTitle')}
              </h4>
              <p className="text-xs text-muted-foreground">
                {t('appearanceBaseThemeDesc')}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t('appearanceDefaultThemesLabel')}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              {/* Match device / system */}
              <button
                type="button"
                onClick={() => handleSelectBaseTheme('system')}
                className={cn(
                  'relative flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition',
                  theme === 'system'
                    ? 'border-primary bg-primary/10 ring-1 ring-primary'
                    : 'border-border/70 bg-background/40 hover:bg-accent/50'
                )}
              >
                <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-zinc-100 via-zinc-500 to-zinc-950 shadow-xs">
                  <Laptop className="h-4 w-4 text-white drop-shadow" />
                </span>
                <div className="min-w-0 pr-1">
                  <div className="text-xs font-semibold text-foreground">
                    {t('appearanceMatchDevice')}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {t('appearanceModeSystem')}
                  </div>
                </div>
                {theme === 'system' && (
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                )}
              </button>

              {/* Circular theme swatches */}
              {DEFAULT_THEME_SWATCHES.map((option) => {
                const selected = theme === option.id;

                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handleSelectBaseTheme(option.id)}
                    title={t(option.descKey)}
                    className={cn(
                      'relative flex flex-col items-center gap-1.5 rounded-xl border px-3 py-2 transition min-w-[76px]',
                      selected
                        ? 'border-primary bg-primary/10 ring-1 ring-primary'
                        : 'border-border/70 bg-background/40 hover:bg-accent/50'
                    )}
                  >
                    <span
                      className={cn(
                        'h-10 w-10 rounded-full shadow-xs',
                        option.circleClass
                      )}
                    />
                    <span className="text-[11px] font-medium text-foreground">
                      {t(option.labelKey)}
                    </span>
                    {selected && (
                      <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Color Themes + Sync Switches */}
        <div className="rounded-xl border border-border/70 bg-card/75 p-4 space-y-4">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-primary" />
            <div>
              <h4 className="text-sm font-semibold text-foreground">
                {t('appearanceColorThemesTitle')}
              </h4>
              <p className="text-xs text-muted-foreground">
                {t('appearanceColorThemesDesc')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            {COLOR_THEME_CATALOG.map((preset) => {
              const selected = colorTheme === preset.id;

              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectColorTheme(preset.id)}
                  className={cn(
                    'relative flex flex-col items-center gap-2 rounded-xl border p-2.5 text-center transition',
                    selected
                      ? 'border-primary bg-primary/10 ring-1 ring-primary'
                      : 'border-border/70 bg-background/40 hover:bg-accent/50'
                  )}
                >
                  <div
                    className="h-10 w-10 rounded-full border border-white/15 shadow-xs"
                    style={{ background: preset.previewGradient }}
                  />
                  <span className="w-full truncate text-[11px] font-medium text-foreground">
                    {t(preset.labelKey)}
                  </span>
                  {selected && (
                    <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  )}
                </button>
              );
            })}

            {/* Custom 3-stop theme card */}
            <button
              type="button"
              onClick={() => setIsCustomEditorOpen(true)}
              className={cn(
                'relative flex flex-col items-center gap-2 rounded-xl border p-2.5 text-center transition',
                colorTheme === 'custom'
                  ? 'border-primary bg-primary/10 ring-1 ring-primary'
                  : 'border-border/70 bg-background/40 hover:bg-accent/50'
              )}
            >
              <div
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 shadow-xs"
                style={{
                  background: buildCustomThemeGradient(
                    appearancePrefs.customTheme,
                    'preview'
                  )
                }}
              >
                <Palette className="h-4 w-4 text-white drop-shadow" />
              </div>
              <span className="w-full truncate text-[11px] font-medium text-foreground">
                {t('appearanceColorCustom')}
              </span>
              {colorTheme === 'custom' && (
                <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="h-2.5 w-2.5" />
                </span>
              )}
            </button>
          </div>

          <div className="space-y-3 border-t border-border/60 pt-3">
            <Group
              label={t('appearanceSyncThemeLabel')}
              description={t('appearanceSyncThemeDesc')}
            >
              <Switch
                checked={appearancePrefs.syncTheme}
                onCheckedChange={handleToggleSyncTheme}
              />
            </Group>

            <Group
              label={t('appearanceSyncProfileThemeLabel')}
              description={t('appearanceSyncProfileThemeDesc')}
            >
              <Switch
                checked={ownCosmetics.syncThemeToProfile}
                onCheckedChange={handleToggleSyncProfile}
              />
            </Group>
          </div>
        </div>

        {/* App Icon (Upload image / Delete custom icon) */}
        <div className="rounded-xl border border-border/70 bg-card/75 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <div>
              <h4 className="text-sm font-semibold text-foreground">
                {t('appearanceAppIconTitle')}
              </h4>
              <p className="text-xs text-muted-foreground">
                {t('appearanceAppIconDesc')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/40 p-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-card p-1.5 shadow-xs">
                <img
                  src={appearancePrefs.customAppIcon || '/favicon.ico'}
                  alt={t('appearanceAppIconTitle')}
                  className="size-full rounded-lg object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-foreground">
                  {appearancePrefs.customAppIcon
                    ? t('appearanceAppIconCustomActive')
                    : t('appearanceAppIconDefaultActive')}
                </p>
              </div>
            </div>

            <input
              ref={iconInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => void handleUploadAppIcon(event)}
            />

            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={isUpdatingIcon}
                onClick={() => iconInputRef.current?.click()}
              >
                <Upload className="mr-1.5 h-3.5 w-3.5" />
                {t('appearanceAppIconUploadBtn')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={!appearancePrefs.customAppIcon || isUpdatingIcon}
                onClick={handleRemoveAppIcon}
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                {t('appearanceAppIconDeleteBtn')}
              </Button>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="rounded-xl border border-border/70 bg-card/75 p-4 space-y-4">
          <div className="flex items-center gap-2">
            <Type className="h-4 w-4 text-primary" />
            <div>
              <h4 className="text-sm font-semibold text-foreground">
                {t('appearanceMessagesTitle')}
              </h4>
              <p className="text-xs text-muted-foreground">
                {t('appearanceMessagesDesc')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(['cozy', 'compact'] as const).map((density) => (
              <button
                key={density}
                type="button"
                onClick={() =>
                  handlePrefsChange({ messageDensity: density }, true)
                }
                className={cn(
                  'rounded-lg border px-3 py-2 text-xs font-medium transition',
                  appearancePrefs.messageDensity === density
                    ? 'border-primary bg-primary/15 text-foreground'
                    : 'border-border/70 bg-background/40 text-muted-foreground hover:text-foreground'
                )}
              >
                {t(
                  density === 'cozy'
                    ? 'appearanceDensityCozy'
                    : 'appearanceDensityCompact'
                )}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs">
              <div className="flex justify-between text-muted-foreground">
                <span>{t('appearanceFontSizeLabel')}</span>
                <span className="font-mono text-foreground">
                  {appearancePrefs.messageFontSize}px
                </span>
              </div>
              <input
                type="range"
                min={12}
                max={20}
                value={appearancePrefs.messageFontSize}
                onChange={(e) =>
                  handlePrefsChange(
                    { messageFontSize: Number(e.target.value) },
                    false
                  )
                }
                className="w-full accent-primary cursor-pointer"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <div className="flex justify-between text-muted-foreground">
                <span>{t('appearanceGroupSpacingLabel')}</span>
                <span className="font-mono text-foreground">
                  {appearancePrefs.messageGroupSpacing}px
                </span>
              </div>
              <input
                type="range"
                min={8}
                max={24}
                value={appearancePrefs.messageGroupSpacing}
                onChange={(e) =>
                  handlePrefsChange(
                    { messageGroupSpacing: Number(e.target.value) },
                    false
                  )
                }
                className="w-full accent-primary cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Chat Box */}
        <div className="rounded-xl border border-border/70 bg-card/75 p-4 space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-primary" />
            <div>
              <h4 className="text-sm font-semibold text-foreground">
                {t('appearanceChatBoxTitle')}
              </h4>
              <p className="text-xs text-muted-foreground">
                {t('appearanceChatBoxDesc')}
              </p>
            </div>
          </div>

          <Group
            label={t('appearanceFormattingPreviewLabel')}
            description={t('appearanceFormattingPreviewDesc')}
          >
            <Switch
              checked={appearancePrefs.showFormattingPreview}
              onCheckedChange={(checked) =>
                handlePrefsChange({ showFormattingPreview: checked }, true)
              }
            />
          </Group>

          <Group
            label={t('convertAsciiEmojiLabel')}
            description={t('convertAsciiEmojiDesc')}
          >
            <Switch
              checked={convertAsciiEmoji}
              onCheckedChange={setConvertAsciiEmoji}
            />
          </Group>

          <Group
            label={t('appearanceShowSendButtonLabel')}
            description={t('appearanceShowSendButtonDesc')}
          >
            <Switch
              checked={appearancePrefs.showSendButton}
              onCheckedChange={(checked) =>
                handlePrefsChange({ showSendButton: checked }, true)
              }
            />
          </Group>
        </div>

        {/* Search */}
        <div className="rounded-xl border border-border/70 bg-card/75 p-4 space-y-4">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-primary" />
            <div>
              <h4 className="text-sm font-semibold text-foreground">
                {t('appearanceSearchTitle')}
              </h4>
              <p className="text-xs text-muted-foreground">
                {t('appearanceSearchDesc')}
              </p>
            </div>
          </div>

          <Group
            label={t('appearanceSearchShortcutLabel')}
            description={t('appearanceSearchShortcutDesc')}
          >
            <Switch
              checked={appearancePrefs.searchShortcutHint}
              onCheckedChange={(checked) =>
                handlePrefsChange({ searchShortcutHint: checked }, true)
              }
            />
          </Group>

          <Group
            label={t('appearanceSearchIncludeThreadsLabel')}
            description={t('appearanceSearchIncludeThreadsDesc')}
          >
            <Switch
              checked={appearancePrefs.searchIncludeThreads}
              onCheckedChange={(checked) =>
                handlePrefsChange({ searchIncludeThreads: checked }, true)
              }
            />
          </Group>
        </div>

        {/* Streamer Mode */}
        <div className="rounded-xl border border-border/70 bg-card/75 p-4 space-y-4">
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-violet-400" />
            <div>
              <h4 className="text-sm font-semibold text-foreground">
                {t('appearanceStreamerTitle')}
              </h4>
              <p className="text-xs text-muted-foreground">
                {t('appearanceStreamerDesc')}
              </p>
            </div>
          </div>

          <Group
            label={t('appearanceStreamerEnabledLabel')}
            description={t('appearanceStreamerEnabledDesc')}
          >
            <Switch
              checked={appearancePrefs.streamerModeEnabled}
              onCheckedChange={(checked) =>
                handlePrefsChange({ streamerModeEnabled: checked }, true)
              }
            />
          </Group>

          <Group
            label={t('appearanceStreamerHideSensitiveLabel')}
            description={t('appearanceStreamerHideSensitiveDesc')}
          >
            <Switch
              checked={appearancePrefs.streamerModeHideInvites}
              onCheckedChange={(checked) =>
                handlePrefsChange({ streamerModeHideInvites: checked }, true)
              }
            />
          </Group>

          <Group
            label={t('appearanceStreamerMuteSoundsLabel')}
            description={t('appearanceStreamerMuteSoundsDesc')}
          >
            <Switch
              checked={appearancePrefs.streamerModeDisableSounds}
              onCheckedChange={(checked) =>
                handlePrefsChange({ streamerModeDisableSounds: checked }, true)
              }
            />
          </Group>
        </div>
      </div>

      {isCustomEditorOpen && (
        <CustomThemeEditor
          initialTheme={appearancePrefs.customTheme}
          onApply={handleApplyCustomTheme}
          onCancel={() => setIsCustomEditorOpen(false)}
        />
      )}
    </SettingsSection>
  );
});

Appearance.displayName = 'Appearance';

export { Appearance };
