let cachedSupport = null;

/**
 * Detects whether the current browser can create a WebGL context.
 * The result is cached so we only pay for the probe once per session.
 */
export function isWebGLAvailable() {
  if (cachedSupport !== null) return cachedSupport;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  const hasApi =
    typeof window.WebGLRenderingContext !== 'undefined' ||
    typeof window.WebGL2RenderingContext !== 'undefined';

  if (!hasApi) {
    cachedSupport = false;
    return cachedSupport;
  }

  try {
    const canvas = document.createElement('canvas');
    const context =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');

    cachedSupport = Boolean(context);

    // Release the probe context so it does not count against the browser limit.
    const loseContext = context?.getExtension?.('WEBGL_lose_context');
    loseContext?.loseContext?.();
  } catch {
    cachedSupport = false;
  }

  return cachedSupport;
}
