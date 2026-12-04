import { PinnedCardType } from '@/components/channel-view/voice/hooks/use-pin-card-controller';
import { Dialog } from '@/components/dialogs/dialogs';
import { PluginAvatar } from '@/components/plugin-avatar';
import { PluginSlotRenderer } from '@/components/plugin-slot-renderer';
import { ResizableSidebar } from '@/components/resizable-sidebar';
import { useTheme } from '@/components/theme-provider';
import { UserAvatar } from '@/components/user-avatar';
import { openDialog } from '@/features/dialogs/actions';
import { useUserCosmetics } from '@/features/server/cosmetics/hooks';
import { usePublicServerSettings } from '@/features/server/hooks';
import { pluginsMetadataSelector } from '@/features/server/plugins/selectors';
import { rolesSelector } from '@/features/server/roles/selectors';
import { useOwnUserId, useUsers } from '@/features/server/users/hooks';
import { setPinnedCard } from '@/features/server/voice/actions';
import { voiceMapSelector } from '@/features/server/voice/selectors';
import type { IRootState } from '@/features/store';
import { getCosmeticUrl } from '@/helpers/cosmetics';
import {
  isOnlineEffectiveStatus,
  resolveEffectiveUserStatus,
  type TEffectiveUserStatus
} from '@/helpers/presence';
import { LocalStorageKey } from '@/helpers/storage';
import { useSelectChannel } from '@/hooks/use-select-channel';
import { cn } from '@/lib/utils';
import {
  DELETED_USER_IDENTITY_AND_NAME,
  PluginSlot,
  TestId
} from '@sharkord/shared';
import { Input, Tooltip } from '@sharkord/ui';
import { Search } from 'lucide-react';
import {
  memo,
  useCallback,
  useMemo,
  useState,
  type CSSProperties
} from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { UserPopover } from '../user-popover';
import { ActivitySection } from './activity-section';

const MAX_USERS_TO_SHOW = 100;
const MIN_WIDTH = 180;
const MAX_WIDTH = 360;
const DEFAULT_WIDTH = 240; // w-60 = 240px

type TUserProps = {
  userId: number;
  name: string;
  banned: boolean;
  effectiveStatus: TEffectiveUserStatus;
  primaryRoleLabel?: string;
  primaryRoleColor?: string;
  screenShareChannelId?: number;
};

const User = memo(
  ({
    userId,
    name,
    banned,
    effectiveStatus,
    primaryRoleLabel,
    primaryRoleColor,
    screenShareChannelId
  }: TUserProps) => {
    const { t } = useTranslation('sidebar');
    const selectChannel = useSelectChannel();
    const pluginProps = useMemo(() => ({ userId }), [userId]);
    const cosmetics = useUserCosmetics(userId);
    const nameplateUrl = getCosmeticUrl('nameplates', cosmetics.nameplate);
    const nameplateStyle: CSSProperties = {
      objectPosition: `${cosmetics.nameplatePosX}% ${cosmetics.nameplatePosY}%`
    };
    const isDimmed =
      effectiveStatus === 'offline' || effectiveStatus === 'invisible';
    const customStatusDisplay = [
      cosmetics.customStatusEmoji,
      cosmetics.customStatusText
    ]
      .filter(Boolean)
      .join(' ');

    const handleWatchStream = useCallback(
      async (e: React.MouseEvent<HTMLButtonElement>) => {
        if (screenShareChannelId === undefined) return;

        e.stopPropagation();
        e.preventDefault();

        await selectChannel(screenShareChannelId);
        setPinnedCard({
          id: `screen-share-${userId}`,
          type: PinnedCardType.SCREEN_SHARE,
          userId
        });
      },
      [screenShareChannelId, selectChannel, userId]
    );

    return (
      <UserPopover userId={userId}>
        <div
          data-testid={TestId.MEMBER_ITEM}
          className={cn(
            'relative flex min-h-[46px] min-w-0 cursor-pointer items-center gap-2.5 overflow-hidden rounded-lg border border-transparent px-2 py-1.5 select-none transition hover:border-white/10 hover:bg-white/[0.04]',
            isDimmed && 'opacity-65 hover:opacity-100'
          )}
        >
          {nameplateUrl && (
            <>
              <img
                src={nameplateUrl}
                alt=""
                aria-hidden="true"
                style={nameplateStyle}
                className="pointer-events-none absolute inset-0 z-0 size-full select-none object-cover"
              />
              <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-zinc-950/10 via-zinc-950/55 to-zinc-950/90" />
            </>
          )}

          <div className="relative z-10 shrink-0 p-0.5">
            <UserAvatar
              userId={userId}
              className="h-8 w-8"
              statusOverride={effectiveStatus}
            />
          </div>

          <div className="relative z-10 min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  'truncate text-sm font-medium text-foreground',
                  nameplateUrl &&
                    !banned &&
                    'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]',
                  banned && 'line-through text-muted-foreground'
                )}
              >
                {name}
              </span>
              {primaryRoleLabel && (
                <span
                  className="shrink-0 rounded border border-white/10 bg-black/50 px-1 py-0 text-[9px] font-semibold uppercase tracking-wide"
                  style={
                    primaryRoleColor ? { color: primaryRoleColor } : undefined
                  }
                >
                  {primaryRoleLabel}
                </span>
              )}
              {screenShareChannelId !== undefined && (
                <button
                  type="button"
                  onClick={(e) => void handleWatchStream(e)}
                  title={t('watchStream')}
                  className="shrink-0 rounded-full bg-red-600 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white shadow-xs transition hover:bg-red-500"
                >
                  {t('liveBadge')}
                </button>
              )}
            </div>
            {customStatusDisplay && (
              <p
                className={cn(
                  'truncate text-[11px] text-muted-foreground',
                  nameplateUrl &&
                    'text-white/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]'
                )}
              >
                {customStatusDisplay}
              </p>
            )}
          </div>

          <div className="relative z-10 ml-auto flex items-center">
            <PluginSlotRenderer
              slotId={PluginSlot.MEMBER_LIST_ITEM}
              props={pluginProps}
            />
          </div>
        </div>
      </UserPopover>
    );
  }
);

type TRightSidebarProps = {
  className?: string;
  isOpen?: boolean;
};

const RightSidebar = memo(
  ({ className, isOpen = true }: TRightSidebarProps) => {
    const { t } = useTranslation('sidebar');
    const { appearancePrefs } = useTheme();
    const users = useUsers();
    const ownUserId = useOwnUserId();
    const roles = useSelector(rolesSelector);
    const pluginsMetadata = useSelector(pluginsMetadataSelector);
    const settings = usePublicServerSettings();
    const voiceMap = useSelector(voiceMapSelector);
    const userCosmeticsMap = useSelector(
      (state: IRootState) => state.server.userCosmetics
    );
    const [memberFilter, setMemberFilter] = useState('');

    const screenSharingChannelByUserId = useMemo(() => {
      const map = new Map<number, number>();

      for (const [channelIdKey, channelVoice] of Object.entries(voiceMap)) {
        const channelId = Number(channelIdKey);

        for (const [userIdKey, voiceUser] of Object.entries(
          channelVoice?.users || {}
        )) {
          if (voiceUser.sharingScreen) {
            map.set(Number(userIdKey), channelId);
          }
        }
      }

      return map;
    }, [voiceMap]);

    const rolesById = useMemo(
      () => new Map(roles.map((role) => [role.id, role])),
      [roles]
    );

    const { onlineUsers, offlineUsers, filteredPlugins, totalVisibleCount } =
      useMemo(() => {
        const query = memberFilter.trim().toLowerCase();
        const nonDeleted = users.filter(
          (user) => user.name !== DELETED_USER_IDENTITY_AND_NAME
        );

        const matchingUsers = nonDeleted.filter((user) => {
          if (!query) return true;

          const customText =
            userCosmeticsMap[user.id]?.customStatusText?.toLowerCase() ?? '';

          return (
            user.name.toLowerCase().includes(query) ||
            customText.includes(query)
          );
        });

        const online: {
          user: (typeof matchingUsers)[number];
          effectiveStatus: TEffectiveUserStatus;
          primaryRoleLabel?: string;
          primaryRoleColor?: string;
        }[] = [];
        const offline: typeof online = [];

        for (const user of matchingUsers.slice(0, MAX_USERS_TO_SHOW)) {
          const cosmetics = userCosmeticsMap[user.id];
          const effectiveStatus = resolveEffectiveUserStatus(
            user.status,
            cosmetics?.presenceStatus,
            user.id === ownUserId
          );

          const nonDefaultRole = user.roleIds
            .map((roleId) => rolesById.get(roleId))
            .find((role) => role && !role.isDefault);

          const entry = {
            user,
            effectiveStatus,
            primaryRoleLabel: nonDefaultRole?.name,
            primaryRoleColor: nonDefaultRole?.color
          };

          if (isOnlineEffectiveStatus(effectiveStatus)) {
            online.push(entry);
          } else {
            offline.push(entry);
          }
        }

        const matchedPlugins = pluginsMetadata.filter((plugin) =>
          query ? plugin.name.toLowerCase().includes(query) : true
        );

        return {
          onlineUsers: online,
          offlineUsers: offline,
          filteredPlugins: matchedPlugins,
          totalVisibleCount: nonDeleted.length
        };
      }, [
        memberFilter,
        ownUserId,
        pluginsMetadata,
        rolesById,
        userCosmeticsMap,
        users
      ]);

    const hasHiddenUsers = users.length > MAX_USERS_TO_SHOW;

    return (
      <ResizableSidebar
        storageKey={LocalStorageKey.RIGHT_SIDEBAR_WIDTH}
        minWidth={MIN_WIDTH}
        maxWidth={MAX_WIDTH}
        defaultWidth={DEFAULT_WIDTH}
        edge="left"
        isOpen={isOpen}
        className={cn('h-full', className)}
      >
        <div className="flex flex-col gap-2 border-b border-white/10 px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
              {t('membersHeader', { count: totalVisibleCount })}
            </h3>
            {settings?.enableSearch && appearancePrefs.searchShortcutHint && (
              <Tooltip content={t('openServerSearch')}>
                <button
                  type="button"
                  onClick={() => openDialog(Dialog.SEARCH)}
                  className="rounded-md border border-white/10 bg-zinc-950/70 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition hover:border-white/20 hover:text-foreground"
                >
                  Ctrl+K
                </button>
              </Tooltip>
            )}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              placeholder={t('searchMembersPlaceholder')}
              className="h-8 rounded-lg border-white/10 bg-zinc-950/70 pl-8 text-xs"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pb-3">
          <ActivitySection />

          <div className="space-y-4 px-2 pt-3">
            {(onlineUsers.length > 0 || filteredPlugins.length > 0) && (
              <div className="space-y-1">
                <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {t('onlineMembersHeader', {
                    count: onlineUsers.length + filteredPlugins.length
                  })}
                </div>

                {onlineUsers.map(
                  ({
                    user,
                    effectiveStatus,
                    primaryRoleLabel,
                    primaryRoleColor
                  }) => (
                    <User
                      key={user.id}
                      userId={user.id}
                      name={user.name}
                      banned={user.banned}
                      effectiveStatus={effectiveStatus}
                      primaryRoleLabel={primaryRoleLabel}
                      primaryRoleColor={primaryRoleColor}
                      screenShareChannelId={screenSharingChannelByUserId.get(
                        user.id
                      )}
                    />
                  )
                )}

                {filteredPlugins.map((plugin) => (
                  <div
                    key={plugin.pluginId}
                    className="flex min-h-[42px] items-center gap-2.5 rounded-lg border border-transparent px-2 py-1.5 select-none hover:border-white/10 hover:bg-white/[0.04]"
                  >
                    <PluginAvatar
                      name={plugin.name}
                      avatarUrl={plugin.avatarUrl}
                      className="h-8 w-8 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-medium text-foreground">
                          {plugin.name}
                        </span>
                        <span className="shrink-0 rounded border border-indigo-400/30 bg-indigo-500/20 px-1 py-0 text-[9px] font-semibold uppercase text-indigo-300">
                          APP
                        </span>
                      </div>
                      {plugin.description && (
                        <p className="truncate text-[11px] text-muted-foreground">
                          {plugin.description}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {offlineUsers.length > 0 && (
              <div className="space-y-1">
                <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {t('offlineMembersHeader', { count: offlineUsers.length })}
                </div>

                {offlineUsers.map(
                  ({
                    user,
                    effectiveStatus,
                    primaryRoleLabel,
                    primaryRoleColor
                  }) => (
                    <User
                      key={user.id}
                      userId={user.id}
                      name={user.name}
                      banned={user.banned}
                      effectiveStatus={effectiveStatus}
                      primaryRoleLabel={primaryRoleLabel}
                      primaryRoleColor={primaryRoleColor}
                      screenShareChannelId={screenSharingChannelByUserId.get(
                        user.id
                      )}
                    />
                  )
                )}
              </div>
            )}

            {hasHiddenUsers && (
              <div className="px-2 py-1.5 text-xs text-muted-foreground">
                +{users.length - MAX_USERS_TO_SHOW} more...
              </div>
            )}
          </div>
        </div>
      </ResizableSidebar>
    );
  }
);

export { RightSidebar };
