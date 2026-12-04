import { openServerScreen } from '@/features/server-screens/actions';
import { useCurrentVoiceChannelId } from '@/features/server/channels/hooks';
import { useOwnUserCosmetics } from '@/features/server/cosmetics/hooks';
import { useChannelCan } from '@/features/server/hooks';
import { useOwnPublicUser } from '@/features/server/users/hooks';
import { useVoice } from '@/features/server/voice/hooks';
import { getCosmeticUrl } from '@/helpers/cosmetics';
import {
  getPresenceStatusI18nKey,
  resolveEffectiveUserStatus
} from '@/helpers/presence';
import { cn } from '@/lib/utils';
import { ChannelPermission, TestId } from '@sharkord/shared';
import { Button } from '@sharkord/ui';
import {
  HeadphoneOff,
  Headphones,
  Mic,
  MicOff,
  Settings,
  Volume2
} from 'lucide-react';
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties
} from 'react';
import { useTranslation } from 'react-i18next';
import { ServerScreen } from '../server-screens/screens';
import { UserAvatar } from '../user-avatar';
import { UserPopover } from '../user-popover';

const computeDynamicUsernameFontSize = (
  name: string,
  availableWidth: number
): number => {
  const length = Math.max(1, name.length);
  let fontSize = 13.5;

  if (length > 22) {
    fontSize = 10;
  } else if (length > 17) {
    fontSize = 10.5;
  } else if (length > 13) {
    fontSize = 11.5;
  } else if (length > 9) {
    fontSize = 12.5;
  }

  if (availableWidth > 0) {
    const fittingSize = availableWidth / (length * 0.56);

    fontSize = Math.min(fontSize, fittingSize);
  }

  return Math.round(Math.max(9.5, Math.min(13.5, fontSize)) * 10) / 10;
};

const UserControl = memo(() => {
  const { t } = useTranslation('sidebar');
  const { t: tCommon } = useTranslation('common');
  const ownPublicUser = useOwnPublicUser();
  const ownCosmetics = useOwnUserCosmetics();
  const currentVoiceChannelId = useCurrentVoiceChannelId();
  const { ownVoiceState, toggleMic, toggleSound } = useVoice();
  const channelCan = useChannelCan(currentVoiceChannelId);
  const textContainerRef = useRef<HTMLDivElement | null>(null);
  const [nameContainerWidth, setNameContainerWidth] = useState(0);

  const hasOwnUser = Boolean(ownPublicUser);

  useEffect(() => {
    const el = textContainerRef.current;

    if (!el) return;

    const updateWidth = () => {
      setNameContainerWidth(el.clientWidth);
    };

    updateWidth();

    if (typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(updateWidth);

    observer.observe(el);

    return () => observer.disconnect();
  }, [hasOwnUser]);

  const handleSettingsClick = useCallback(() => {
    openServerScreen(ServerScreen.USER_SETTINGS);
  }, []);

  const username = ownPublicUser?.name ?? '';
  const usernameFontSize = useMemo(
    () => computeDynamicUsernameFontSize(username, nameContainerWidth),
    [nameContainerWidth, username]
  );

  let micTitle = ownVoiceState.micMuted ? t('unmuteMic') : t('muteMic');

  if (ownVoiceState.serverMuted) {
    micTitle = t('common:mutedByModerator');
  }

  if (!ownPublicUser) return null;

  const nameplateUrl = getCosmeticUrl('nameplates', ownCosmetics.nameplate);
  const nameplateStyle: CSSProperties = {
    objectPosition: `${ownCosmetics.nameplatePosX}% ${ownCosmetics.nameplatePosY}%`
  };
  const effectiveStatus = resolveEffectiveUserStatus(
    ownPublicUser.status,
    ownCosmetics.presenceStatus,
    true
  );
  const customStatusDisplay = [
    ownCosmetics.customStatusEmoji,
    ownCosmetics.customStatusText
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="relative flex h-[56px] items-center justify-between gap-1.5 overflow-hidden px-2">
      {nameplateUrl && (
        <>
          <img
            src={nameplateUrl}
            alt=""
            aria-hidden="true"
            style={nameplateStyle}
            className="pointer-events-none absolute inset-0 z-0 size-full select-none object-cover"
          />
          <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-zinc-950/15 via-zinc-950/60 to-zinc-950/92" />
        </>
      )}
      <UserPopover userId={ownPublicUser.id}>
        <div className="relative z-10 flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg px-1 py-1 transition-colors hover:bg-white/[0.06]">
          <div className="shrink-0 p-0.5">
            <UserAvatar
              userId={ownPublicUser.id}
              className="h-8 w-8"
              showUserPopover={false}
              statusOverride={effectiveStatus}
            />
          </div>
          <div
            ref={textContainerRef}
            className="flex min-w-0 flex-1 flex-col justify-center overflow-hidden"
          >
            <span
              title={ownPublicUser.name}
              style={{ fontSize: `${usernameFontSize}px` }}
              className={cn(
                'truncate font-semibold leading-tight text-foreground',
                usernameFontSize <= 11 && 'tracking-tight',
                nameplateUrl &&
                  'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]'
              )}
            >
              {ownPublicUser.name}
            </span>
            {currentVoiceChannelId ? (
              <span
                className={cn(
                  'flex items-center gap-1 truncate text-[11px] font-medium leading-tight text-emerald-400',
                  nameplateUrl && 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]'
                )}
              >
                <Volume2 className="h-3 w-3 shrink-0" />
                <span className="truncate">{t('inVoiceChannel')}</span>
              </span>
            ) : (
              <span
                className={cn(
                  'truncate text-[11px] leading-tight text-muted-foreground',
                  nameplateUrl &&
                    'text-white/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]'
                )}
              >
                {customStatusDisplay ||
                  tCommon(getPresenceStatusI18nKey(effectiveStatus))}
              </span>
            )}
          </div>
        </div>
      </UserPopover>

      <div
        className={cn(
          'relative z-10 flex shrink-0 items-center gap-0.5',
          nameplateUrl && 'rounded-lg bg-zinc-950/50 p-0.5 backdrop-blur-[2px]'
        )}
      >
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            'h-7 w-7 hover:bg-white/10',
            ownVoiceState.micMuted
              ? 'bg-red-500/15 text-red-400 hover:bg-red-500/25 hover:text-red-300'
              : nameplateUrl
                ? 'text-white/90 hover:text-white'
                : 'text-muted-foreground hover:text-foreground'
          )}
          onClick={toggleMic}
          title={micTitle}
          disabled={
            !channelCan(ChannelPermission.SPEAK) ||
            ownVoiceState.soundMuted ||
            ownVoiceState.serverMuted
          }
        >
          {ownVoiceState.micMuted ? (
            <MicOff className="h-4 w-4" />
          ) : (
            <Mic className="h-4 w-4" />
          )}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className={cn(
            'h-7 w-7 hover:bg-white/10',
            ownVoiceState.soundMuted
              ? 'bg-red-500/15 text-red-400 hover:bg-red-500/25 hover:text-red-300'
              : nameplateUrl
                ? 'text-white/90 hover:text-white'
                : 'text-muted-foreground hover:text-foreground'
          )}
          onClick={toggleSound}
          title={ownVoiceState.soundMuted ? t('undeafen') : t('deafen')}
        >
          {ownVoiceState.soundMuted ? (
            <HeadphoneOff className="h-4 w-4" />
          ) : (
            <Headphones className="h-4 w-4" />
          )}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className={cn(
            'h-7 w-7 hover:bg-white/10',
            nameplateUrl
              ? 'text-white/90 hover:text-white'
              : 'text-muted-foreground hover:text-foreground'
          )}
          data-testid={TestId.USER_SETTINGS_TRIGGER}
          onClick={handleSettingsClick}
          title={t('userSettings')}
        >
          <Settings className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
});

export { UserControl };
