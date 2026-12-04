import { PinnedCardType } from '@/components/channel-view/voice/hooks/use-pin-card-controller';
import { PluginAvatar } from '@/components/plugin-avatar';
import { UserAvatar } from '@/components/user-avatar';
import { UserPopover } from '@/components/user-popover';
import { channelsMapSelector } from '@/features/server/channels/selectors';
import { pluginsMetadataSelector } from '@/features/server/plugins/selectors';
import {
  ownUserIdSelector,
  usersMapSelector
} from '@/features/server/users/selectors';
import { setPinnedCard } from '@/features/server/voice/actions';
import {
  externalStreamsMapSelector,
  voiceMapSelector
} from '@/features/server/voice/selectors';
import type { IRootState } from '@/features/store';
import {
  isOnlineEffectiveStatus,
  resolveEffectiveUserStatus
} from '@/helpers/presence';
import { useSelectChannel } from '@/hooks/use-select-channel';
import { DELETED_USER_IDENTITY_AND_NAME } from '@sharkord/shared';
import { ChevronDown, ChevronRight, Monitor, Radio, Volume2 } from 'lucide-react';
import { memo, useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';

type TActivityEntry =
  | {
      kind: 'external';
      key: string;
      title: string;
      subtitle: string;
      avatarUrl?: string;
      pluginName?: string;
    }
  | {
      kind: 'voice';
      key: string;
      channelId: number;
      userId: number;
      title: string;
      subtitle: string;
      isStreaming: boolean;
      isScreenSharing: boolean;
    }
  | {
      kind: 'status';
      key: string;
      userId: number;
      title: string;
      subtitle: string;
      emoji: string | null;
    };

const ActivitySection = memo(() => {
  const { t } = useTranslation('sidebar');
  const selectChannel = useSelectChannel();
  const [expanded, setExpanded] = useState(true);

  const handleWatchStream = useCallback(
    async (
      e: React.MouseEvent<HTMLButtonElement>,
      channelId: number,
      userId: number
    ) => {
      e.stopPropagation();
      e.preventDefault();

      await selectChannel(channelId);
      setPinnedCard({
        id: `screen-share-${userId}`,
        type: PinnedCardType.SCREEN_SHARE,
        userId
      });
    },
    [selectChannel]
  );

  const voiceMap = useSelector(voiceMapSelector);
  const externalStreamsMap = useSelector(externalStreamsMapSelector);
  const channelsMap = useSelector(channelsMapSelector);
  const usersMap = useSelector(usersMapSelector);
  const ownUserId = useSelector(ownUserIdSelector);
  const pluginsMetadata = useSelector(pluginsMetadataSelector);
  const userCosmeticsMap = useSelector(
    (state: IRootState) => state.server.userCosmetics
  );

  const entries = useMemo<TActivityEntry[]>(() => {
    const items: TActivityEntry[] = [];
    const usersWithVoiceActivity = new Set<number>();

    for (const [channelIdKey, streamsById] of Object.entries(
      externalStreamsMap
    )) {
      const channelId = Number(channelIdKey);
      const channelName = channelsMap[channelId]?.name ?? 'Voice';

      for (const [streamId, stream] of Object.entries(streamsById || {})) {
        const pluginMeta = stream.pluginId
          ? pluginsMetadata.find((p) => p.pluginId === stream.pluginId)
          : undefined;

        items.push({
          kind: 'external',
          key: `ext-${channelId}-${streamId}`,
          title: stream.title || pluginMeta?.name || t('externalStream'),
          subtitle: channelName,
          avatarUrl: stream.avatarUrl ?? pluginMeta?.avatarUrl,
          pluginName: pluginMeta?.name
        });
      }
    }

    for (const [channelIdKey, channelVoice] of Object.entries(voiceMap)) {
      const channelId = Number(channelIdKey);
      const channelName = channelsMap[channelId]?.name ?? 'Voice';

      for (const [userIdKey, voiceUser] of Object.entries(
        channelVoice?.users || {}
      )) {
        const userId = Number(userIdKey);
        const user = usersMap[userId];

        if (!user || user.name === DELETED_USER_IDENTITY_AND_NAME) continue;

        usersWithVoiceActivity.add(userId);

        const isStreaming = Boolean(
          voiceUser.sharingScreen || voiceUser.webcamEnabled
        );

        items.push({
          kind: 'voice',
          key: `voice-${channelId}-${userId}`,
          channelId,
          userId,
          title: user.name,
          subtitle: isStreaming
            ? t('activityStreamingIn', { channel: channelName })
            : t('activityInVoice', { channel: channelName }),
          isStreaming,
          isScreenSharing: Boolean(voiceUser.sharingScreen)
        });
      }
    }

    for (const user of Object.values(usersMap)) {
      if (
        user.name === DELETED_USER_IDENTITY_AND_NAME ||
        usersWithVoiceActivity.has(user.id)
      ) {
        continue;
      }

      const cosmetics = userCosmeticsMap[user.id];
      const effectiveStatus = resolveEffectiveUserStatus(
        user.status,
        cosmetics?.presenceStatus,
        user.id === ownUserId
      );

      if (!isOnlineEffectiveStatus(effectiveStatus)) continue;

      if (!cosmetics?.customStatusText && !cosmetics?.customStatusEmoji) {
        continue;
      }

      items.push({
        kind: 'status',
        key: `status-${user.id}`,
        userId: user.id,
        title: user.name,
        subtitle: cosmetics.customStatusText ?? '',
        emoji: cosmetics.customStatusEmoji
      });
    }

    return items.slice(0, 8);
  }, [
    channelsMap,
    externalStreamsMap,
    ownUserId,
    pluginsMetadata,
    t,
    userCosmeticsMap,
    usersMap,
    voiceMap
  ]);

  return (
    <div className="mx-2 mt-2 rounded-xl border border-white/10 bg-zinc-950/60">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground transition hover:text-foreground"
      >
        <span className="flex items-center gap-1.5">
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
          <span>{t('activityHeader')}</span>
        </span>
        <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-foreground">
          {entries.length}
        </span>
      </button>

      {expanded && (
        <div className="space-y-1.5 px-2 pb-2.5">
          {entries.length === 0 ? (
            <p className="rounded-lg border border-dashed border-white/10 px-2.5 py-2 text-xs text-muted-foreground">
              {t('noActiveActivity')}
            </p>
          ) : (
            entries.map((entry) => {
              if (entry.kind === 'external') {
                return (
                  <div
                    key={entry.key}
                    className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-black/45 px-2.5 py-2"
                  >
                    <PluginAvatar
                      name={entry.pluginName ?? entry.title}
                      avatarUrl={entry.avatarUrl}
                      className="h-7 w-7 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-semibold text-foreground">
                          {entry.title}
                        </span>
                        <span className="shrink-0 rounded border border-indigo-400/30 bg-indigo-500/20 px-1 py-0 text-[9px] font-semibold uppercase text-indigo-300">
                          APP
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Radio className="h-3 w-3 shrink-0 text-emerald-400" />
                        <span className="truncate">{entry.subtitle}</span>
                      </div>
                    </div>
                  </div>
                );
              }

              if (entry.kind === 'voice') {
                return (
                  <UserPopover key={entry.key} userId={entry.userId}>
                    <div className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-white/10 bg-black/45 px-2.5 py-2 transition hover:border-white/20 hover:bg-white/[0.04]">
                      <UserAvatar
                        userId={entry.userId}
                        className="h-7 w-7"
                        showStatusBadge={true}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-semibold text-foreground">
                            {entry.title}
                          </span>
                          {entry.isScreenSharing && (
                            <button
                              type="button"
                              onClick={(e) =>
                                void handleWatchStream(
                                  e,
                                  entry.channelId,
                                  entry.userId
                                )
                              }
                              title={t('watchStream')}
                              className="ml-auto shrink-0 rounded-full bg-red-600 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white shadow-xs transition hover:bg-red-500"
                            >
                              {t('liveBadge')}
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                          {entry.isStreaming ? (
                            <Monitor className="h-3 w-3 shrink-0 text-rose-400" />
                          ) : (
                            <Volume2 className="h-3 w-3 shrink-0 text-emerald-400" />
                          )}
                          <span className="truncate">{entry.subtitle}</span>
                        </div>
                      </div>
                    </div>
                  </UserPopover>
                );
              }

              return (
                <UserPopover key={entry.key} userId={entry.userId}>
                  <div className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-white/10 bg-black/45 px-2.5 py-2 transition hover:border-white/20 hover:bg-white/[0.04]">
                    <UserAvatar
                      userId={entry.userId}
                      className="h-7 w-7"
                      showStatusBadge={true}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold text-foreground">
                        {entry.title}
                      </div>
                      <div className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                        {entry.emoji && (
                          <span className="shrink-0">{entry.emoji}</span>
                        )}
                        <span className="truncate">{entry.subtitle}</span>
                      </div>
                    </div>
                  </div>
                </UserPopover>
              );
            })
          )}
        </div>
      )}
    </div>
  );
});

ActivitySection.displayName = 'ActivitySection';

export { ActivitySection };
