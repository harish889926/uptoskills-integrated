/**
 * Runtime configuration and URL sanitization utilities.
 *
 * Uses compile-time defines injected by Vite rather than referencing
 * provider secrets or environment maps directly in browser bundles.
 */

let productionOverrideForTest: boolean | null = null;

export function setProductionBuildOverrideForTest(value: boolean | null): void {
  productionOverrideForTest = value;
}

export function isProductionBuild(): boolean {
  if (productionOverrideForTest !== null) {
    return productionOverrideForTest;
  }
  if (typeof __APP_IS_PRODUCTION_BUILD__ === 'boolean') {
    return __APP_IS_PRODUCTION_BUILD__;
  }
  return false;
}

export function sanitizeHttpUrl(rawUrl: string | undefined | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().replace(/\/+$/, '');
    }
    return null;
  } catch {
    return null;
  }
}

export function getApiBaseUrl(): string {
  if (typeof document !== 'undefined') {
    const metaUrl = document.querySelector('meta[name="uptoskills-api-url"]')?.getAttribute('content');
    const cleanMeta = sanitizeHttpUrl(metaUrl);
    if (cleanMeta) return cleanMeta;
  }

  if (typeof window !== 'undefined') {
    const runtimeConfig = window.__UPTOSKILLS_CONFIG__?.apiBaseUrl;
    const cleanRuntime = sanitizeHttpUrl(runtimeConfig);
    if (cleanRuntime) return cleanRuntime;
  }

  if (typeof __APP_API_BASE_URL__ === 'string' && __APP_API_BASE_URL__) {
    const cleanDefined = sanitizeHttpUrl(__APP_API_BASE_URL__);
    if (cleanDefined) return cleanDefined;
  }

  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }

  return '';
}

/** Explicitly configured security-gateway origin, or null when unset. */
export function getConfiguredAiGatewayBaseUrl(): string | null {
  if (typeof window !== 'undefined') {
    const runtimeConfig = window.__UPTOSKILLS_CONFIG__?.aiGatewayBaseUrl;
    const cleanRuntime = sanitizeHttpUrl(runtimeConfig);
    if (cleanRuntime) return cleanRuntime;
  }
  if (typeof __APP_AI_GATEWAY_URL__ === 'string' && __APP_AI_GATEWAY_URL__) {
    return sanitizeHttpUrl(__APP_AI_GATEWAY_URL__);
  }
  return null;
}

/**
 * AI calls go to the FastAPI security gateway when VITE_AI_GATEWAY_URL is set.
 * Otherwise they use the core API origin (local dev proxy / legacy fallback).
 */
export function getAiGatewayBaseUrl(): string {
  return getConfiguredAiGatewayBaseUrl() ?? getApiBaseUrl();
}
