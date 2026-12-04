import { setUserCosmetics } from '@/features/server/cosmetics/actions';
import { useOwnUserCosmetics } from '@/features/server/cosmetics/hooks';
import {
  MAX_EQUIPPED_BADGES,
  type TCosmeticAsset,
  type TCosmeticAssetsByCategory,
  type TCosmeticCategory,
  type TUserCosmetics
} from '@/features/server/cosmetics/types';
import { useOwnUserId } from '@/features/server/users/hooks';
import { uploadCosmeticAsset } from '@/helpers/cosmetics';
import { getTRPCClient } from '@/lib/trpc';
import { cn } from '@/lib/utils';
import { getTrpcError } from '@sharkord/shared';
import { Button, SettingsSection } from '@sharkord/ui';
import {
  Award,
  Ban,
  Check,
  ImagePlus,
  RectangleHorizontal,
  RefreshCw,
  Sparkles,
  Trash2,
  UserCircle2
} from 'lucide-react';
import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type MouseEvent
} from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  FramingControls,
  type TProfileExtrasPatch
} from './framing-controls';
import { PreviewCard } from './preview-card';

const EMPTY_ASSETS: TCosmeticAssetsByCategory = {
  avatars: [],
  effects: [],
  nameplates: [],
  badges: []
};

const Customization = memo(() => {
  const { t } = useTranslation('settings');
  const ownUserId = useOwnUserId();
  const equippedCosmetics = useOwnUserCosmetics();

  const [activeCategory, setActiveCategory] =
    useState<TCosmeticCategory>('avatars');
  const [assets, setAssets] = useState<TCosmeticAssetsByCategory>(EMPTY_ASSETS);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingFileName, setDeletingFileName] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const extrasDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingExtrasRef = useRef<TProfileExtrasPatch>({});
  const latestCosmeticsRef = useRef<TUserCosmetics>(equippedCosmetics);

  latestCosmeticsRef.current = equippedCosmetics;

  useEffect(() => {
    return () => {
      if (extrasDebounceRef.current) {
        clearTimeout(extrasDebounceRef.current);
      }
    };
  }, []);

  const loadAssets = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);

      try {
        const trpc = getTRPCClient();
        const result = await trpc.cosmetics.listAssets.query();

        setAssets(result);
      } catch (error) {
        toast.error(getTrpcError(error, t('cosmeticsFailedLoadAssets')));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [t]
  );

  useEffect(() => {
    void loadAssets();

    const trpc = getTRPCClient();
    const sub = trpc.cosmetics.onAssetsChange.subscribe(undefined, {
      onData: () => {
        void loadAssets(true);
      }
    });

    return () => {
      sub.unsubscribe();
    };
  }, [loadAssets]);

  const persistCosmetics = useCallback(
    async (next: TUserCosmetics) => {
      if (ownUserId === undefined) return;

      const previous = equippedCosmetics;

      setUserCosmetics(ownUserId, next);
      setSaving(true);

      try {
        const trpc = getTRPCClient();
        const saved = await trpc.cosmetics.update.mutate({
          avatarDecoration: next.avatarDecoration,
          profileEffect: next.profileEffect,
          nameplate: next.nameplate,
          badges: next.badges
        });

        setUserCosmetics(ownUserId, saved);
      } catch (error) {
        setUserCosmetics(ownUserId, previous);
        toast.error(getTrpcError(error, t('cosmeticsFailedSave')));
      } finally {
        setSaving(false);
      }
    },
    [equippedCosmetics, ownUserId, t]
  );

  const flushExtrasPatch = useCallback(async () => {
    if (ownUserId === undefined) return;

    const patch = pendingExtrasRef.current;

    pendingExtrasRef.current = {};

    if (Object.keys(patch).length === 0) return;

    try {
      const trpc = getTRPCClient();
      const saved = await trpc.cosmetics.updateProfileExtras.mutate(patch);

      setUserCosmetics(ownUserId, saved);
    } catch (error) {
      toast.error(getTrpcError(error, t('cosmeticsFailedSave')));
    }
  }, [ownUserId, t]);

  const handlePatchExtras = useCallback(
    (patch: TProfileExtrasPatch, immediate = false) => {
      if (ownUserId === undefined) return;

      setUserCosmetics(ownUserId, {
        ...latestCosmeticsRef.current,
        ...patch
      });

      pendingExtrasRef.current = {
        ...pendingExtrasRef.current,
        ...patch
      };

      if (extrasDebounceRef.current) {
        clearTimeout(extrasDebounceRef.current);
        extrasDebounceRef.current = null;
      }

      if (immediate) {
        void flushExtrasPatch();
        return;
      }

      extrasDebounceRef.current = setTimeout(() => {
        extrasDebounceRef.current = null;
        void flushExtrasPatch();
      }, 180);
    },
    [flushExtrasPatch, ownUserId]
  );

  const handleSelectSingle = useCallback(
    (category: Exclude<TCosmeticCategory, 'badges'>, fileName: string | null) => {
      const next: TUserCosmetics = { ...equippedCosmetics };

      if (category === 'avatars') {
        next.avatarDecoration = fileName;
      } else if (category === 'effects') {
        next.profileEffect = fileName;
      } else {
        next.nameplate = fileName;
      }

      void persistCosmetics(next);
    },
    [equippedCosmetics, persistCosmetics]
  );

  const handleToggleBadge = useCallback(
    (fileName: string) => {
      const isSelected = equippedCosmetics.badges.includes(fileName);

      if (isSelected) {
        void persistCosmetics({
          ...equippedCosmetics,
          badges: equippedCosmetics.badges.filter((item) => item !== fileName)
        });
        return;
      }

      if (equippedCosmetics.badges.length >= MAX_EQUIPPED_BADGES) {
        toast.error(
          t('cosmeticsMaxBadgesReached', { max: MAX_EQUIPPED_BADGES })
        );
        return;
      }

      void persistCosmetics({
        ...equippedCosmetics,
        badges: [...equippedCosmetics.badges, fileName]
      });
    },
    [equippedCosmetics, persistCosmetics, t]
  );

  const handleClearCategory = useCallback(() => {
    if (activeCategory === 'badges') {
      if (equippedCosmetics.badges.length === 0) return;

      void persistCosmetics({
        ...equippedCosmetics,
        badges: []
      });
      return;
    }

    handleSelectSingle(activeCategory, null);
  }, [activeCategory, equippedCosmetics, handleSelectSingle, persistCosmetics]);

  const handleTriggerUpload = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const deleteAssetByFileName = useCallback(
    async (fileName: string, displayName: string) => {
      if (deletingFileName !== null) return;

      setDeletingFileName(fileName);

      try {
        const trpc = getTRPCClient();

        await trpc.cosmetics.deleteAsset.mutate({
          category: activeCategory,
          fileName
        });

        setAssets((prev) => ({
          ...prev,
          [activeCategory]: prev[activeCategory].filter(
            (item) => item.fileName !== fileName
          )
        }));
        toast.success(t('cosmeticsDeleteSuccess', { name: displayName }));
      } catch (error) {
        toast.error(getTrpcError(error, t('cosmeticsFailedDelete')));
      } finally {
        setDeletingFileName(null);
      }
    },
    [activeCategory, deletingFileName, t]
  );

  const handleDeleteAsset = useCallback(
    (event: MouseEvent<HTMLButtonElement>, asset: TCosmeticAsset) => {
      event.stopPropagation();
      void deleteAssetByFileName(asset.fileName, asset.name);
    },
    [deleteAssetByFileName]
  );

  const handleCardKeyDown = useCallback(
    (
      event: KeyboardEvent<HTMLDivElement>,
      fileName: string
    ) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;

      event.preventDefault();

      if (activeCategory === 'badges') {
        handleToggleBadge(fileName);
      } else {
        handleSelectSingle(activeCategory, fileName);
      }
    },
    [activeCategory, handleSelectSingle, handleToggleBadge]
  );

  const handleFileChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];

      event.target.value = '';

      if (!file) return;

      setUploading(true);

      try {
        const uploaded = await uploadCosmeticAsset(activeCategory, file);

        if (!uploaded) return;

        await loadAssets(true);
        toast.success(t('cosmeticsUploadSuccess', { name: uploaded.name }));

        if (activeCategory === 'badges') {
          if (equippedCosmetics.badges.length < MAX_EQUIPPED_BADGES) {
            await persistCosmetics({
              ...equippedCosmetics,
              badges: [...equippedCosmetics.badges, uploaded.fileName]
            });
          }
        } else {
          handleSelectSingle(activeCategory, uploaded.fileName);
        }
      } finally {
        setUploading(false);
      }
    },
    [
      activeCategory,
      equippedCosmetics,
      handleSelectSingle,
      loadAssets,
      persistCosmetics,
      t
    ]
  );

  const tabs: {
    id: TCosmeticCategory;
    label: string;
    icon: typeof UserCircle2;
  }[] = [
    {
      id: 'avatars',
      label: t('cosmeticsTabAvatars'),
      icon: UserCircle2
    },
    {
      id: 'effects',
      label: t('cosmeticsTabEffects'),
      icon: Sparkles
    },
    {
      id: 'nameplates',
      label: t('cosmeticsTabNameplates'),
      icon: RectangleHorizontal
    },
    {
      id: 'badges',
      label: `${t('cosmeticsTabBadges')} (${equippedCosmetics.badges.length}/${MAX_EQUIPPED_BADGES})`,
      icon: Award
    }
  ];

  const categoryAssets: TCosmeticAsset[] = assets[activeCategory] ?? [];

  const selectedAssetToDelete: TCosmeticAsset | undefined = (() => {
    if (activeCategory === 'avatars') {
      return categoryAssets.find(
        (asset) => asset.fileName === equippedCosmetics.avatarDecoration
      );
    }

    if (activeCategory === 'effects') {
      return categoryAssets.find(
        (asset) => asset.fileName === equippedCosmetics.profileEffect
      );
    }

    if (activeCategory === 'nameplates') {
      return categoryAssets.find(
        (asset) => asset.fileName === equippedCosmetics.nameplate
      );
    }

    for (let i = equippedCosmetics.badges.length - 1; i >= 0; i -= 1) {
      const badgeFileName = equippedCosmetics.badges[i];
      const match = categoryAssets.find(
        (asset) => asset.fileName === badgeFileName
      );

      if (match) return match;
    }

    return undefined;
  })();

  const isAssetSelected = (fileName: string) => {
    switch (activeCategory) {
      case 'avatars':
        return equippedCosmetics.avatarDecoration === fileName;
      case 'effects':
        return equippedCosmetics.profileEffect === fileName;
      case 'nameplates':
        return equippedCosmetics.nameplate === fileName;
      case 'badges':
        return equippedCosmetics.badges.includes(fileName);
    }
  };

  const isNoneSelected =
    activeCategory === 'avatars'
      ? !equippedCosmetics.avatarDecoration
      : activeCategory === 'effects'
        ? !equippedCosmetics.profileEffect
        : activeCategory === 'nameplates'
          ? !equippedCosmetics.nameplate
          : equippedCosmetics.badges.length === 0;

  return (
    <SettingsSection
      title={t('customizationTitle')}
      description={t('customizationDesc')}
    >
      <div className="space-y-6">
        <PreviewCard cosmetics={equippedCosmetics} />

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeCategory === tab.id;

            return (
              <Button
                key={tab.id}
                type="button"
                variant={active ? 'default' : 'outline'}
                className="h-auto justify-start gap-2 rounded-xl px-3 py-2.5 text-left"
                onClick={() => setActiveCategory(tab.id)}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate text-xs sm:text-sm">{tab.label}</span>
              </Button>
            );
          })}
        </div>

        <FramingControls
          activeCategory={activeCategory}
          cosmetics={equippedCosmetics}
          onPatchExtras={handlePatchExtras}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-zinc-950/60 p-3">
          <div className="text-xs text-muted-foreground">
            <p className="font-medium text-foreground">
              {t(`cosmeticsCategoryHint_${activeCategory}`)}
            </p>
            <p className="mt-0.5">{t('cosmeticsUploadRulesHint')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".gif,.png,.webp,image/gif,image/png,image/webp"
              className="hidden"
              onChange={handleFileChange}
            />

            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={!selectedAssetToDelete || deletingFileName !== null}
              onClick={() => {
                if (selectedAssetToDelete) {
                  void deleteAssetByFileName(
                    selectedAssetToDelete.fileName,
                    selectedAssetToDelete.name
                  );
                }
              }}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              {deletingFileName !== null
                ? t('cosmeticsDeleting')
                : t('cosmeticsDeleteSelectedBtn')}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => void loadAssets()}
            >
              <RefreshCw
                className={cn('mr-1.5 h-3.5 w-3.5', loading && 'animate-spin')}
              />
              {t('refreshBtn')}
            </Button>

            <Button
              type="button"
              size="sm"
              disabled={uploading}
              onClick={handleTriggerUpload}
            >
              <ImagePlus className="mr-1.5 h-3.5 w-3.5" />
              {uploading ? t('cosmeticsUploading') : t('cosmeticsUploadBtn')}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          <button
            type="button"
            disabled={saving}
            onClick={handleClearCategory}
            className={cn(
              'group relative flex flex-col items-center justify-center gap-2 rounded-xl border p-3 text-center transition-colors hover:bg-accent/50',
              isNoneSelected
                ? 'border-primary bg-primary/10 ring-1 ring-primary'
                : 'border-white/10 bg-zinc-950/75'
            )}
          >
            <div className="flex h-20 w-full items-center justify-center rounded-lg bg-black/40">
              <Ban className="h-7 w-7 text-muted-foreground" />
            </div>
            <span className="w-full truncate text-xs font-medium text-foreground">
              {activeCategory === 'badges'
                ? t('cosmeticsClearBadges')
                : t('cosmeticsNoneOption')}
            </span>
            {isNoneSelected && (
              <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="h-3 w-3" />
              </span>
            )}
          </button>

          {categoryAssets.map((asset) => {
            const selected = isAssetSelected(asset.fileName);

            return (
              <div
                key={asset.fileName}
                role="button"
                tabIndex={saving ? -1 : 0}
                aria-disabled={saving}
                onClick={() => {
                  if (saving) return;

                  if (activeCategory === 'badges') {
                    handleToggleBadge(asset.fileName);
                  } else {
                    handleSelectSingle(activeCategory, asset.fileName);
                  }
                }}
                onKeyDown={(e) => {
                  if (!saving) handleCardKeyDown(e, asset.fileName);
                }}
                className={cn(
                  'group relative flex cursor-pointer flex-col items-center justify-between gap-2 rounded-xl border p-3 text-center transition-colors hover:bg-accent/50',
                  saving && 'pointer-events-none opacity-60',
                  selected
                    ? 'border-primary bg-primary/10 ring-1 ring-primary'
                    : 'border-white/10 bg-zinc-950/75'
                )}
              >
                <button
                  type="button"
                  disabled={deletingFileName === asset.fileName}
                  onClick={(e) => handleDeleteAsset(e, asset)}
                  title={t('cosmeticsDeleteBtnTooltip')}
                  className="absolute left-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-md border border-red-400/50 bg-red-600/90 text-white shadow-sm transition hover:bg-red-500 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
                <div className="relative flex h-20 w-full items-center justify-center overflow-hidden rounded-lg bg-black/40 p-1">
                  <img
                    src={asset.url}
                    alt={asset.name}
                    className={cn(
                      'pointer-events-none select-none',
                      activeCategory === 'nameplates'
                        ? 'size-full object-cover'
                        : 'max-h-full max-w-full object-contain'
                    )}
                    style={
                      activeCategory === 'nameplates'
                        ? {
                            objectPosition: `${equippedCosmetics.nameplatePosX}% ${equippedCosmetics.nameplatePosY}%`
                          }
                        : undefined
                    }
                  />
                </div>
                <span
                  title={asset.fileName}
                  className="w-full truncate text-xs font-medium text-foreground"
                >
                  {asset.name}
                </span>
                {selected && (
                  <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {!loading && categoryAssets.length === 0 && (
          <div className="rounded-xl border border-dashed border-white/15 p-6 text-center text-sm text-muted-foreground">
            {t('cosmeticsEmptyCategory', { category: activeCategory })}
          </div>
        )}
      </div>
    </SettingsSection>
  );
});

Customization.displayName = 'Customization';

export { Customization };
