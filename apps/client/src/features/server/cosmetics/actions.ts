import { store } from '@/features/store';
import { serverSliceActions } from '../slice';
import type { TUserCosmetics } from './types';

export const setUserCosmetics = (userId: number, cosmetics: TUserCosmetics) => {
  store.dispatch(serverSliceActions.setUserCosmetics({ userId, cosmetics }));
};
