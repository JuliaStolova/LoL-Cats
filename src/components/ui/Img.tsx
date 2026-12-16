'use client';

import { useState, type CSSProperties } from 'react';

interface ImgProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  /** Shown when the image is missing or fails to load (defaults to the first letter of alt). */
  fallback?: string;
  style?: CSSProperties;
  title?: string;
}

/**
 * <img> with a graceful fallback. Images come from Riot's CDNs, so we use a plain <img>
 * (lazy-loaded) instead of next/image, which would need every CDN domain configured.
 */
export function Img({ src, alt, className = '', fallback, style, title }: ImgProps) {
  const [failed, setFailed] = useState(false);
  if (!src || failed)
    return (
      <div
        style={style}
        className={
          'grid place-items-center bg-violet-200 font-display font-bold text-violet-700 dark:bg-violet-900 dark:text-violet-200 ' +
          className
        }
      >
        {fallback || (alt || '?')[0]}
      </div>
    );
  return (
    <img
      src={src}
      alt={alt}
      title={title}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
      style={style}
    />
  );
}
