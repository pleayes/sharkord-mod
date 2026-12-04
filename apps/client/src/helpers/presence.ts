import type { TPresenceStatus } from '@/features/server/cosmetics/types';
import { UserStatus } from '@sharkord/shared';

export type TEffectiveUserStatus =
  | 'online'
  | 'idle'
  | 'dnd'
  | 'invisible'
  | 'offline';

const resolveEffectiveUserStatus = (
  socketStatus: UserStatus | undefined,
  preference: TPresenceStatus | undefined,
  isOwnUser: boolean
): TEffectiveUserStatus => {
  if (!socketStatus || socketStatus === UserStatus.OFFLINE) {
    return 'offline';
  }

  if (preference === 'invisible') {
    return isOwnUser ? 'invisible' : 'offline';
  }

  if (preference === 'dnd') {
    return 'dnd';
  }

  if (preference === 'idle') {
    return 'idle';
  }

  return socketStatus === UserStatus.IDLE ? 'idle' : 'online';
};

const isOnlineEffectiveStatus = (status: TEffectiveUserStatus): boolean =>
  status === 'online' || status === 'idle' || status === 'dnd';

const getPresenceStatusI18nKey = (status: TEffectiveUserStatus): string => {
  switch (status) {
    case 'online':
      return 'statusOnline';
    case 'idle':
      return 'statusIdle';
    case 'dnd':
      return 'statusDnd';
    case 'invisible':
      return 'statusInvisible';
    case 'offline':
      return 'statusOffline';
  }
};

export {
  getPresenceStatusI18nKey,
  isOnlineEffectiveStatus,
  resolveEffectiveUserStatus
};
