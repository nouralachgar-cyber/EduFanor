import React from 'react';

/**
 * Static stand-in for the 3D globe. Used while the WebGL chunk loads and
 * whenever WebGL is unavailable or the renderer fails to initialise.
 */
export default function GlobeFallback({
  className = '',
  src = '/globe-fallback.svg',
  alt = 'Illustration of the EduFanor globe',
  message = '',
}) {
  return (
    <div className={`flex w-full flex-col items-center justify-center gap-3 ${className}`}>
      <img
        src={src}
        alt={alt}
        className="mx-auto w-full max-w-md select-none"
        width="600"
        height="600"
        loading="lazy"
        decoding="async"
        draggable="false"
      />
      {message ? (
        <p className="text-center text-xs text-muted dark:text-ink-soft">{message}</p>
      ) : null}
    </div>
  );
}
