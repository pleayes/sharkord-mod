import type { TEffectiveUserStatus } from '@/helpers/presence';
import { cn } from '@/lib/utils';
import { TestId, UserStatus } from '@sharkord/shared';
import { memo } from 'react';

type TUserStatusBadgeProps = {
  status: UserStatus | TEffectiveUserStatus;
  className?: string;
};

const UserStatusBadge = memo(({ status, className }: TUserStatusBadgeProps) => {
  return (
    <div
      data-testid={TestId.USER_STATUS}
      data-status={status}
      className={cn(
        'relative flex h-3 w-3 items-center justify-center rounded-full border-2 border-card',
        status === 'online' && 'bg-emerald-500',
        status === 'idle' && 'bg-amber-400',
        status === 'dnd' && 'bg-rose-500',
        (status === 'offline' || status === 'invisible') && 'bg-zinc-500',
        className
      )}
    >
      {status === 'dnd' && (
        <span className="h-[2px] w-[60%] rounded-full bg-card" />
      )}
      {(status === 'offline' || status === 'invisible') && (
        <span className="h-[45%] w-[45%] rounded-full bg-card" />
      )}
    </div>
  );
});

export { UserStatusBadge };
