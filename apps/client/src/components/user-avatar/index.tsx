import { useFreezeAnimatedAvatars } from '@/features/app/hooks';
import { useUserCosmetics } from '@/features/server/cosmetics/hooks';
import { useIsOwnUser, useUserById } from '@/features/server/users/hooks';
import { getCosmeticUrl } from '@/helpers/cosmetics';
import { getFileUrl } from '@/helpers/get-file-url';
import { getInitialsFromName } from '@/helpers/get-initials-from-name';
import { getRenderedUsername } from '@/helpers/get-rendered-username';
import {
  resolveEffectiveUserStatus,
  type TEffectiveUserStatus
} from '@/helpers/presence';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@sharkord/ui';
import { memo, useMemo, type CSSProperties } from 'react';
import { FrozenImage } from '../frozen-image';
import { UserPopover } from '../user-popover';
import { UserStatusBadge } from '../user-status';
import { AvatarImage } from './avatar-image';

type TUserAvatarProps = {
  userId: number | null;
  className?: string;
  showUserPopover?: boolean;
  showStatusBadge?: boolean;
  showDecoration?: boolean;
  decorationUrlOverride?: string | null;
  framingOverride?: {
    avatarPosX: number;
    avatarPosY: number;
    avatarZoom: number;
  };
  statusOverride?: TEffectiveUserStatus;
  onClick?: () => void;
};

const UserAvatar = memo(
  ({
    userId,
    className,
    showUserPopover = false,
    showStatusBadge = true,
    showDecoration = true,
    decorationUrlOverride,
    framingOverride,
    statusOverride,
    onClick
  }: TUserAvatarProps) => {
    const user = useUserById(userId);
    const cosmetics = useUserCosmetics(userId);
    const isOwnUser = useIsOwnUser(userId);
    const freezeAnimatedAvatars = useFreezeAnimatedAvatars();

    const posX = framingOverride?.avatarPosX ?? cosmetics.avatarPosX ?? 50;
    const posY = framingOverride?.avatarPosY ?? cosmetics.avatarPosY ?? 50;
    const zoom = framingOverride?.avatarZoom ?? cosmetics.avatarZoom ?? 100;

    const imageStyle = useMemo<CSSProperties>(
      () => ({
        objectPosition: `${posX}% ${posY}%`,
        ...(zoom !== 100
          ? {
              transform: `scale(${zoom / 100})`,
              transformOrigin: `${posX}% ${posY}%`
            }
          : {})
      }),
      [posX, posY, zoom]
    );

    if (!user) return null;

    const avatarUrl = getFileUrl(user.avatar);
    const frozen = freezeAnimatedAvatars && !!avatarUrl;
    const decorationUrl =
      decorationUrlOverride !== undefined
        ? (decorationUrlOverride ?? undefined)
        : getCosmeticUrl('avatars', cosmetics.avatarDecoration);
    const effectiveStatus =
      statusOverride ??
      resolveEffectiveUserStatus(
        user.status,
        cosmetics.presenceStatus,
        isOwnUser
      );

    const content = (
      <div className="group/avatar relative size-fit shrink-0" onClick={onClick}>
        <Avatar
          className={cn(
            'size-8 overflow-hidden rounded-full bg-muted',
            className
          )}
        >
          {avatarUrl && (
            <AvatarImage
              src={avatarUrl}
              key={user.avatarId}
              style={imageStyle}
              className={cn(frozen && 'invisible group-hover/avatar:visible')}
            />
          )}
          {frozen && (
            <FrozenImage
              src={avatarUrl}
              className="absolute inset-0 size-full rounded-full object-cover group-hover/avatar:invisible"
            />
          )}
          <AvatarFallback className="rounded-full bg-muted text-xs">
            {getInitialsFromName(getRenderedUsername(user))}
          </AvatarFallback>
        </Avatar>
        {showDecoration && decorationUrl && (
          <img
            src={decorationUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 z-10 size-[118%] max-w-none -translate-x-1/2 -translate-y-1/2 select-none object-contain"
          />
        )}
        {showStatusBadge && (
          <UserStatusBadge
            status={effectiveStatus}
            className="absolute -bottom-0.5 -right-0.5 z-20"
          />
        )}
      </div>
    );

    if (!showUserPopover || userId === null) return content;

    return <UserPopover userId={userId}>{content}</UserPopover>;
  }
);

export { UserAvatar };
