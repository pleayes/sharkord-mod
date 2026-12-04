import {
  MAX_AVATAR_ZOOM,
  MIN_AVATAR_ZOOM,
  type TCosmeticCategory,
  type TUserCosmetics
} from '@/features/server/cosmetics/types';
import { cn } from '@/lib/utils';
import { Button } from '@sharkord/ui';
import { Palette, RotateCcw, Sliders } from 'lucide-react';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';

type TProfileExtrasPatch = Partial<
  Pick<
    TUserCosmetics,
    | 'avatarPosX'
    | 'avatarPosY'
    | 'avatarZoom'
    | 'nameplatePosX'
    | 'nameplatePosY'
    | 'profileGradientStart'
    | 'profileGradientEnd'
    | 'profileBorderGlow'
  >
>;

type TFramingControlsProps = {
  activeCategory: TCosmeticCategory;
  cosmetics: TUserCosmetics;
  onPatchExtras: (patch: TProfileExtrasPatch, immediate?: boolean) => void;
};

const GRADIENT_PRESETS: {
  id: string;
  labelKey: string;
  start: string | null;
  end: string | null;
  glow: string | null;
}[] = [
  {
    id: 'amoled',
    labelKey: 'cosmeticsGradientPresetAmoled',
    start: null,
    end: null,
    glow: null
  },
  {
    id: 'cyber-violet',
    labelKey: 'cosmeticsGradientPresetCyberViolet',
    start: '#1e1b4b',
    end: '#09090b',
    glow: '#8b5cf6'
  },
  {
    id: 'emerald-abyss',
    labelKey: 'cosmeticsGradientPresetEmerald',
    start: '#064e3b',
    end: '#09090b',
    glow: '#10b981'
  },
  {
    id: 'crimson-ember',
    labelKey: 'cosmeticsGradientPresetCrimson',
    start: '#4c0519',
    end: '#09090b',
    glow: '#f43f5e'
  },
  {
    id: 'ocean-neon',
    labelKey: 'cosmeticsGradientPresetOcean',
    start: '#0c4a6e',
    end: '#09090b',
    glow: '#06b6d4'
  },
  {
    id: 'midnight-gold',
    labelKey: 'cosmeticsGradientPresetGold',
    start: '#451a03',
    end: '#09090b',
    glow: '#f59e0b'
  }
];

const FramingControls = memo(
  ({ activeCategory, cosmetics, onPatchExtras }: TFramingControlsProps) => {
    const { t } = useTranslation('settings');

    const startColor = cosmetics.profileGradientStart ?? '#1e1b4b';
    const endColor = cosmetics.profileGradientEnd ?? '#09090b';
    const glowColor = cosmetics.profileBorderGlow ?? '#8b5cf6';
    const hasGradient = Boolean(
      cosmetics.profileGradientStart ||
        cosmetics.profileGradientEnd ||
        cosmetics.profileBorderGlow
    );

    return (
      <div className="space-y-4">
        {activeCategory === 'avatars' && (
          <div className="rounded-xl border border-white/10 bg-zinc-950/75 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-primary" />
                <div>
                  <h4 className="text-sm font-semibold text-foreground">
                    {t('cosmeticsAvatarFramingTitle')}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    {t('cosmeticsAvatarFramingDesc')}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  onPatchExtras(
                    { avatarPosX: 50, avatarPosY: 50, avatarZoom: 100 },
                    true
                  )
                }
              >
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                {t('cosmeticsFramingReset')}
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1.5 text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>{t('cosmeticsPosXLabel')}</span>
                  <span className="font-mono text-foreground">
                    {cosmetics.avatarPosX}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={cosmetics.avatarPosX}
                  onChange={(e) =>
                    onPatchExtras({ avatarPosX: Number(e.target.value) })
                  }
                  className="w-full accent-primary cursor-pointer"
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>{t('cosmeticsPosYLabel')}</span>
                  <span className="font-mono text-foreground">
                    {cosmetics.avatarPosY}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={cosmetics.avatarPosY}
                  onChange={(e) =>
                    onPatchExtras({ avatarPosY: Number(e.target.value) })
                  }
                  className="w-full accent-primary cursor-pointer"
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>{t('cosmeticsZoomLabel')}</span>
                  <span className="font-mono text-foreground">
                    {cosmetics.avatarZoom}%
                  </span>
                </div>
                <input
                  type="range"
                  min={MIN_AVATAR_ZOOM}
                  max={MAX_AVATAR_ZOOM}
                  value={cosmetics.avatarZoom}
                  onChange={(e) =>
                    onPatchExtras({ avatarZoom: Number(e.target.value) })
                  }
                  className="w-full accent-primary cursor-pointer"
                />
              </label>
            </div>
          </div>
        )}

        {activeCategory === 'nameplates' && (
          <div className="rounded-xl border border-white/10 bg-zinc-950/75 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-primary" />
                <div>
                  <h4 className="text-sm font-semibold text-foreground">
                    {t('cosmeticsNameplateFramingTitle')}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    {t('cosmeticsNameplateFramingDesc')}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  onPatchExtras(
                    { nameplatePosX: 50, nameplatePosY: 50 },
                    true
                  )
                }
              >
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                {t('cosmeticsFramingReset')}
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5 text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>{t('cosmeticsPosXLabel')}</span>
                  <span className="font-mono text-foreground">
                    {cosmetics.nameplatePosX}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={cosmetics.nameplatePosX}
                  onChange={(e) =>
                    onPatchExtras({ nameplatePosX: Number(e.target.value) })
                  }
                  className="w-full accent-primary cursor-pointer"
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>{t('cosmeticsPosYLabel')}</span>
                  <span className="font-mono text-foreground">
                    {cosmetics.nameplatePosY}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={cosmetics.nameplatePosY}
                  onChange={(e) =>
                    onPatchExtras({ nameplatePosY: Number(e.target.value) })
                  }
                  className="w-full accent-primary cursor-pointer"
                />
              </label>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-white/10 bg-zinc-950/75 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-primary" />
              <div>
                <h4 className="text-sm font-semibold text-foreground">
                  {t('cosmeticsCardGradientTitle')}
                </h4>
                <p className="text-xs text-muted-foreground">
                  {t('cosmeticsCardGradientDesc')}
                </p>
              </div>
            </div>

            {hasGradient && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  onPatchExtras(
                    {
                      profileGradientStart: null,
                      profileGradientEnd: null,
                      profileBorderGlow: null
                    },
                    true
                  )
                }
              >
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                {t('cosmeticsGradientClear')}
              </Button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {GRADIENT_PRESETS.map((preset) => {
              const isSelected =
                cosmetics.profileGradientStart === preset.start &&
                cosmetics.profileGradientEnd === preset.end &&
                cosmetics.profileBorderGlow === preset.glow;

              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onPatchExtras(
                      {
                        profileGradientStart: preset.start,
                        profileGradientEnd: preset.end,
                        profileBorderGlow: preset.glow
                      },
                      true
                    )
                  }
                  className={cn(
                    'flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors',
                    isSelected
                      ? 'border-primary bg-primary/15 text-foreground'
                      : 'border-white/10 bg-black/40 text-muted-foreground hover:border-white/20 hover:text-foreground'
                  )}
                >
                  <span
                    className="h-4 w-4 rounded-full border"
                    style={{
                      background:
                        preset.start && preset.end
                          ? `linear-gradient(135deg, ${preset.start}, ${preset.end})`
                          : '#09090b',
                      borderColor: preset.glow ?? 'rgba(255,255,255,0.2)'
                    }}
                  />
                  <span>{t(preset.labelKey)}</span>
                </button>
              );
            })}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs">
              <span className="text-muted-foreground">
                {t('cosmeticsGradientStartLabel')}
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-foreground">{startColor}</span>
                <input
                  type="color"
                  value={startColor}
                  onChange={(e) =>
                    onPatchExtras({
                      profileGradientStart: e.target.value,
                      profileGradientEnd:
                        cosmetics.profileGradientEnd ?? endColor
                    })
                  }
                  className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </div>
            </label>

            <label className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs">
              <span className="text-muted-foreground">
                {t('cosmeticsGradientEndLabel')}
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-foreground">{endColor}</span>
                <input
                  type="color"
                  value={endColor}
                  onChange={(e) =>
                    onPatchExtras({
                      profileGradientStart:
                        cosmetics.profileGradientStart ?? startColor,
                      profileGradientEnd: e.target.value
                    })
                  }
                  className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </div>
            </label>

            <label className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs">
              <span className="text-muted-foreground">
                {t('cosmeticsBorderGlowLabel')}
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-foreground">{glowColor}</span>
                <input
                  type="color"
                  value={glowColor}
                  onChange={(e) =>
                    onPatchExtras({ profileBorderGlow: e.target.value })
                  }
                  className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </div>
            </label>
          </div>
        </div>
      </div>
    );
  }
);

FramingControls.displayName = 'FramingControls';

export { FramingControls, type TProfileExtrasPatch };
