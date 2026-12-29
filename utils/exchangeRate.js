/**
 * Utility functions for fetching and caching the USD -> ARS "Dolar Blue" exchange rate.
 * Uses DolarApi.com (public, free, no API key required, CORS-enabled).
 * Note: dolarito.ar does not provide a free public API.
 */

export const DOLAR_BLUE_API_URL = 'https://dolarapi.com/v1/dolares/blue';
export const CACHE_KEY = 'nanfuen_dolar_blue_rate';
export const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * Reads a valid cached rate from localStorage if it has not expired.
 * @param {number} [now=Date.now()]
 * @returns {{ rate: number, updatedAt: string|null, cachedAt: number } | null}
 */
export function getCachedBlueRate(now = Date.now()) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (
      typeof parsed?.rate !== 'number' ||
      !Number.isFinite(parsed.rate) ||
      parsed.rate <= 0 ||
      typeof parsed?.cachedAt !== 'number'
    ) {
      return null;
    }

    if (now - parsed.cachedAt > CACHE_TTL_MS) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

/**
 * Persists the fetched rate to localStorage.
 * @param {number} rate
 * @param {string|null} updatedAt
 * @param {number} [cachedAt=Date.now()]
 */
export function setCachedBlueRate(rate, updatedAt = null, cachedAt = Date.now()) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }

  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify({ rate, updatedAt, cachedAt }));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

/**
 * Fetches the latest "dolar blue" selling rate (`venta`) from DolarApi.com.
 * @param {typeof fetch} [fetchImpl=global.fetch]
 * @returns {Promise<{ rate: number, updatedAt: string|null }>}
 */
export async function fetchBlueDollarRate(fetchImpl = globalThis.fetch) {
  const response = await fetchImpl(DOLAR_BLUE_API_URL);
  if (!response || !response.ok) {
    throw new Error(`Failed to fetch dolar blue rate (status: ${response?.status ?? 'unknown'})`);
  }

  const data = await response.json();
  const rate = Number(data?.venta);

  if (!Number.isFinite(rate) || rate <= 0) {
    throw new Error('Invalid dolar blue rate received from API');
  }

  return {
    rate,
    updatedAt: data?.fechaActualizacion || null,
  };
}

/**
 * Converts a USD amount to ARS using the given exchange rate.
 * @param {number|string} usdAmount
 * @param {number} blueRate
 * @returns {number|null}
 */
export function convertUsdToArs(usdAmount, blueRate) {
  const usd = Number(usdAmount);
  const rate = Number(blueRate);

  if (!Number.isFinite(usd) || usd < 0 || !Number.isFinite(rate) || rate <= 0) {
    return null;
  }

  return Math.round(usd * rate);
}

/**
 * Formats an ARS amount for display in parentheses alongside the USD price.
 * Always prefixes with "ARS" so it is clearly distinguished from the USD price.
 * @param {number} arsAmount
 * @param {string} [locale='es']
 * @returns {string}
 */
export function formatArsPrice(arsAmount, locale = 'es') {
  const amount = Number(arsAmount);
  if (!Number.isFinite(amount)) {
    return '';
  }

  const numberLocale = locale === 'en' ? 'en-US' : 'es-AR';
  const formattedNumber = Math.round(amount).toLocaleString(numberLocale, {
    maximumFractionDigits: 0,
  });

  return `ARS $${formattedNumber}`;
}
