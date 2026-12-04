import { useTheme } from '@/components/theme-provider';
import {
  DEFAULT_CUSTOM_THEME,
  type TCustomThemeBase,
  type TCustomThemeConfig
} from '@/features/server/cosmetics/types';
import {
  buildCustomThemeGradient,
  generateHarmonicCustomTheme,
  normalizeCustomTheme
} from '@/helpers/appearance-themes';
import { cn } from '@/lib/utils';
import { Button, Input } from '@sharkord/ui';
import {
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  X
} from 'lucide-react';
import { memo, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

type TCustomThemeEditorProps = {
  initialTheme: TCustomThemeConfig;
  onApply: (config: TCustomThemeConfig) => void;
  onCancel: () => void;
};

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

const CustomThemeEditor = memo(
  ({ initialTheme, onApply, onCancel }: TCustomThemeEditorProps) => {
    const { t } = useTranslation('settings');
    const { setThemePreview } = useTheme();
    const [draft, setDraft] = useState<TCustomThemeConfig>(() =>
      normalizeCustomTheme(initialTheme)
    );
    const [selectedStopIndex, setSelectedStopIndex] = useState(0);
    const [hexInput, setHexInput] = useState(
      () => normalizeCustomTheme(initialTheme).colors[0] ?? '#5865f2'
    );

    const activeColor =
      draft.colors[selectedStopIndex] ??
      draft.colors[0] ??
      DEFAULT_CUSTOM_THEME.colors[0]!;

    useEffect(() => {
      setThemePreview({
        theme: draft.base,
        colorTheme: 'custom',
        customTheme: draft
      });
    }, [draft, setThemePreview]);

    useEffect(() => {
      return () => {
        setThemePreview(null);
      };
    }, [setThemePreview]);

    const handleSelectStop = useCallback(
      (index: number) => {
        const clampedIndex = Math.max(
          0,
          Math.min(draft.colors.length - 1, index)
        );
        setSelectedStopIndex(clampedIndex);
        setHexInput(draft.colors[clampedIndex] ?? '#5865f2');
      },
      [draft.colors]
    );

    const updateStopColor = useCallback(
      (index: number, nextHex: string) => {
        if (!HEX_COLOR_REGEX.test(nextHex)) return;

        setDraft((prev) => {
          const nextColors = [...prev.colors];
          nextColors[index] = nextHex.toLowerCase();

          return {
            ...prev,
            colors: nextColors
          };
        });
      },
      []
    );

    const handleColorPickerChange = useCallback(
      (nextHex: string) => {
        setHexInput(nextHex.toLowerCase());
        updateStopColor(selectedStopIndex, nextHex);
      },
      [selectedStopIndex, updateStopColor]
    );

    const handleHexInputChange = useCallback(
      (raw: string) => {
        const normalized = raw.startsWith('#') ? raw : `#${raw}`;
        setHexInput(normalized.slice(0, 7));

        if (HEX_COLOR_REGEX.test(normalized)) {
          updateStopColor(selectedStopIndex, normalized);
        }
      },
      [selectedStopIndex, updateStopColor]
    );

    const handleBaseChange = useCallback((base: TCustomThemeBase) => {
      setDraft((prev) => ({
        ...prev,
        base
      }));
    }, []);

    const handleAddThirdStop = useCallback(() => {
      setDraft((prev) => {
        if (prev.colors.length >= 3) return prev;

        const nextColors = [...prev.colors, '#ec4899'];
        setSelectedStopIndex(nextColors.length - 1);
        setHexInput('#ec4899');

        return {
          ...prev,
          colors: nextColors
        };
      });
    }, []);

    const handleRemoveThirdStop = useCallback(() => {
      setDraft((prev) => {
        if (prev.colors.length <= 2) return prev;

        const nextColors = prev.colors.slice(0, 2);
        const nextIndex = Math.min(selectedStopIndex, nextColors.length - 1);

        setSelectedStopIndex(nextIndex);
        setHexInput(nextColors[nextIndex] ?? '#5865f2');

        return {
          ...prev,
          colors: nextColors
        };
      });
    }, [selectedStopIndex]);

    const handleSurpriseMe = useCallback(() => {
      const next = generateHarmonicCustomTheme(draft.base);

      setDraft(next);
      setSelectedStopIndex(0);
      setHexInput(next.colors[0] ?? '#5865f2');
    }, [draft.base]);

    const handleReset = useCallback(() => {
      const next = normalizeCustomTheme(DEFAULT_CUSTOM_THEME);

      setDraft(next);
      setSelectedStopIndex(0);
      setHexInput(next.colors[0] ?? '#5865f2');
    }, []);

    const handleCancel = useCallback(() => {
      setThemePreview(null);
      onCancel();
    }, [onCancel, setThemePreview]);

    const handleApply = useCallback(() => {
      const finalConfig = normalizeCustomTheme(draft);

      setThemePreview(null);
      onApply(finalConfig);
    }, [draft, onApply, setThemePreview]);

    return (
      <aside
        aria-label={t('appearanceCustomEditorTitle')}
        className="fixed right-4 top-16 bottom-4 z-50 flex w-[348px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-border/80 bg-popover/95 shadow-2xl backdrop-blur-xl animate-in slide-in-from-right-6 duration-200"
      >
        <div className="flex items-start justify-between gap-2 border-b border-border/70 px-4 py-3.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <Palette className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-foreground">
                {t('appearanceCustomEditorTitle')}
              </h3>
              <p className="text-[11px] leading-snug text-muted-foreground">
                {t('appearanceCustomEditorDesc')}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0 rounded-full"
            onClick={handleCancel}
            title={t('appearanceCustomBack')}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {/* Base Light / Dark quick selector */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {t('appearanceCustomBaseLabel')}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleBaseChange('dark')}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition',
                  draft.base === 'dark'
                    ? 'border-primary bg-primary/15 text-foreground'
                    : 'border-border/70 bg-background/40 text-muted-foreground hover:text-foreground'
                )}
              >
                <Moon className="h-3.5 w-3.5" />
                {t('appearanceModeDark')}
              </button>
              <button
                type="button"
                onClick={() => handleBaseChange('light')}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition',
                  draft.base === 'light'
                    ? 'border-primary bg-primary/15 text-foreground'
                    : 'border-border/70 bg-background/40 text-muted-foreground hover:text-foreground'
                )}
              >
                <Sun className="h-3.5 w-3.5" />
                {t('appearanceModeLight')}
              </button>
            </div>
          </div>

          {/* Gradient preview bar + up to 3 color stops */}
          <div className="space-y-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {t('appearanceCustomColorsLabel')}
            </span>

            <div
              className="h-14 w-full rounded-xl border border-white/15 shadow-inner transition-all"
              style={{
                background: buildCustomThemeGradient(draft, 'preview')
              }}
            />

            <div className="flex flex-wrap items-center gap-2">
              {draft.colors.map((colorHex, index) => {
                const isSelected = selectedStopIndex === index;
                const isThirdStop = index === 2;

                return (
                  <div key={index} className="relative flex items-center">
                    <button
                      type="button"
                      onClick={() => handleSelectStop(index)}
                      className={cn(
                        'flex items-center gap-1.5 rounded-full border py-1 pl-1.5 pr-2.5 text-[11px] font-medium transition',
                        isThirdStop && 'pr-7',
                        isSelected
                          ? 'border-primary bg-primary/15 text-foreground ring-1 ring-primary'
                          : 'border-border/70 bg-background/50 text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-white/25 shrink-0"
                        style={{ backgroundColor: colorHex }}
                      />
                      <span>
                        {t('appearanceCustomStopLabel', { index: index + 1 })}
                      </span>
                    </button>

                    {isThirdStop && (
                      <button
                        type="button"
                        onClick={handleRemoveThirdStop}
                        title={t('appearanceCustomRemoveStop')}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:bg-background/80 hover:text-foreground"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}

              {draft.colors.length < 3 && (
                <button
                  type="button"
                  onClick={handleAddThirdStop}
                  className="flex items-center gap-1 rounded-full border border-dashed border-border/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition hover:border-primary/60 hover:text-foreground"
                >
                  <Plus className="h-3 w-3" />
                  <span>{t('appearanceCustomAddStop')}</span>
                </button>
              )}
            </div>

            {/* Active stop color picker + HEX input */}
            <div className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-background/45 p-2.5">
              <label className="relative flex h-9 w-11 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-white/20 shadow-xs">
                <input
                  type="color"
                  value={activeColor}
                  onChange={(e) => handleColorPickerChange(e.target.value)}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  aria-label={t('appearanceCustomStopLabel', {
                    index: selectedStopIndex + 1
                  })}
                />
                <span
                  className="size-full"
                  style={{ backgroundColor: activeColor }}
                />
              </label>

              <div className="min-w-0 flex-1 space-y-1">
                <span className="block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  {t('appearanceCustomHexLabel')} ·{' '}
                  {t('appearanceCustomStopLabel', {
                    index: selectedStopIndex + 1
                  })}
                </span>
                <Input
                  value={hexInput}
                  onChange={(e) => handleHexInputChange(e.target.value)}
                  placeholder="#5865f2"
                  className="h-7 font-mono text-xs uppercase"
                />
              </div>
            </div>
          </div>

          {/* Gradient direction slider */}
          <label className="block space-y-1.5 text-xs">
            <div className="flex items-center justify-between text-muted-foreground">
              <span>{t('appearanceCustomAngleLabel')}</span>
              <span className="font-mono text-foreground">{draft.angle}°</span>
            </div>
            <input
              type="range"
              min={0}
              max={360}
              value={draft.angle}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  angle: Number(e.target.value)
                }))
              }
              className="w-full cursor-pointer accent-primary"
            />
          </label>

          {/* Color intensity slider */}
          <label className="block space-y-1.5 text-xs">
            <div className="flex items-center justify-between text-muted-foreground">
              <span>{t('appearanceCustomIntensityLabel')}</span>
              <span className="font-mono text-foreground">
                {draft.intensity}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={draft.intensity}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  intensity: Number(e.target.value)
                }))
              }
              className="w-full cursor-pointer accent-primary"
            />
          </label>

          {/* Surprise Me + Reset actions */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={handleSurpriseMe}
              className="w-full"
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              {t('appearanceCustomSurpriseMe')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleReset}
              className="w-full"
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
              {t('appearanceCustomReset')}
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border/70 bg-card/60 px-4 py-3">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={handleCancel}
            className="flex-1"
          >
            {t('appearanceCustomBack')}
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleApply}
            className="flex-1"
          >
            {t('appearanceCustomApply')}
          </Button>
        </div>
      </aside>
    );
  }
);

CustomThemeEditor.displayName = 'CustomThemeEditor';

export { CustomThemeEditor };
