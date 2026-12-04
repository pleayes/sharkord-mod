import { cn } from '@/lib/utils';
import { memo, useCallback, useState, type CSSProperties } from 'react';

type TAvatarImageProps = {
  src: string;
  className?: string;
  style?: CSSProperties;
};

const AvatarImage = memo(({ src, className, style }: TAvatarImageProps) => {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  const onLoad = useCallback(() => setLoaded(true), []);
  const onError = useCallback(() => setFailed(true), []);

  if (failed) return null;

  return (
    <img
      src={src}
      alt=""
      style={style}
      onLoad={onLoad}
      onError={onError}
      className={cn(
        'absolute inset-0 aspect-square size-full rounded-full bg-muted object-cover',
        className,
        !loaded && 'hidden'
      )}
    />
  );
});

export { AvatarImage };
