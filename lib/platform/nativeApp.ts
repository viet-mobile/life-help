"use client";

import { useEffect, useState } from "react";

/** True only inside the iOS / Android store app (Capacitor shell). Always false on the server and on the web. */
export function isNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  return !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
}

/**
 * Hook form: false during SSR / first render, then the real value after mount. Web-only content (referral program, bank transfer)
 * is rendered with `!native`, so the store apps never show it.
 */
export function useIsNativeApp(): boolean {
  const [native, setNative] = useState(false);
  useEffect(() => setNative(isNativeApp()), []);
  return native;
}
