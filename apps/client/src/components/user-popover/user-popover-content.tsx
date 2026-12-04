import { PluginSlotRenderer } from '@/components/plugin-slot-renderer';
import { setModViewOpen, setSelectedDmChannelId } from '@/features/app/actions';
import { openServerScreen } from '@/features/server-screens/actions';
import { setDmsOpen } from '@/features/server/actions';
import { setUserCosmetics } from '@/features/server/cosmetics/actions';
import {
  useOwnUserCosmetics,
  useUserCosmetics
} from '@/features/server/cosmetics/hooks';
import {
  MAX_EQUIPPED_BADGES,
  PRESENCE_STATUSES,
  type TPresenceStatus
} from '@/features/server/cosmetics/types';
import { usePublicServerSettings, useUserRoles } from '@/features/server/hooks';
import { useIsOwnUser, useUserById } from '@/features/server/users/hooks';
import { buildCustomThemeGradient } from '@/helpers/appearance-themes';
import { formatCosmeticName, getCosmeticUrl } from '@/helpers/cosmetics';
import { getFileUrl } from '@/helpers/get-file-url';
import { getRenderedUsername } from '@/helpers/get-rendered-username';
import {
  getPresenceStatusI18nKey,
  resolveEffectiveUserStatus
} from '@/helpers/presence';
import { useDateLocale } from '@/hooks/use-date-locale';
import { getTRPCClient } from '@/lib/trpc';
import { cn } from '@/lib/utils';
import {
  DEFAULT_PROFILE_COLOR,
  DELETED_USER_IDENTITY_AND_NAME,
  Permission,
  PluginSlot,
  TestId,
  getTrpcError
} from '@sharkord/shared';
import { IconButton, Tooltip } from '@sharkord/ui';
import { format } from 'date-fns';
import {
  Check,
  ChevronDown,
  Copy,
  MessageSquare,
  Pencil,
  ShieldCheck,
  Sparkles,
  Trash,
  UserCog
} from 'lucide-react';
import { memo, useCallback, useMemo, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Protect } from '../protect';
import { RoleBadge } from '../role-badge';
import { ServerScreen } from '../server-screens/screens';
import { UserAvatar } from '../user-avatar';
import { UserBanner } from '../user-banner';
import { UserStatusBadge } from '../user-status';
import { CustomStatusBubble } from './custom-status-bubble';

type TUserPopoverContentProps = {
  userId: number;
};

const UserPopoverContent = memo(({ userId }: TUserPopoverContentProps) => {
  const { t } = useTranslation();
  const dateLocale = useDateLocale();
  const user = useUserById(userId);
  const cosmetics = useUserCosmetics(userId);
  const ownCosmetics = useOwnUserCosmetics();
  const roles = useUserRoles(userId);
  const settings = usePublicServerSettings();
  const isOwnUser = useIsOwnUser(userId);

  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const pluginProps = useMemo(() => ({ userId }), [userId]);

  const profileEffectUrl = getCosmeticUrl('effects', cosmetics.profileEffect);
  const badgeItems = useMemo(
    () =>
      cosmetics.badges
        .slice(0, MAX_EQUIPPED_BADGES)
        .map((fileName) => ({
          fileName,
          name: formatCosmeticName(fileName),
          url: getCosmeticUrl('badges', fileName)
        }))
        .filter(
          (item): item is { fileName: string; name: string; url: string } =>
            Boolean(item.url)
        ),
    [cosmetics.badges]
  );

  const onDirectMessageClick = useCallback(async () => {
    const trpc = getTRPCClient();

    try {
      const result = await trpc.dms.open.mutate({ userId });

      setDmsOpen(true);
      setSelectedDmChannelId(result.channelId);
    } catch (error) {
      toast.error(getTrpcError(error, t('couldNotOpenDM')));
    }
  }, [userId, t]);

  const onModerateClick = useCallback(
    () => setModViewOpen(true, userId),
    [userId]
  );

  const onEditProfileClick = useCallback(() => {
    openServerScreen(ServerScreen.USER_SETTINGS, { initialTab: 'profile' });
  }, []);

  const onCustomizationClick = useCallback(() => {
    openServerScreen(ServerScreen.USER_SETTINGS, {
      initialTab: 'customization'
    });
  }, []);

  const onSelectPresenceStatus = useCallback(
    async (nextStatus: TPresenceStatus) => {
      if (!isOwnUser) return;

      const previous = cosmetics;

      setUserCosmetics(userId, {
        ...cosmetics,
        presenceStatus: nextStatus
      });
      setStatusMenuOpen(false);

      try {
        const trpc = getTRPCClient();
        const saved = await trpc.cosmetics.updateProfileExtras.mutate({
          presenceStatus: nextStatus
        });

        setUserCosmetics(userId, saved);
      } catch (error) {
        setUserCosmetics(userId, previous);
        toast.error(getTrpcError(error, t('failedSavePresenceStatus')));
      }
    },
    [cosmetics, isOwnUser, t, userId]
  );

  const onCopyUserId = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(String(userId));
      setCopiedId(true);
      toast.success(t('userIdCopied'));
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      toast.error(t('failedCopyUserId'));
    }
  }, [t, userId]);

  if (!user) return null;

  const isDeleted = user.name === DELETED_USER_IDENTITY_AND_NAME;
  const showDmButton =
    settings?.directMessagesEnabled && !isDeleted && !isOwnUser;
  const hideSensitiveStreamerInfo =
    ownCosmetics.appearancePrefs.streamerModeEnabled &&
    ownCosmetics.appearancePrefs.streamerModeHideInvites;
  const displayName = getRenderedUsername(user);
  const handleText = `@${displayName.toLowerCase().replace(/\s+/g, '')} · #${hideSensitiveStreamerInfo ? '••••' : user.id}`;
  const effectiveStatus = resolveEffectiveUserStatus(
    user.status,
    cosmetics.presenceStatus,
    isOwnUser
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
          boxShadow: `0 0 24px -4px ${resolvedGlow}80, 0 12px 32px rgba(0, 0, 0, 0.65)`
        }
      : {})
  };

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 shadow-2xl"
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
        {user.banned && (
          <div className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded-md bg-red-500 px-2 py-1 text-xs text-white">
            <ShieldCheck className="h-3 w-3" />
            {t('bannedBadge')}
          </div>
        )}
        {isDeleted && (
          <div className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded-md bg-gray-600 px-2 py-1 text-xs text-white">
            <Trash className="h-3 w-3" />
            {t('deletedBadge')}
          </div>
        )}
        {user.banner ? (
          <UserBanner src={getFileUrl(user.banner)} className="h-24 w-full" />
        ) : (
          <div
            className="h-24 w-full"
            style={{
              background: user.profileColor || DEFAULT_PROFILE_COLOR
            }}
          />
        )}
        <div className="absolute left-4 top-16">
          <UserAvatar
            userId={user.id}
            className="h-16 w-16 ring-4 ring-zinc-950"
            showStatusBadge={true}
            statusOverride={effectiveStatus}
          />
        </div>
        {!isDeleted && (
          <CustomStatusBubble
            userId={user.id}
            isOwnUser={isOwnUser}
            cosmetics={cosmetics}
          />
        )}
      </div>

      <div className="relative z-10 space-y-2.5 px-3.5 pb-3.5 pt-11">
        <div className="rounded-xl border border-white/10 bg-black/45 p-3 backdrop-blur-sm">
          <div className="mb-2">
            <div className="truncate text-lg font-bold text-foreground">
              {displayName}
            </div>
            <div className="text-xs text-muted-foreground">{handleText}</div>

            {badgeItems.length > 0 && (
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {badgeItems.map((badge) => (
                  <Tooltip key={badge.fileName} content={badge.name}>
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-white/10 bg-zinc-900/80 p-0.5">
                      <img
                        src={badge.url}
                        alt={badge.name}
                        className="pointer-events-none size-full select-none object-contain"
                      />
                    </span>
                  </Tooltip>
                ))}
              </div>
            )}

            <div className="mt-1.5 flex items-center gap-2">
              <UserStatusBadge status={effectiveStatus} className="h-3 w-3" />
              <span className="text-xs text-muted-foreground">
                {t(getPresenceStatusI18nKey(effectiveStatus))}
              </span>
            </div>
          </div>

          {roles.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {roles.map((role) => (
                <RoleBadge key={role.id} role={role} />
              ))}
            </div>
          )}

          {user.bio && (
            <div className="mt-2.5 border-t border-white/10 pt-2.5">
              <p className="text-xs leading-relaxed text-foreground/90">
                {user.bio}
              </p>
            </div>
          )}
        </div>

        {isOwnUser && !isDeleted && (
          <div className="space-y-1.5 rounded-xl border border-white/10 bg-black/45 p-2 backdrop-blur-sm">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onEditProfileClick}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-white/[0.09]"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span className="truncate">{t('editProfileAction')}</span>
              </button>

              <button
                type="button"
                onClick={onCustomizationClick}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-white/[0.09]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span className="truncate">{t('customizationAction')}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setStatusMenuOpen((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs text-foreground transition hover:bg-white/[0.08]"
            >
              <span className="flex items-center gap-2">
                <UserStatusBadge status={effectiveStatus} className="h-2.5 w-2.5" />
                <span>{t(getPresenceStatusI18nKey(effectiveStatus))}</span>
              </span>
              <ChevronDown
                className={cn(
                  'h-3.5 w-3.5 text-muted-foreground transition-transform',
                  statusMenuOpen && 'rotate-180'
                )}
              />
            </button>

            {statusMenuOpen && (
              <div className="grid grid-cols-2 gap-1 pt-0.5">
                {PRESENCE_STATUSES.map((statusOption) => {
                  const selected = cosmetics.presenceStatus === statusOption;

                  return (
                    <button
                      key={statusOption}
                      type="button"
                      onClick={() => void onSelectPresenceStatus(statusOption)}
                      className={cn(
                        'flex items-center gap-2 rounded-lg border px-2 py-1.5 text-xs transition',
                        selected
                          ? 'border-primary/60 bg-primary/15 text-foreground'
                          : 'border-white/5 bg-white/[0.02] text-muted-foreground hover:bg-white/[0.07] hover:text-foreground'
                      )}
                    >
                      <UserStatusBadge
                        status={statusOption}
                        className="h-2.5 w-2.5 shrink-0"
                      />
                      <span className="truncate">
                        {t(getPresenceStatusI18nKey(statusOption))}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/45 px-3 py-2 backdrop-blur-sm">
          <div className="min-w-0 space-y-1">
            {!hideSensitiveStreamerInfo && (
              <button
                type="button"
                onClick={() => void onCopyUserId()}
                className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
              >
                {copiedId ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span className={cn(copiedId && 'text-emerald-400')}>
                  {copiedId ? t('userIdCopied') : t('copyUserId')}
                </span>
              </button>
            )}
            <p className="truncate text-[11px] text-muted-foreground">
              {t('memberSince', {
                date: format(new Date(user.createdAt), 'PP', {
                  locale: dateLocale
                })
              })}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <PluginSlotRenderer
              slotId={PluginSlot.USER_POPOVER}
              props={pluginProps}
            />

            {showDmButton && (
              <IconButton
                data-testid={TestId.USER_POPOVER_DM}
                icon={MessageSquare}
                variant="ghost"
                size="sm"
                title={t('directMessage')}
                onClick={onDirectMessageClick}
              />
            )}

            <Protect permission={Permission.MANAGE_USERS}>
              <IconButton
                data-testid={TestId.USER_POPOVER_MODERATE}
                icon={UserCog}
                variant="ghost"
                size="sm"
                title={t('moderationView')}
                onClick={onModerateClick}
              />
            </Protect>
          </div>
        </div>
      </div>
    </div>
  );
});

UserPopoverContent.displayName = 'UserPopoverContent';

export { UserPopoverContent };
