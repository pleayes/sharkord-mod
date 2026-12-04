import { EmojiPicker } from '@/components/emoji-picker';
import { useRecentEmojis } from '@/components/emoji-picker/use-recent-emojis';
import { PluginSlotRenderer } from '@/components/plugin-slot-renderer';
import { Protect } from '@/components/protect';
import {
  shouldUseFallbackImage,
  withoutShadowedEmojis,
  type TEmojiItem
} from '@/components/tiptap-input/helpers';
import { openThreadSidebar } from '@/features/app/actions';
import { useIsShiftHeld } from '@/features/app/hooks';
import { requestConfirmation } from '@/features/dialogs/actions';
import { useCustomEmojis } from '@/features/server/emojis/hooks';
import { getTRPCClient } from '@/lib/trpc';
import { Permission, PluginSlot, TestId } from '@sharkord/shared';
import { IconButton } from '@sharkord/ui';
import {
  Check,
  Copy,
  MessageSquareText,
  Pencil,
  Pin,
  PinOff,
  Reply,
  Smile,
  Trash,
  Trash2
} from 'lucide-react';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

const MAX_QUICK_EMOJIS = 4;

const extractPlainText = (html?: string | null): string => {
  if (!html) return '';

  try {
    if (typeof DOMParser !== 'undefined') {
      const parsed = new DOMParser().parseFromString(html, 'text/html');

      return (parsed.body.textContent ?? '')
        .replace(/\u00a0/g, ' ')
        .trim();
    }
  } catch {
    // fallback below if DOMParser fails
  }

  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

type TMessageActionsProps = {
  messageId: number;
  channelId: number;
  messageContent?: string | null;
  onEdit: () => void;
  onReply?: () => void;
  canManage: boolean;
  editable: boolean;
  isThreadReply?: boolean;
  isPinned?: boolean;
  disablePin?: boolean;
};

type TQuickReactionButtonProps = {
  emoji: TEmojiItem;
  onSelect: (emoji: TEmojiItem) => void;
};

const QuickReactionButton = memo(
  ({ emoji, onSelect }: TQuickReactionButtonProps) => {
    const handleClick = useCallback(() => onSelect(emoji), [onSelect, emoji]);

    return (
      <button
        type="button"
        onClick={handleClick}
        className="w-6 h-6 flex items-center justify-center hover:bg-accent rounded-md transition-colors text-md"
        title={`:${emoji.shortcodes[0]}:`}
      >
        {emoji.emoji && !shouldUseFallbackImage(emoji) ? (
          <span>{emoji.emoji}</span>
        ) : emoji.fallbackImage ? (
          <img
            src={emoji.fallbackImage}
            alt={emoji.name}
            className="w-5 h-5 object-contain"
          />
        ) : (
          <span>{emoji.name}</span>
        )}
      </button>
    );
  }
);

const MessageActions = memo(
  ({
    onEdit,
    messageId,
    channelId,
    messageContent,
    canManage,
    editable,
    isThreadReply,
    isPinned,
    disablePin,
    onReply
  }: TMessageActionsProps) => {
    const { t } = useTranslation();
    const { recentEmojis } = useRecentEmojis();
    const customEmojis = useCustomEmojis();
    const [copied, setCopied] = useState(false);
    const copiedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const plainText = useMemo(
      () => extractPlainText(messageContent),
      [messageContent]
    );

    useEffect(() => {
      return () => {
        if (copiedTimeoutRef.current) {
          clearTimeout(copiedTimeoutRef.current);
        }
      };
    }, []);

    // a built-in picked before a custom emoji took its name would show itself
    // but react with the custom one
    const recentEmojisToShow = useMemo(() => {
      const reachableEmojis = withoutShadowedEmojis(recentEmojis, customEmojis);

      return reachableEmojis.slice(0, MAX_QUICK_EMOJIS);
    }, [recentEmojis, customEmojis]);

    const isShiftHeld = useIsShiftHeld();

    const pluginProps = useMemo(
      () => ({ messageId, channelId }),
      [messageId, channelId]
    );

    const onDeleteClick = useCallback(async () => {
      if (!isShiftHeld) {
        const choice = await requestConfirmation({
          title: t('deleteMessageTitle'),
          message: t('deleteMessageConfirm'),
          confirmLabel: t('deleteLabel'),
          cancelLabel: t('cancel')
        });

        if (!choice) return;
      }

      const trpc = getTRPCClient();
      try {
        await trpc.messages.delete.mutate({ messageId });
        toast.success(t('messageDeleted'));
      } catch {
        toast.error(t('failedDeleteMessage'));
      }
    }, [isShiftHeld, messageId, t]);

    const onEmojiSelect = useCallback(
      async (emoji: TEmojiItem) => {
        const trpc = getTRPCClient();

        try {
          await trpc.messages.toggleReaction.mutate({
            messageId,
            emoji: emoji.shortcodes[0]
          });
        } catch (error) {
          toast.error(t('failedAddReaction'));

          console.error('Error adding reaction:', error);
        }
      },
      [messageId, t]
    );

    const onReplyClick = useCallback(() => {
      openThreadSidebar(messageId, channelId);
    }, [messageId, channelId]);

    const onPinClick = useCallback(async () => {
      const trpc = getTRPCClient();

      try {
        await trpc.messages.togglePin.mutate({ messageId });

        toast.success(t('messagePinToggled'));
      } catch (error) {
        toast.error(t('failedTogglePin'));

        console.error('Error toggling pin status:', error);
      }
    }, [messageId, t]);

    const onCopyClick = useCallback(async () => {
      if (!plainText) return;

      try {
        await navigator.clipboard.writeText(plainText);
        setCopied(true);
        toast.success(t('messageTextCopied'));

        if (copiedTimeoutRef.current) {
          clearTimeout(copiedTimeoutRef.current);
        }

        copiedTimeoutRef.current = setTimeout(() => {
          setCopied(false);
        }, 1500);
      } catch {
        toast.error(t('failedCopyMessageText'));
      }
    }, [plainText, t]);

    return (
      <div className="absolute right-2 -top-4 z-20 hidden group-hover:flex [&:has([data-state=open])]:flex items-center gap-0.5 rounded-full border border-border/80 bg-popover/95 px-1.5 py-1 shadow-lg backdrop-blur-md transition-all">
        <Protect permission={Permission.REACT_TO_MESSAGES}>
          <div className="flex items-center gap-0.5 pr-1 border-r border-border/70">
            {recentEmojisToShow.map((emoji) => (
              <QuickReactionButton
                key={emoji.name}
                emoji={emoji}
                onSelect={onEmojiSelect}
              />
            ))}

            <EmojiPicker onEmojiSelect={onEmojiSelect}>
              <IconButton
                size="sm"
                variant="ghost"
                icon={Smile}
                title={t('addReaction')}
              />
            </EmojiPicker>
          </div>
        </Protect>

        {onReply && (
          <IconButton
            size="sm"
            variant="ghost"
            icon={Reply}
            onClick={onReply}
            title={t('replyToMessage')}
          />
        )}
        {!isThreadReply && (
          <IconButton
            size="sm"
            variant="ghost"
            icon={MessageSquareText}
            onClick={onReplyClick}
            title={t('replyInThread')}
            data-testid={TestId.MESSAGE_REPLY_IN_THREAD}
          />
        )}
        {canManage && (
          <IconButton
            size="sm"
            variant="ghost"
            icon={Pencil}
            onClick={onEdit}
            disabled={!editable}
            title={t('editMessage')}
          />
        )}
        {plainText && (
          <IconButton
            size="sm"
            variant="ghost"
            icon={copied ? Check : Copy}
            className={copied ? 'text-emerald-400' : undefined}
            onClick={onCopyClick}
            title={t('copyMessageText')}
          />
        )}
        {!disablePin && (
          <Protect permission={Permission.PIN_MESSAGES}>
            <IconButton
              size="sm"
              variant="ghost"
              icon={isPinned ? PinOff : Pin}
              onClick={onPinClick}
              title={isPinned ? t('unpinMessage') : t('pinMessage')}
            />
          </Protect>
        )}

        <PluginSlotRenderer
          slotId={PluginSlot.MESSAGE_ACTIONS}
          props={pluginProps}
        />

        {canManage && (
          <IconButton
            size="sm"
            variant="ghost"
            icon={isShiftHeld ? Trash2 : Trash}
            className={
              isShiftHeld
                ? 'text-destructive hover:text-destructive'
                : 'hover:text-destructive'
            }
            onClick={onDeleteClick}
            title={t('deleteMessageTitle')}
            data-testid={TestId.MESSAGE_DELETE}
          />
        )}
      </div>
    );
  }
);

export { MessageActions };
