import { UserAvatar } from '@/components/user-avatar';
import { PinnedCardType } from '@/components/channel-view/voice/hooks/use-pin-card-controller';
import { useStreamVolumeControl } from '@/components/voice-provider/hooks/use-stream-volume-control';
import { useCan } from '@/features/server/hooks';
import type { TVoiceUser } from '@/features/server/types';
import { useIsOwnUser } from '@/features/server/users/hooks';
import { setPinnedCard } from '@/features/server/voice/actions';
import { useSpeakingState } from '@/features/server/voice/hooks';
import { useSelectChannel } from '@/hooks/use-select-channel';
import { Permission, PluginSlot } from '@sharkord/shared';
import { cn } from '@sharkord/ui';
import {
  HeadphoneOff,
  Headphones,
  Mic,
  MicOff,
  Monitor,
  Video,
  VolumeX
} from 'lucide-react';
import { memo, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { PluginSlotRenderer } from '../plugin-slot-renderer';
import { UserPopover } from '../user-popover';
import { VOICE_USER_DND_MIME } from './helpers';
import { StreamContextMenu } from './stream-context-menu';

type TVoiceUserProps = {
  userId: number;
  channelId: number;
  user: TVoiceUser;
  isOwnChannel?: boolean;
};

const VoiceUser = memo(
  ({ user, channelId, isOwnChannel = false }: TVoiceUserProps) => {
    const { t } = useTranslation('common');
    const { t: tSidebar } = useTranslation('sidebar');
    const selectChannel = useSelectChannel();
    const isOwnUser = useIsOwnUser(user.id);
    const { isMuted } = useStreamVolumeControl({
      type: 'user',
      userId: user.id
    });
    const { isActivelySpeaking, speakingEffectClass } = useSpeakingState(
      user.id
    );
    const can = useCan();
    const shouldShowMuteIndicator = isOwnChannel && !isOwnUser && isMuted;
    const canMove = !isOwnUser && can(Permission.MOVE_MEMBERS);
    const micTitle = user.state.serverMuted ? t('mutedByModerator') : undefined;

    const pluginSlotProps = useMemo(
      () => ({ channelId, userId: user.id }),
      [channelId, user.id]
    );

    const handleDragStart = useCallback(
      (e: React.DragEvent<HTMLDivElement>) => {
        e.dataTransfer.setData(VOICE_USER_DND_MIME, String(user.id));
        e.dataTransfer.effectAllowed = 'move';
      },
      [user.id]
    );

    const handleWatchStream = useCallback(
      async (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        e.preventDefault();

        await selectChannel(channelId);
        setPinnedCard({
          id: `screen-share-${user.id}`,
          type: PinnedCardType.SCREEN_SHARE,
          userId: user.id
        });
      },
      [channelId, selectChannel, user.id]
    );

    const userRow = (
      <div
        draggable={canMove}
        onDragStart={canMove ? handleDragStart : undefined}
        className={cn(
          'flex items-center gap-2 px-2 py-1 rounded hover:bg-accent/30 text-sm',
          canMove && 'cursor-grab active:cursor-grabbing'
        )}
      >
        <span
          className={cn(
            'relative flex rounded-full transition-shadow duration-150',
            isActivelySpeaking &&
              cn(
                speakingEffectClass,
                'ring-2 ring-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]'
              )
          )}
        >
          <UserAvatar
            userId={user.id}
            className="h-5 w-5"
            showUserPopover={true}
            showStatusBadge={false}
          />
        </span>

        <span
          className={cn(
            'flex-1 truncate text-xs transition-colors',
            isActivelySpeaking
              ? 'font-medium text-foreground'
              : 'text-muted-foreground'
          )}
        >
          {user.name}
        </span>

        <PluginSlotRenderer
          slotId={PluginSlot.VOICE_USER_ROW}
          props={pluginSlotProps}
        />

        {user.state.sharingScreen && (
          <button
            type="button"
            onClick={(e) => void handleWatchStream(e)}
            title={tSidebar('watchStream')}
            className="shrink-0 rounded-full bg-red-600 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white shadow-xs transition hover:bg-red-500"
          >
            {tSidebar('liveBadge')}
          </button>
        )}

        <div className="flex items-center gap-1 opacity-60">
          {shouldShowMuteIndicator && (
            <VolumeX className="h-3 w-3 text-red-500" />
          )}

          <div title={micTitle}>
            {user.state.micMuted ? (
              <MicOff
                className={cn(
                  'h-3 w-3',
                  user.state.serverMuted ? 'text-orange-500' : 'text-red-500'
                )}
              />
            ) : (
              <Mic className="h-3 w-3 text-green-500" />
            )}
          </div>

          <div>
            {user.state.soundMuted ? (
              <HeadphoneOff className="h-3 w-3 text-red-500" />
            ) : (
              <Headphones className="h-3 w-3 text-green-500" />
            )}
          </div>

          {user.state.webcamEnabled && (
            <Video className="h-3 w-3 text-blue-500" />
          )}

          {user.state.sharingScreen && (
            <Monitor className="h-3 w-3 text-purple-500" />
          )}
        </div>
      </div>
    );

    if (isOwnUser || !isOwnChannel) {
      return <UserPopover userId={user.id}>{userRow}</UserPopover>;
    }

    return (
      <StreamContextMenu type="user" userId={user.id} name={user.name}>
        <UserPopover userId={user.id}>{userRow}</UserPopover>
      </StreamContextMenu>
    );
  }
);

export { VoiceUser };
