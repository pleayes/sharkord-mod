import { logDebug } from '@/helpers/browser-logger';
import { getTRPCClient } from '@/lib/trpc';
import { handleSubscriptionError } from '../subscription-error';
import { setUserCosmetics } from './actions';
import type { TUserCosmetics } from './types';

const subscribeToCosmetics = () => {
  const trpc = getTRPCClient();

  const onCosmeticsUpdateSub = trpc.cosmetics.onUpdate.subscribe(undefined, {
    onData: ({
      userId,
      cosmetics
    }: {
      userId: number;
      cosmetics: TUserCosmetics;
    }) => {
      logDebug('[EVENTS] cosmetics.onUpdate', { userId, cosmetics });
      setUserCosmetics(userId, cosmetics);
    },
    onError: handleSubscriptionError('onCosmeticsUpdate')
  });

  return () => {
    onCosmeticsUpdateSub.unsubscribe();
  };
};

export { subscribeToCosmetics };
