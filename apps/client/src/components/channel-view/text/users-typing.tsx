import { TypingDots } from '@/components/typing-dots';
import { cn } from '@/lib/utils';
import type { TJoinedPublicUser } from '@sharkord/shared';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';

type TUsersTypingIndicatorProps = {
  typingUsers: TJoinedPublicUser[];
};

const UsersTypingIndicator = memo(
  ({ typingUsers }: TUsersTypingIndicatorProps) => {
    const { t } = useTranslation('common');
    const isTyping = typingUsers.length > 0;

    return (
      <div
        aria-live="polite"
        className="flex h-5 shrink-0 items-center px-2.5 text-xs text-muted-foreground select-none"
      >
        <div
          className={cn(
            'flex items-center gap-2 transition-opacity duration-150',
            isTyping ? 'opacity-100' : 'opacity-0 pointer-events-none'
          )}
        >
          <TypingDots className="[&>div]:h-1 [&>div]:w-1 [&>div]:bg-primary/80" />
          <span className="truncate font-medium">
            {typingUsers.length === 1
              ? t('isTyping', { name: typingUsers[0].name })
              : typingUsers.length === 2
                ? t('twoAreTyping', {
                    first: typingUsers[0].name,
                    second: typingUsers[1].name
                  })
                : typingUsers.length > 2
                  ? t('manyAreTyping', {
                      name: typingUsers[0].name,
                      count: typingUsers.length - 1
                    })
                  : null}
          </span>
        </div>
      </div>
    );
  }
);

export { UsersTypingIndicator };
