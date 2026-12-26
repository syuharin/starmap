// 星図データを Supabase の Data API から取得するサービス
const SUPABASE_URL = process.env.REACT_APP_SUPABASE_URL.replace(/\/+$/, '');
const SUPABASE_KEY = process.env.REACT_APP_SUPABASE_KEY;

// --- 新しく追加するヘルパー関数 ---
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const fetchWithRetry = async (url, options, retries = 3, delay = 1000) => {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, options);
      // 成功した場合、またはリトライ対象外のエラー(4xxなどクライアントエラー)
      if (response.ok || (response.status >= 400 && response.status < 500)) {
        return response;
      }
      // リトライ対象のエラー (5xx系サーバーエラー)
      console.warn(`[fetchWithRetry] Attempt ${i + 1} failed for ${url} with status ${response.status}. Retrying in ${delay / 1000}s...`);
    } catch (error) {
      // ネットワークエラーなど fetch 自体の失敗
      console.warn(`[fetchWithRetry] Attempt ${i + 1} failed for ${url} with error: ${error}. Retrying in ${delay / 1000}s...`);
    }

    // リトライ前に待機 (最後の試行では待機しない)
    if (i < retries - 1) {
      await sleep(delay);
      delay *= 2; // 指数バックオフ
    }
  }
  // リトライ上限に達した場合、最後の試行を再度実行して、その結果を返す（エラーハンドリングは呼び出し元に任せる）
  console.error(`[fetchWithRetry] All ${retries} attempts failed for ${url}. Returning the result of the last attempt.`);
  return fetch(url, options);
};
// --- ヘルパー関数ここまで ---

const fetchTable = async (table, params) => {
  const url = `${SUPABASE_URL}/rest/v1/${table}?${new URLSearchParams(params)}`;
  const response = await fetchWithRetry(url, { headers: { apikey: SUPABASE_KEY } });
  if (!response.ok) {
    throw new Error(`データの取得に失敗しました (Status: ${response.status})`);
  }
  return await response.json();
};

// いずれかの列にキーワードを含む行を探す条件
const containsKeyword = (columns, keyword) => {
  const pattern = `"*${keyword.replace(/[\\"]/g, '\\$&')}*"`;
  return `(${columns.map(column => `${column}.ilike.${pattern}`).join(',')})`;
};

export const searchCelestialObjects = async (query) => {
  const [stars, constellations] = await Promise.all([
    fetchTable('stars', {
      select: 'id,name,name_jp,bayer_designation,right_ascension,declination',
      or: containsKeyword(['name', 'name_jp', 'bayer_designation'], query),
      order: 'id'
    }),
    fetchTable('constellations', {
      select: 'id,name,name_jp,right_ascension_center,declination_center',
      or: containsKeyword(['name', 'name_jp', 'abbreviation'], query),
      order: 'id'
    })
  ]);
  return { stars, constellations };
};

export const fetchConstellations = async () => {
  const endpoint = 'name,right_ascension,declination';
  const constellations = await fetchTable('constellations', {
    select: [
      'name',
      'stars(name,name_jp,bayer_designation,right_ascension,declination,magnitude)',
      `lines:constellation_lines(star1:stars!star1_id(${endpoint}),star2:stars!star2_id(${endpoint}))`
    ].join(','),
    order: 'id',
    'stars.order': 'id',
    'lines.order': 'id'
  });
  return { constellations };
};
