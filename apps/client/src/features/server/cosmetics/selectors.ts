import type { IRootState } from '@/features/store';
import { ownUserIdSelector } from '../users/selectors';
import { EMPTY_USER_COSMETICS, type TUserCosmetics } from './types';

export const userCosmeticsByIdSelector = (
  state: IRootState,
  userId: number
): TUserCosmetics | undefined => state.server.userCosmetics[userId];

export const ownUserCosmeticsSelector = (state: IRootState): TUserCosmetics => {
  const ownUserId = ownUserIdSelector(state);

  if (ownUserId === undefined) {
    return EMPTY_USER_COSMETICS;
  }

  return state.server.userCosmetics[ownUserId] ?? EMPTY_USER_COSMETICS;
};
