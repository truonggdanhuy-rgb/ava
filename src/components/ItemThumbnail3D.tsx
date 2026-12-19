import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  getCachedThumbnail,
  getThumbnailKey,
  requestThumbnail,
  ThumbnailSpec,
} from '../three/mysimsThumbnails';

interface ItemThumbnail3DProps {
  spec: ThumbnailSpec;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallback?: ReactNode;
  eager?: boolean;
}

export function ItemThumbnail3D({
  spec,
  alt,
  className = '',
  imgClassName = '',
  fallback,
  eager = false,
}: ItemThumbnail3DProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const key = useMemo(() => getThumbnailKey(spec), [spec]);
  const specRef = useRef(spec);
  specRef.current = spec;

  const [src, setSrc] = useState<string | null>(() => getCachedThumbnail(spec) ?? null);
  const [failed, setFailed] = useState(false);
  const [inView, setInView] = useState(() => eager || Boolean(getCachedThumbnail(spec)));

  useEffect(() => {
    const cached = getCachedThumbnail(specRef.current);
    if (cached) {
      setSrc(cached);
      setFailed(false);
      setInView(true);
    } else {
      setSrc(null);
      setFailed(false);
    }
  }, [key]);

  useEffect(() => {
    if (inView || eager) return;
    const node = hostRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '180px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [inView, eager, key]);

  useEffect(() => {
    if (!inView || src) return;
    let active = true;
    const unsubscribe = requestThumbnail(specRef.current, (url) => {
      if (!active) return;
      if (url) {
        setSrc(url);
        setFailed(false);
      } else {
        setFailed(true);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [inView, src, key]);

  return (
    <div
      ref={hostRef}
      className={`relative flex items-center justify-center overflow-hidden select-none ${className}`}
    >
      {src ? (
        <img
          src={src}
          alt={alt}
          draggable={false}
          className={`pointer-events-none h-full w-full object-contain drop-shadow-[0_3px_4px_rgba(48,32,18,0.18)] select-none ${imgClassName}`}
        />
      ) : failed && fallback ? (
        <div className="flex h-full w-full items-center justify-center">{fallback}</div>
      ) : (
        <div className="h-[68%] w-[68%] animate-pulse rounded-2xl bg-[#E8DAC0]/75" />
      )}
    </div>
  );
}
