import { toggleVoiceChatSidebar } from '@/features/app/actions';
import {
  useChannelById,
  useCurrentVoiceChannelId
} from '@/features/server/channels/hooks';
import { useOwnUserCosmetics } from '@/features/server/cosmetics/hooks';
import { useChannelCan, useServerName } from '@/features/server/hooks';
import { leaveVoice } from '@/features/server/voice/actions';
import {
  useVoice,
  useVoiceChannelExternalStreamsList
} from '@/features/server/voice/hooks';
import { useSelectChannel } from '@/hooks/use-select-channel';
import { cn } from '@/lib/utils';
import { ChannelPermission, PluginSlot } from '@sharkord/shared';
import { Button } from '@sharkord/ui';
import {
  AlertTriangle,
  Gamepad2,
  Loader2,
  MessageSquare,
  Monitor,
  MonitorOff,
  PhoneOff,
  Video,
  VideoOff,
  Wifi,
  WifiOff
} from 'lucide-react';
import { memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ExternalAudioStreams } from '../channel-view/voice/external-audio-streams';
import { VoiceAudioStreams } from '../channel-view/voice/voice-audio-streams';
import { PluginSlotRenderer } from '../plugin-slot-renderer';
import { StatsPopover } from './stats-popover';

const VoiceControl = memo(() => {
  const { t } = useTranslation('sidebar');
  const voiceChannelId = useCurrentVoiceChannelId();
  const voiceChannel = useChannelById(voiceChannelId ?? 0);
  const serverName = useServerName();
  const ownCosmetics = useOwnUserCosmetics();
  const externalStreams = useVoiceChannelExternalStreamsList(
    voiceChannelId ?? 0
  );
  const channelCan = useChannelCan(voiceChannelId);
  const selectChannel = useSelectChannel();
  const {
    ownVoiceState,
    toggleWebcam,
    toggleScreenShare,
    connectionStatus,
    isScreenShareSupported
  } = useVoice();

  const connectionInfo = useMemo(() => {
    switch (connectionStatus) {
      case 'connecting':
        return {
          icon: <Loader2 className="h-4 w-4 animate-spin text-yellow-500" />,
          text: t('voiceConnecting'),
          color: 'text-yellow-500'
        };
      case 'connected':
        return {
          icon: <Wifi className="h-4 w-4 text-emerald-400" />,
          text: t('voiceConnected'),
          color: 'text-emerald-400'
        };
      case 'failed':
        return {
          icon: <AlertTriangle className="h-4 w-4 text-red-500" />,
          text: t('voiceFailed'),
          color: 'text-red-500'
        };
      case 'disconnected':
      default:
        return {
          icon: <WifiOff className="h-4 w-4 text-red-500" />,
          text: t('voiceDisconnected'),
          color: 'text-red-500'
        };
    }
  }, [connectionStatus, t]);

  const pluginSlotProps = useMemo(
    () => (voiceChannelId ? { channelId: voiceChannelId } : undefined),
    [voiceChannelId]
  );

  const customActivityText = ownCosmetics.customStatusText?.trim() ?? '';
  const customActivityEmoji = ownCosmetics.customStatusEmoji?.trim() ?? '';
  const activeExternalStream = voiceChannelId ? externalStreams[0] : undefined;
  const activityLabel = activeExternalStream?.title || customActivityText;
  const hasActivityBar = Boolean(activityLabel);

  if (!voiceChannelId && !hasActivityBar) {
    return null;
  }

  return (
    <>
      {voiceChannelId && (
        <>
          <VoiceAudioStreams channelId={voiceChannelId} />
          <ExternalAudioStreams channelId={voiceChannelId} />
        </>
      )}

      {hasActivityBar && (
        <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-secondary/25 px-2.5 py-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {!activeExternalStream && customActivityEmoji ? (
              <span className="shrink-0 text-sm leading-none">
                {customActivityEmoji}
              </span>
            ) : (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-400">
                <Gamepad2 className="h-3.5 w-3.5" />
              </span>
            )}
            <span
              title={activityLabel}
              className="truncate text-xs font-medium text-foreground"
            >
              {activityLabel}
            </span>
          </div>

          {voiceChannelId && isScreenShareSupported && (
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                'h-7 w-7 shrink-0 rounded-md transition-colors',
                ownVoiceState.sharingScreen
                  ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                  : 'bg-secondary/80 text-muted-foreground hover:bg-secondary hover:text-foreground'
              )}
              onClick={toggleScreenShare}
              title={
                ownVoiceState.sharingScreen
                  ? t('stopScreenShare')
                  : t('startScreenShare')
              }
              disabled={!channelCan(ChannelPermission.SHARE_SCREEN)}
            >
              {ownVoiceState.sharingScreen ? (
                <Monitor className="h-3.5 w-3.5" />
              ) : (
                <MonitorOff className="h-3.5 w-3.5" />
              )}
            </Button>
          )}
        </div>
      )}

      {voiceChannelId && (
        <div className="space-y-2 border-b border-border/60 bg-secondary/20 px-2.5 py-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <StatsPopover>
                <div className="inline-flex max-w-full cursor-pointer items-center gap-1.5 transition-opacity hover:opacity-85">
                  {connectionInfo.icon}
                  <span
                    className={cn(
                      'truncate text-xs font-semibold leading-tight',
                      connectionInfo.color
                    )}
                  >
                    {connectionInfo.text}
                  </span>
                </div>
              </StatsPopover>
              <button
                type="button"
                onClick={() => void selectChannel(voiceChannelId)}
                className="mt-0.5 block w-full truncate text-left text-[11px] leading-tight text-muted-foreground transition-colors hover:text-foreground hover:underline"
              >
                {voiceChannel?.name
                  ? `${voiceChannel.name} / ${serverName}`
                  : serverName}
              </button>
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0 rounded-lg text-muted-foreground transition-colors hover:bg-red-500/15 hover:text-red-400"
              onClick={() => leaveVoice({ reason: 'user_disconnect_button' })}
              title={t('disconnectVoice')}
            >
              <PhoneOff className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                'h-8 flex-1 rounded-lg transition-all duration-200',
                ownVoiceState.webcamEnabled
                  ? 'border border-emerald-500/35 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 hover:text-emerald-200'
                  : 'bg-secondary/80 text-muted-foreground hover:bg-secondary hover:text-foreground'
              )}
              onClick={toggleWebcam}
              title={
                ownVoiceState.webcamEnabled
                  ? t('turnOffCamera')
                  : t('turnOnCamera')
              }
              disabled={!channelCan(ChannelPermission.WEBCAM)}
            >
              {ownVoiceState.webcamEnabled ? (
                <Video className="h-4 w-4" />
              ) : (
                <VideoOff className="h-4 w-4" />
              )}
            </Button>

            {isScreenShareSupported && (
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  'h-8 flex-1 rounded-lg transition-all duration-200',
                  ownVoiceState.sharingScreen
                    ? 'border border-emerald-500/35 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 hover:text-emerald-200'
                    : 'bg-secondary/80 text-muted-foreground hover:bg-secondary hover:text-foreground'
                )}
                onClick={toggleScreenShare}
                title={
                  ownVoiceState.sharingScreen
                    ? t('stopScreenShare')
                    : t('startScreenShare')
                }
                disabled={!channelCan(ChannelPermission.SHARE_SCREEN)}
              >
                {ownVoiceState.sharingScreen ? (
                  <Monitor className="h-4 w-4" />
                ) : (
                  <MonitorOff className="h-4 w-4" />
                )}
              </Button>
            )}

            <Button
              variant="ghost"
              size="sm"
              className="h-8 flex-1 rounded-lg bg-secondary/80 text-muted-foreground transition-all duration-200 hover:bg-secondary hover:text-foreground"
              onClick={() => toggleVoiceChatSidebar(voiceChannelId)}
              title={t('voiceChatQuickAction')}
            >
              <MessageSquare className="h-4 w-4" />
            </Button>

            <PluginSlotRenderer
              slotId={PluginSlot.VOICE_CONTROLS}
              props={pluginSlotProps}
            />
          </div>
        </div>
      )}
    </>
  );
});

export { VoiceControl };
