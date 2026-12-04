import { LeftSidebar } from '@/components/left-sidebar';
import { ModViewSheet } from '@/components/mod-view-sheet';
import { Protect } from '@/components/protect';
import { RightSidebar } from '@/components/right-sidebar';
import { ThreadSidebar } from '@/components/thread-sidebar';
import { TopBar } from '@/components/top-bar';
import { VoiceChatSidebar } from '@/components/voice-chat-sidebar';
import { VoiceProvider } from '@/components/voice-provider';
import { useSelectedDmChannelId, useThreadSidebar } from '@/features/app/hooks';
import { setDmsOpen } from '@/features/server/actions';
import { setSelectedChannelId } from '@/features/server/channels/actions';
import { setUserCosmetics } from '@/features/server/cosmetics/actions';
import { useOwnUserCosmetics } from '@/features/server/cosmetics/hooks';
import { useDmsOpen, usePublicServerSettings } from '@/features/server/hooks';
import { useOwnUserId } from '@/features/server/users/hooks';
import {
  getLocalStorageItemBool,
  LocalStorageKey,
  setLocalStorageItemBool
} from '@/helpers/storage';
import { useSwipeGestures } from '@/hooks/use-swipe-gestures';
import { getTRPCClient } from '@/lib/trpc';
import { cn } from '@/lib/utils';
import { Permission, TestId } from '@sharkord/shared';
import { Radio } from 'lucide-react';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ContentWrapper } from './content-wrapper';
import { PreventBrowser } from './prevent-browser';

const ServerView = memo(() => {
  const { t } = useTranslation('common');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileUsersOpen, setIsMobileUsersOpen] = useState(false);
  const [isDesktopRightSidebarOpen, setIsDesktopRightSidebarOpen] = useState(
    getLocalStorageItemBool(LocalStorageKey.RIGHT_SIDEBAR_STATE, true)
  );
  const dmsOpen = useDmsOpen();
  const selectedDmChannelId = useSelectedDmChannelId();
  const publicSettings = usePublicServerSettings();
  const ownUserId = useOwnUserId();
  const ownCosmetics = useOwnUserCosmetics();
  const previousServerChannelIdRef = useRef<number | undefined>(undefined);
  const { isOpen: isThreadSidebarOpen } = useThreadSidebar();

  const handleDisableStreamerMode = useCallback(async () => {
    if (ownUserId === undefined) return;

    const nextPrefs = {
      ...ownCosmetics.appearancePrefs,
      streamerModeEnabled: false
    };

    setUserCosmetics(ownUserId, {
      ...ownCosmetics,
      appearancePrefs: nextPrefs
    });

    try {
      const trpc = getTRPCClient();
      const saved = await trpc.cosmetics.updateProfileExtras.mutate({
        appearancePrefs: { streamerModeEnabled: false }
      });

      setUserCosmetics(ownUserId, saved);
    } catch {
      // keep optimistic toggle if offline
    }
  }, [ownCosmetics, ownUserId]);

  const handleDesktopRightSidebarToggle = useCallback(() => {
    setIsDesktopRightSidebarOpen((prev) => !prev);
    setLocalStorageItemBool(
      LocalStorageKey.RIGHT_SIDEBAR_STATE,
      !isDesktopRightSidebarOpen
    );
  }, [isDesktopRightSidebarOpen]);

  const handleSwipeRight = useCallback(() => {
    if (isMobileMenuOpen || isMobileUsersOpen) {
      setIsMobileMenuOpen(false);
      setIsMobileUsersOpen(false);
      return;
    }

    setIsMobileMenuOpen(true);
  }, [isMobileMenuOpen, isMobileUsersOpen]);

  const handleSwipeLeft = useCallback(() => {
    if (isMobileMenuOpen || isMobileUsersOpen) {
      setIsMobileMenuOpen(false);
      setIsMobileUsersOpen(false);

      return;
    }

    setIsMobileUsersOpen(true);
  }, [isMobileMenuOpen, isMobileUsersOpen]);

  const swipeHandlers = useSwipeGestures({
    onSwipeRight: handleSwipeRight,
    onSwipeLeft: handleSwipeLeft
  });

  useEffect(() => {
    if (publicSettings?.directMessagesEnabled === false && dmsOpen) {
      setDmsOpen(false);

      if (previousServerChannelIdRef.current) {
        setSelectedChannelId(previousServerChannelIdRef.current);
      }
    }
  }, [publicSettings?.directMessagesEnabled, dmsOpen]);

  return (
    <VoiceProvider>
      <div
        data-testid={TestId.SERVER_VIEW}
        className="flex h-dvh flex-col bg-background text-foreground"
        style={{ backgroundImage: 'var(--ui-surface-gradient, none)' }}
        {...swipeHandlers}
      >
        <TopBar
          onToggleRightSidebar={handleDesktopRightSidebarToggle}
          isOpen={isDesktopRightSidebarOpen}
        />
        {ownCosmetics.appearancePrefs.streamerModeEnabled && (
          <div className="flex items-center justify-between gap-2 border-b border-violet-500/30 bg-violet-600/20 px-4 py-1.5 text-xs text-violet-100">
            <div className="flex items-center gap-2 min-w-0">
              <Radio className="h-3.5 w-3.5 shrink-0 text-violet-300" />
              <span className="truncate font-medium">
                {t('streamerModeBanner')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void handleDisableStreamerMode()}
              className="shrink-0 rounded-md border border-violet-400/40 bg-violet-500/25 px-2.5 py-0.5 text-[11px] font-semibold transition hover:bg-violet-500/40"
            >
              {t('disableStreamerMode')}
            </button>
          </div>
        )}
        <div className="relative flex min-h-0 flex-1 overflow-hidden md:gap-2 md:p-2">
          <PreventBrowser />

          {isMobileMenuOpen && (
            <div
              className="md:hidden fixed inset-0 bg-black/50 z-30"
              onClick={() => setIsMobileMenuOpen(false)}
            />
          )}

          {isMobileUsersOpen && (
            <div
              className="lg:hidden fixed inset-0 bg-black/50 z-30"
              onClick={() => setIsMobileUsersOpen(false)}
            />
          )}

          <LeftSidebar
            className={cn(
              'md:relative md:flex fixed inset-0 left-0 h-full z-40 md:z-0 transition-transform duration-300 ease-in-out',
              isMobileMenuOpen
                ? 'translate-x-0'
                : '-translate-x-full md:translate-x-0'
            )}
          />

          <ContentWrapper
            isDmMode={dmsOpen}
            selectedDmChannelId={selectedDmChannelId}
          />

          <VoiceChatSidebar />

          <ThreadSidebar isOpen={isThreadSidebarOpen} />

          <RightSidebar
            className={cn(
              'fixed top-0 bottom-0 right-0 h-full z-40',
              'lg:relative lg:z-0',
              isMobileUsersOpen
                ? 'translate-x-0 lg:translate-x-0'
                : 'translate-x-full lg:translate-x-0'
            )}
            isOpen={isMobileUsersOpen || isDesktopRightSidebarOpen}
          />

          <Protect permission={Permission.MANAGE_USERS}>
            <ModViewSheet />
          </Protect>
        </div>
      </div>
    </VoiceProvider>
  );
});

export { ServerView };
