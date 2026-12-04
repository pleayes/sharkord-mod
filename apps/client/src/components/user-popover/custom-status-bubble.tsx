import { EmojiPicker } from '@/components/emoji-picker';
import type { TEmojiItem } from '@/components/tiptap-input/helpers';
import { setUserCosmetics } from '@/features/server/cosmetics/actions';
import {
  MAX_CUSTOM_STATUS_LENGTH,
  type TUserCosmetics
} from '@/features/server/cosmetics/types';
import { getTRPCClient } from '@/lib/trpc';
import { getTrpcError } from '@sharkord/shared';
import {
  Button,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@sharkord/ui';
import { Check, Plus, Smile, Trash2 } from 'lucide-react';
import { memo, useCallback, useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

type TCustomStatusBubbleProps = {
  userId: number;
  isOwnUser: boolean;
  cosmetics: TUserCosmetics;
};

const CustomStatusBubble = memo(
  ({ userId, isOwnUser, cosmetics }: TCustomStatusBubbleProps) => {
    const { t } = useTranslation('common');
    const [open, setOpen] = useState(false);
    const [emoji, setEmoji] = useState(cosmetics.customStatusEmoji ?? '');
    const [text, setText] = useState(cosmetics.customStatusText ?? '');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
      if (!open) {
        setEmoji(cosmetics.customStatusEmoji ?? '');
        setText(cosmetics.customStatusText ?? '');
      }
    }, [cosmetics.customStatusEmoji, cosmetics.customStatusText, open]);

    const hasCustomStatus = Boolean(
      cosmetics.customStatusEmoji || cosmetics.customStatusText
    );

    const saveStatus = useCallback(
      async (nextEmoji: string | null, nextText: string | null) => {
        const previous = cosmetics;
        const normalizedEmoji = nextEmoji?.trim() || null;
        const normalizedText = nextText?.trim() || null;

        setUserCosmetics(userId, {
          ...cosmetics,
          customStatusEmoji: normalizedEmoji,
          customStatusText: normalizedText
        });
        setSaving(true);

        try {
          const trpc = getTRPCClient();
          const saved = await trpc.cosmetics.updateProfileExtras.mutate({
            customStatusEmoji: normalizedEmoji,
            customStatusText: normalizedText
          });

          setUserCosmetics(userId, saved);
          setOpen(false);
        } catch (error) {
          setUserCosmetics(userId, previous);
          toast.error(getTrpcError(error, t('failedSaveCustomStatus')));
        } finally {
          setSaving(false);
        }
      },
      [cosmetics, t, userId]
    );

    const handleSubmit = useCallback(
      (event: FormEvent) => {
        event.preventDefault();
        void saveStatus(emoji, text);
      },
      [emoji, saveStatus, text]
    );

    const handleClear = useCallback(() => {
      setEmoji('');
      setText('');
      void saveStatus(null, null);
    }, [saveStatus]);

    const handleEmojiSelect = useCallback((picked: TEmojiItem) => {
      if (picked.emoji) {
        setEmoji(picked.emoji);
      } else if (picked.shortcodes[0]) {
        setEmoji(`:${picked.shortcodes[0]}:`);
      }
    }, []);

    if (!hasCustomStatus && !isOwnUser) {
      return null;
    }

    const bubbleBody = (
      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-2 bottom-1.5 h-2 w-2 rounded-full border border-white/15 bg-zinc-950/95"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-3.5 bottom-0.5 h-1.5 w-1.5 rounded-full border border-white/15 bg-zinc-950/95"
        />
        <div className="flex max-w-[218px] items-center gap-1.5 rounded-2xl border border-white/15 bg-zinc-950/90 px-2.5 py-1 text-xs text-foreground shadow-md backdrop-blur-md">
          {hasCustomStatus ? (
            <>
              {cosmetics.customStatusEmoji && (
                <span className="shrink-0 leading-none">
                  {cosmetics.customStatusEmoji}
                </span>
              )}
              {cosmetics.customStatusText && (
                <span className="truncate">{cosmetics.customStatusText}</span>
              )}
            </>
          ) : (
            <span className="flex items-center gap-1 text-muted-foreground">
              <Plus className="h-3 w-3" />
              <span>{t('addCustomStatus')}</span>
            </span>
          )}
        </div>
      </div>
    );

    if (!isOwnUser) {
      return (
        <div className="absolute left-[90px] top-[72px] z-10">{bubbleBody}</div>
      );
    }

    return (
      <div className="absolute left-[90px] top-[72px] z-10">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="text-left transition hover:brightness-110"
              title={t('editCustomStatus')}
            >
              {bubbleBody}
            </button>
          </PopoverTrigger>
          <PopoverContent
            className="w-72 border border-white/15 bg-zinc-950 p-3 shadow-xl"
            align="start"
            sideOffset={6}
          >
            <form onSubmit={handleSubmit} className="space-y-2.5">
              <p className="text-xs font-semibold text-foreground">
                {t('editCustomStatus')}
              </p>
              <div className="flex items-center gap-2">
                <EmojiPicker onEmojiSelect={handleEmojiSelect} defaultTab="native">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 shrink-0 border-white/15 bg-black/50"
                    title={t('pickStatusEmoji')}
                  >
                    {emoji ? (
                      <span className="text-sm leading-none">{emoji}</span>
                    ) : (
                      <Smile className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </EmojiPicker>
                <Input
                  value={text}
                  maxLength={MAX_CUSTOM_STATUS_LENGTH}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={t('customStatusPlaceholder')}
                  className="h-8 border-white/15 bg-black/50 text-xs"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={saving || (!emoji && !text && !hasCustomStatus)}
                  onClick={handleClear}
                  className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="mr-1 h-3 w-3" />
                  {t('clearCustomStatus')}
                </Button>

                <Button
                  type="submit"
                  size="sm"
                  disabled={saving}
                  className="h-7 px-2.5 text-xs"
                >
                  <Check className="mr-1 h-3 w-3" />
                  {t('saveCustomStatus')}
                </Button>
              </div>
            </form>
          </PopoverContent>
        </Popover>
      </div>
    );
  }
);

CustomStatusBubble.displayName = 'CustomStatusBubble';

export { CustomStatusBubble };
