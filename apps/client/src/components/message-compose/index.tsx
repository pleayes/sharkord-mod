import { EmojiPicker } from '@/components/emoji-picker';
import { PluginSlotRenderer } from '@/components/plugin-slot-renderer';
import { useTheme } from '@/components/theme-provider';
import type { TTiptapInputHandle } from '@/components/tiptap-input';
import { TiptapInput } from '@/components/tiptap-input';
import type { TEmojiItem } from '@/components/tiptap-input/helpers';
import { LocalStorageKey } from '@/helpers/storage';
import type { MouseEvent as ReactMouseEvent } from 'react';

import { findMissingRequiredCommandArg } from '@/components/tiptap-input/extensions/commands/helpers';
import { useChannelById } from '@/features/server/channels/hooks';
import {
  useCan,
  useChannelCan,
  usePublicServerSettings
} from '@/features/server/hooks';
import { useFlatPluginCommands } from '@/features/server/plugins/hooks';
import { useUploadFiles } from '@/hooks/use-upload-files';
import { getTRPCClient } from '@/lib/trpc';
import { cn } from '@/lib/utils';
import type { TReplyTarget } from '@/types';
import type { TJoinedPublicUser, TTempFile } from '@sharkord/shared';
import {
  ChannelPermission,
  isEmptyMessage,
  MESSAGE_MAX_LENGTH,
  Permission,
  PluginSlot
} from '@sharkord/shared';
import { Button, Spinner } from '@sharkord/ui';
import { filesize } from 'filesize';
import { Paperclip, Reply, Send, Smile, X } from 'lucide-react';
import {
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type Ref,
  type RefObject
} from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { DEFAULT_MAX_HEIGHT_VH } from '../channel-view/text/helpers';
import { useMessageAuthorName } from '../channel-view/text/hooks/use-message-author-name';
import { PreviewFile } from '../channel-view/text/preview-file';
import { UsersTypingIndicator } from '../channel-view/text/users-typing';
import { useFileAwareHeight } from './hooks';

type TMessageComposeProps = {
  channelId: number;
  message: string;
  onMessageChange: (value: string) => void;
  onSend: (message: string, files: TTempFile[]) => Promise<boolean>;
  onTyping: () => void;
  typingUsers: TJoinedPublicUser[];
  showPluginSlot?: boolean;
  composeContainerRef?: RefObject<HTMLDivElement | null>;
  inputStorageKey?: LocalStorageKey;
  inputDefaultMaxHeightVh?: number;
  replyTarget?: TReplyTarget;
  onCancelReply?: () => void;
  onArrowUp?: () => void;
  onResize?: () => void;
  isThread?: boolean;
  ref?: Ref<TMessageComposeHandle>;
};

type TMessageComposeHandle = {
  clearFiles: () => void;
  focus: () => void;
};

const MessageCompose = memo(
  ({
    channelId,
    message,
    onMessageChange,
    onSend,
    onTyping,
    typingUsers,
    showPluginSlot = false,
    composeContainerRef,
    inputStorageKey = LocalStorageKey.CHAT_INPUT_HEIGHT_VH,
    inputDefaultMaxHeightVh = DEFAULT_MAX_HEIGHT_VH,
    replyTarget,
    onCancelReply,
    onArrowUp,
    onResize,
    isThread = false,
    ref
  }: TMessageComposeProps) => {
    const { t } = useTranslation('common');
    const sendingRef = useRef(false);
    const internalContainerRef = useRef<HTMLDivElement | null>(null);
    const containerRef = composeContainerRef ?? internalContainerRef;
    const tiptapRef = useRef<TTiptapInputHandle>(null);
    const [sending, setSending] = useState(false);
    const can = useCan();
    const { appearancePrefs } = useTheme();
    const channelCan = useChannelCan(channelId);
    const channel = useChannelById(channelId);
    const publicSettings = usePublicServerSettings();
    const allPluginCommands = useFlatPluginCommands();
    const replyAuthorName = useMessageAuthorName({
      userId: replyTarget?.userId ?? 0,
      pluginId: replyTarget?.pluginId ?? ''
    });

    const canSendMessages = useMemo(() => {
      return (
        can(Permission.SEND_MESSAGES) &&
        channelCan(ChannelPermission.SEND_MESSAGES)
      );
    }, [can, channelCan]);

    const canUploadFiles = useMemo(() => {
      const canShareFilesInDm =
        !channel?.isDm || !!publicSettings?.storageFileSharingInDirectMessages;

      return (
        can(Permission.SEND_MESSAGES) &&
        can(Permission.UPLOAD_FILES) &&
        channelCan(ChannelPermission.SEND_MESSAGES) &&
        canShareFilesInDm
      );
    }, [can, channelCan, channel, publicSettings]);

    const placeholder = useMemo(() => {
      if (channel && !isThread && !channel.isDm) {
        return t('messageChannel', { name: channel.name });
      }
      return t('typeAMessage');
    }, [channel, isThread, t]);

    const pluginCommands = useMemo(
      () => (can(Permission.USE_PLUGINS) ? allPluginCommands : undefined),
      [can, allPluginCommands]
    );

    const {
      files,
      displayItems,
      removeFile,
      clearFiles,
      uploading,
      uploadingSize,
      uploadSpeed,
      openFileDialog,
      fileInputProps
    } = useUploadFiles(channelId, containerRef, !canSendMessages);

    useFileAwareHeight({
      containerRef,
      composeContainerRef,
      displayItems,
      inputStorageKey,
      inputDefaultMaxHeightVh
    });

    useImperativeHandle(
      ref,
      () => ({ clearFiles, focus: () => tiptapRef.current?.focus() }),
      [clearFiles]
    );

    const handleSend = useCallback(async () => {
      if (
        (isEmptyMessage(message) && !files.length) ||
        !canSendMessages ||
        sendingRef.current
      ) {
        return;
      }

      if (message.length > MESSAGE_MAX_LENGTH) {
        toast.error(t('messageTooLong', { max: MESSAGE_MAX_LENGTH }));

        return;
      }

      const missingArg = findMissingRequiredCommandArg(message);

      if (missingArg) {
        toast.error(t('commandArgMissing', missingArg));

        return;
      }

      setSending(true);
      sendingRef.current = true;

      const success = await onSend(message, files);

      sendingRef.current = false;
      setSending(false);

      if (success) {
        clearFiles();

        // if we were pinned down to the min then unpin now
        const el = containerRef.current;

        if (el?.dataset.pendingUnpinOnSend) {
          el.style.height = '';
          el.style.maxHeight = `${inputDefaultMaxHeightVh}vh`;

          delete el.dataset.pendingUnpinOnSend;
        }
      }
    }, [
      message,
      files,
      canSendMessages,
      onSend,
      clearFiles,
      containerRef,
      inputDefaultMaxHeightVh,
      t
    ]);

    const focusInputOnBackdropClick = useCallback(
      (event: ReactMouseEvent<HTMLDivElement>) => {
        if (event.target !== event.currentTarget) return;

        tiptapRef.current?.focus();
      },
      []
    );

    const chatActionsProps = useMemo(() => ({ channelId }), [channelId]);

    const insertEmoji = useCallback((emoji: TEmojiItem) => {
      tiptapRef.current?.insertEmoji(emoji);
    }, []);

    const onRemoveFileClick = useCallback(
      async (fileId: string) => {
        removeFile(fileId);

        const trpc = getTRPCClient();

        await trpc.files.deleteTemporary.mutate({ fileId }).catch(() => {});
      },
      [removeFile]
    );

    useEffect(() => {
      // focus the input when user clicks on reply
      if (replyTarget) {
        tiptapRef.current?.focus();
      }
    }, [replyTarget]);

    // TODO: check if this is really necessary
    useEffect(() => {
      if (!onResize) return;

      const el = containerRef.current;

      if (!el) return;

      const observer = new ResizeObserver(onResize);

      observer.observe(el);

      return () => observer.disconnect();
    }, [onResize, containerRef]);

    const plainFormattingPreview = useMemo(() => {
      if (!appearancePrefs.showFormattingPreview || !message) return '';

      const stripped = message
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      return stripped;
    }, [appearancePrefs.showFormattingPreview, message]);

    return (
      <div className="mx-2.5 mb-1 mt-1 flex shrink-0 flex-col pb-[env(safe-area-inset-bottom)]">
        {replyTarget && (
          <div className="flex items-center justify-between rounded-t-xl border border-b-0 border-border/70 bg-secondary/55 px-3 py-1.5 text-xs backdrop-blur-sm">
            <div className="min-w-0 flex items-center gap-1.5 text-muted-foreground">
              <Reply className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="truncate font-medium text-foreground/90">
                {t('replyingTo', { username: replyAuthorName })}
              </span>
            </div>
            <Button
              size="icon"
              variant="ghost"
              className="h-5 w-5 shrink-0 rounded-full hover:bg-background/60"
              onClick={onCancelReply}
              title={t('cancelReply')}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}

        <div
          ref={containerRef}
          className={cn(
            'compose-container relative flex min-h-14 shrink-0 flex-col overflow-hidden border border-border/70 bg-card/90 shadow-sm transition-[border-color,box-shadow] duration-150 focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/20',
            replyTarget ? 'rounded-b-xl rounded-t-none' : 'rounded-xl'
          )}
        >
          {plainFormattingPreview && (
            <div className="flex items-center justify-between gap-2 border-b border-border/50 bg-muted/35 px-3 py-1 text-[11px] text-muted-foreground">
              <span className="truncate">{plainFormattingPreview}</span>
              <span className="shrink-0 font-mono text-[10px]">
                {plainFormattingPreview.length}/{MESSAGE_MAX_LENGTH}
              </span>
            </div>
          )}

          <div
            className={`compose-scroll-row flex items-start flex-1 overflow-y-auto cursor-text${uploading ? ' bg-muted' : ''}`}
            onClick={focusInputOnBackdropClick}
          >
            <div className="flex flex-1 flex-col">
              {uploading && (
                <div className="flex items-center gap-2 px-2 pt-2">
                  <div className="text-xs text-muted-foreground mb-1">
                    Uploading files ({filesize(uploadingSize)})
                    {uploadSpeed > 0 && ` - ${filesize(uploadSpeed)}/s`}
                  </div>
                  <Spinner size="xxs" />
                </div>
              )}
              {displayItems.length > 0 && (
                <div className="flex gap-1 flex-wrap px-4 pt-4">
                  {displayItems.map((item) => (
                    <PreviewFile
                      key={item.id}
                      item={item}
                      onRemove={
                        item.file
                          ? () => onRemoveFileClick(item.file!.id)
                          : undefined
                      }
                    />
                  ))}
                </div>
              )}
              <TiptapInput
                ref={tiptapRef}
                value={message}
                placeholder={placeholder}
                onChange={onMessageChange}
                onSubmit={handleSend}
                onTyping={onTyping}
                onArrowUp={onArrowUp}
                disabled={uploading || !canSendMessages}
                readOnly={sending}
                commands={pluginCommands}
              />
            </div>

            <input {...fileInputProps} />
            <div className="flex items-start pr-4 pt-2 shrink-0 sticky top-0">
              {showPluginSlot && (
                <PluginSlotRenderer
                  slotId={PluginSlot.CHAT_ACTIONS}
                  props={chatActionsProps}
                />
              )}

              <EmojiPicker
                onEmojiSelect={insertEmoji}
                side="top"
                align="end"
              >
                <Button
                  size="icon"
                  variant="ghost"
                  disabled={uploading || !canSendMessages}
                >
                  <Smile className="h-4 w-4" />
                </Button>
              </EmojiPicker>
              <Button
                size="icon"
                variant="ghost"
                disabled={uploading || !canUploadFiles}
                onClick={openFileDialog}
              >
                <Paperclip className="h-4 w-4" />
              </Button>
              {appearancePrefs.showSendButton && (
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={handleSend}
                  disabled={uploading || sending || !canSendMessages}
                >
                  <Send className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </div>

        <UsersTypingIndicator typingUsers={typingUsers} />
      </div>
    );
  }
);

export { MessageCompose, type TMessageComposeHandle };
