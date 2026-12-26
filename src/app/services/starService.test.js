process.env.REACT_APP_SUPABASE_URL = 'https://example.supabase.co/';
process.env.REACT_APP_SUPABASE_KEY = 'test-key';
const { fetchConstellations, searchCelestialObjects } = require('./starService');

const requestedUrls = () => global.fetch.mock.calls.map(([url]) => new URL(url));

describe('starService', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => [{ name: 'x' }] }));
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('星座データを公開用キー付きで取得する', async () => {
    await expect(fetchConstellations()).resolves.toEqual({ constellations: [{ name: 'x' }] });

    const [url] = requestedUrls();
    expect(url.origin + url.pathname).toBe('https://example.supabase.co/rest/v1/constellations');
    expect(global.fetch.mock.calls[0][1].headers).toEqual({ apikey: 'test-key' });
  });

  test('星と星座の両方を検索する', async () => {
    await expect(searchCelestialObjects('ベガ')).resolves.toEqual({
      stars: [{ name: 'x' }],
      constellations: [{ name: 'x' }]
    });

    const [stars, constellations] = requestedUrls();
    expect(stars.searchParams.get('or')).toBe(
      '(name.ilike."*ベガ*",name_jp.ilike."*ベガ*",bayer_designation.ilike."*ベガ*")'
    );
    expect(constellations.searchParams.get('or')).toBe(
      '(name.ilike."*ベガ*",name_jp.ilike."*ベガ*",abbreviation.ilike."*ベガ*")'
    );
  });

  test('検索語の記号で条件が壊れないようにする', async () => {
    await searchCelestialObjects('a",b)\\');

    expect(requestedUrls()[0].searchParams.get('or')).toContain('name.ilike."*a\\",b)\\\\*",');
  });

  test('エラー応答のときは例外を投げる', async () => {
    global.fetch = jest.fn(async () => ({ ok: false, status: 401 }));

    await expect(fetchConstellations()).rejects.toThrow('Status: 401');
  });
});
