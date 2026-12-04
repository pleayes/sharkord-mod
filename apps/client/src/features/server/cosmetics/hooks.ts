import type { IRootState } from '@/features/store';
import { useSelector } from 'react-redux';
import {
  ownUserCosmeticsSelector,
  userCosmeticsByIdSelector
} from './selectors';
import { EMPTY_USER_COSMETICS } from './types';

export const useUserCosmetics = (userId: number | null | undefined) =>
  useSelector((state: IRootState) =>
    userId !== null && userId !== undefined
      ? (userCosmeticsByIdSelector(state, userId) ?? EMPTY_USER_COSMETICS)
      : EMPTY_USER_COSMETICS
  );

export const useOwnUserCosmetics = () => useSelector(ownUserCosmeticsSelector);
