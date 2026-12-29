"use client";

import { useEffect, useRef, useState } from "react";

const DEFAULT_FALLBACK = "/placeholder-logo.svg";

export function ElitePhoto({
  src,
  alt,
  title,
  className,
  fallbackClassName,
  fallbackSrc = DEFAULT_FALLBACK,
}: {
  src?: string | null;
  alt: string;
  title?: string;
  className?: string;
  fallbackClassName?: string;
  fallbackSrc?: string;
}) {
  const initial = src?.trim() ? src.trim() : fallbackSrc;
  const [failed, setFailed] = useState(initial === fallbackSrc);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const isDefault = initial === fallbackSrc;
    setFailed(isDefault);
    const img = imgRef.current;
    if (!isDefault && img && img.complete && img.naturalWidth === 0) {
      setFailed(true);
    }
  }, [initial, fallbackSrc]);

  const effectiveSrc = failed ? fallbackSrc : initial;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={imgRef}
      src={effectiveSrc}
      alt={alt}
      title={title}
      loading="lazy"
      onError={() => {
        if (!failed) setFailed(true);
      }}
      className={failed && fallbackClassName ? fallbackClassName : className}
    />
  );
}
