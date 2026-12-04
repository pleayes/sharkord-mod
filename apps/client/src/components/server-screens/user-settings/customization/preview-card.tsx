import { UserAvatar } from '@/components/user-avatar';
import { UserBanner } from '@/components/user-banner';
import { UserStatusBadge } from '@/components/user-status';
import type { TUserCosmetics } from '@/features/server/cosmetics/types';
import { useOwnPublicUser } from '@/features/server/users/hooks';
import { buildCustomThemeGradient } from '@/helpers/appearance-themes';
import { formatCosmeticName, getCosmeticUrl } from '@/helpers/cosmetics';
import { getFileUrl } from '@/helpers/get-file-url';
import { getRenderedUsername } from '@/helpers/get-rendered-username';
import {
  getPresenceStatusI18nKey,
  resolveEffectiveUserStatus
} from '@/helpers/presence';
import { cn } from '@/lib/utils';
import { DEFAULT_PROFILE_COLOR } from '@sharkord/shared';
import { Tooltip } from '@sharkord/ui';
import { memo, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';

type TPreviewCardProps = {
  cosmetics: TUserCosmetics;
};

const PreviewCard = memo(({ cosmetics }: TPreviewCardProps) => {
  const { t } = useTranslation('settings');
  const { t: tCommon } = useTranslation('common');
  const ownPublicUser = useOwnPublicUser();

  if (!ownPublicUser) return null;

  const avatarDecorationUrl = getCosmeticUrl(
    'avatars',
    cosmetics.avatarDecoration
  );
  const profileEffectUrl = getCosmeticUrl('effects', cosmetics.profileEffect);
  const nameplateUrl = getCosmeticUrl('nameplates', cosmetics.nameplate);
  const bannerUrl = getFileUrl(ownPublicUser.banner);
  const displayName = getRenderedUsername(ownPublicUser);
  const effectiveStatus = resolveEffectiveUserStatus(
    ownPublicUser.status,
    cosmetics.presenceStatus,
    true
  );

  const useCustomProfileGradient =
    cosmetics.syncThemeToProfile && cosmetics.uiColorTheme === 'custom';
  const hasCustomGradient = Boolean(
    useCustomProfileGradient ||
      (cosmetics.profileGradientStart && cosmetics.profileGradientEnd)
  );
  const resolvedGlow = useCustomProfileGradient
    ? cosmetics.profileBorderGlow || cosmetics.appearancePrefs.customTheme.colors[0]
    : cosmetics.profileBorderGlow;
  const cardStyle: CSSProperties = {
    ...(useCustomProfileGradient
      ? {
          background: buildCustomThemeGradient(
            cosmetics.appearancePrefs.customTheme,
            'profile'
          )
        }
      : hasCustomGradient
        ? {
            background: `linear-gradient(160deg, ${cosmetics.profileGradientStart}, ${cosmetics.profileGradientEnd})`
          }
        : {}),
    ...(resolvedGlow
      ? {
          borderColor: resolvedGlow,
          boxShadow: `0 0 22px -4px ${resolvedGlow}80`
        }
      : {})
  };

  const nameplateImageStyle: CSSProperties = {
    objectPosition: `${cosmetics.nameplatePosX}% ${cosmetics.nameplatePosY}%`
  };

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_300px]">
      <div
        className="relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 shadow-lg"
        style={cardStyle}
      >
        {profileEffectUrl && (
          <img
            src={profileEffectUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 size-full select-none object-cover"
          />
        )}

        <div className="relative">
          {bannerUrl ? (
            <UserBanner src={bannerUrl} className="h-24 w-full" />
          ) : (
            <div
              className="h-24 w-full"
              style={{
                background:
                  ownPublicUser.profileColor || DEFAULT_PROFILE_COLOR
              }}
            />
          )}

          <div className="absolute left-4 top-16">
            <UserAvatar
              userId={ownPublicUser.id}
              className="h-16 w-16 ring-4 ring-zinc-950"
              showStatusBadge={true}
              decorationUrlOverride={avatarDecorationUrl ?? null}
              framingOverride={{
                avatarPosX: cosmetics.avatarPosX,
                avatarPosY: cosmetics.avatarPosY,
                avatarZoom: cosmetics.avatarZoom
              }}
              statusOverride={effectiveStatus}
            />
          </div>

          {(cosmetics.customStatusEmoji || cosmetics.customStatusText) && (
            <div className="absolute left-[88px] top-[70px] z-10 max-w-[195px]">
              <div className="flex items-center gap-1.5 rounded-2xl border border-white/15 bg-zinc-950/90 px-2.5 py-1 text-xs text-foreground shadow-md backdrop-blur-md">
                {cosmetics.customStatusEmoji && (
                  <span className="shrink-0">{cosmetics.customStatusEmoji}</span>
                )}
                {cosmetics.customStatusText && (
                  <span className="truncate">{cosmetics.customStatusText}</span>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2.5 px-4 pb-4 pt-11">
          <div className="rounded-xl border border-white/10 bg-black/45 p-3">
            <div className="flex flex-col gap-1">
              <span className="truncate text-lg font-bold text-foreground">
                {displayName}
              </span>
              <span className="text-xs text-muted-foreground">
                @{displayName.toLowerCase().replace(/\s+/g, '')} · #
                {ownPublicUser.id}
              </span>

              {cosmetics.badges.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {cosmetics.badges.map((fileName) => {
                    const badgeUrl = getCosmeticUrl('badges', fileName);
                    const badgeName = formatCosmeticName(fileName);

                    if (!badgeUrl) return null;

                    return (
                      <Tooltip key={fileName} content={badgeName}>
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-white/10 bg-zinc-900/80 p-0.5">
                          <img
                            src={badgeUrl}
                            alt={badgeName}
                            className="pointer-events-none size-full select-none object-contain"
                          />
                        </span>
                      </Tooltip>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <UserStatusBadge status={effectiveStatus} className="h-3 w-3" />
                <span className="text-xs text-muted-foreground">
                  {tCommon(getPresenceStatusI18nKey(effectiveStatus))}
                </span>
              </div>
            </div>

            {ownPublicUser.bio && (
              <p className="mt-2.5 text-xs leading-relaxed text-foreground/90">
                {ownPublicUser.bio}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-zinc-950/85 p-3.5">
        <div className="space-y-3">
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {t('cosmeticsNameplatePreviewLabel')}
            </p>

            <div className="relative flex min-h-[46px] min-w-0 items-center gap-2.5 overflow-hidden rounded-lg border border-white/10 bg-black/50 px-2.5 py-1.5">
              {nameplateUrl && (
                <>
                  <img
                    src={nameplateUrl}
                    alt=""
                    aria-hidden="true"
                    style={nameplateImageStyle}
                    className="pointer-events-none absolute inset-0 z-0 size-full select-none object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-zinc-950/10 via-zinc-950/55 to-zinc-950/90" />
                </>
              )}

              <div className="relative z-10 p-0.5 shrink-0">
                <UserAvatar
                  userId={ownPublicUser.id}
                  className="h-8 w-8"
                  decorationUrlOverride={avatarDecorationUrl ?? null}
                  framingOverride={{
                    avatarPosX: cosmetics.avatarPosX,
                    avatarPosY: cosmetics.avatarPosY,
                    avatarZoom: cosmetics.avatarZoom
                  }}
                  statusOverride={effectiveStatus}
                />
              </div>
              <span
                className={cn(
                  'relative z-10 truncate text-sm font-medium text-foreground',
                  nameplateUrl &&
                    'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]'
                )}
              >
                {displayName}
              </span>
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {t('cosmeticsBottomPanelPreviewLabel')}
            </p>

            <div className="relative flex h-[54px] items-center justify-between overflow-hidden rounded-lg border border-white/10 bg-black/60 px-2.5">
              {nameplateUrl && (
                <>
                  <img
                    src={nameplateUrl}
                    alt=""
                    aria-hidden="true"
                    style={nameplateImageStyle}
                    className="pointer-events-none absolute inset-0 z-0 size-full select-none object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-zinc-950/15 via-zinc-950/60 to-zinc-950/92" />
                </>
              )}

              <div className="relative z-10 flex min-w-0 items-center gap-2">
                <div className="p-0.5 shrink-0">
                  <UserAvatar
                    userId={ownPublicUser.id}
                    className="h-8 w-8"
                    decorationUrlOverride={avatarDecorationUrl ?? null}
                    framingOverride={{
                      avatarPosX: cosmetics.avatarPosX,
                      avatarPosY: cosmetics.avatarPosY,
                      avatarZoom: cosmetics.avatarZoom
                    }}
                    statusOverride={effectiveStatus}
                  />
                </div>
                <div className="min-w-0">
                  <div
                    className={cn(
                      'truncate text-xs font-semibold text-foreground',
                      nameplateUrl &&
                        'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]'
                    )}
                  >
                    {displayName}
                  </div>
                  <div
                    className={cn(
                      'truncate text-[10px] text-muted-foreground',
                      nameplateUrl &&
                        'text-white/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]'
                    )}
                  >
                    {tCommon(getPresenceStatusI18nKey(effectiveStatus))}
                  </div>
                </div>
              </div>

              <div
                className={cn(
                  'relative z-10 flex items-center gap-1 text-[10px]',
                  nameplateUrl
                    ? 'rounded-md bg-zinc-950/45 p-0.5 text-white/85 backdrop-blur-[2px]'
                    : 'text-muted-foreground'
                )}
              >
                <span className="rounded bg-white/10 px-1.5 py-0.5">Mic</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5">⚙</span>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          {t('cosmeticsPreviewHint')}
        </p>
      </div>
    </div>
  );
});

PreviewCard.displayName = 'CustomizationPreviewCard';

export { PreviewCard };
