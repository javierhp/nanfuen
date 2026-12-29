import {
  DOLAR_BLUE_API_URL,
  CACHE_KEY,
  CACHE_TTL_MS,
  fetchBlueDollarRate,
  convertUsdToArs,
  formatArsPrice,
  getCachedBlueRate,
  setCachedBlueRate,
} from '../../utils/exchangeRate';

describe('exchangeRate utils', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  describe('fetchBlueDollarRate', () => {
    test('fetches and returns venta rate and fechaActualizacion', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          compra: 1200,
          venta: 1220,
          casa: 'blue',
          nombre: 'Blue',
          moneda: 'USD',
          fechaActualizacion: '2026-12-29T15:00:00Z',
        }),
      });

      const result = await fetchBlueDollarRate(mockFetch);

      expect(mockFetch).toHaveBeenCalledWith(DOLAR_BLUE_API_URL);
      expect(result).toEqual({
        rate: 1220,
        updatedAt: '2026-12-29T15:00:00Z',
      });
    });

    test('throws on non-ok response', async () => {
      const mockFetch = jest.fn().mockResolvedValue({ ok: false, status: 503 });
      await expect(fetchBlueDollarRate(mockFetch)).rejects.toThrow('status: 503');
    });

    test('throws when venta is invalid', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ venta: 'invalid' }),
      });
      await expect(fetchBlueDollarRate(mockFetch)).rejects.toThrow('Invalid dolar blue rate');
    });
  });

  describe('cache helpers', () => {
    test('returns cached rate when within TTL', () => {
      const now = 1000000;
      setCachedBlueRate(1250, '2026-12-29T15:00:00Z', now);

      expect(getCachedBlueRate(now + CACHE_TTL_MS - 1)).toEqual({
        rate: 1250,
        updatedAt: '2026-12-29T15:00:00Z',
        cachedAt: now,
      });
    });

    test('returns null when cached rate is expired', () => {
      const now = 1000000;
      setCachedBlueRate(1250, '2026-12-29T15:00:00Z', now);

      expect(getCachedBlueRate(now + CACHE_TTL_MS + 1)).toBeNull();
    });

    test('returns null when cache contains malformed JSON', () => {
      window.localStorage.setItem(CACHE_KEY, '{bad json');
      expect(getCachedBlueRate()).toBeNull();
    });
  });

  describe('convertUsdToArs', () => {
    test('multiplies USD amount by blue rate and rounds to integer', () => {
      expect(convertUsdToArs(100, 1220)).toBe(122000);
      expect(convertUsdToArs('26.845', 1200)).toBe(32214);
    });

    test('returns null for invalid inputs', () => {
      expect(convertUsdToArs(100, null)).toBeNull();
      expect(convertUsdToArs(100, 0)).toBeNull();
      expect(convertUsdToArs(-5, 1200)).toBeNull();
      expect(convertUsdToArs('abc', 1200)).toBeNull();
    });
  });

  describe('formatArsPrice', () => {
    test('formats ARS price with ARS prefix and no decimals', () => {
      expect(formatArsPrice(122000, 'es')).toBe('ARS $122.000');
      expect(formatArsPrice(122000, 'en')).toBe('ARS $122,000');
    });

    test('returns empty string for invalid numbers', () => {
      expect(formatArsPrice(NaN)).toBe('');
    });
  });
});
