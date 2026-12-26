-- Supabase の SQL Editor で、新しいプロジェクトに対して1回だけ実行する。
-- すでに同名のテーブルがある場合はエラーになり、何も変更しない。
begin;

create table public.constellations (
  id integer primary key,
  name text not null,
  name_jp text not null,
  abbreviation text not null unique,
  season text not null,
  right_ascension_center double precision not null,
  declination_center double precision not null,
  description text not null
);

create table public.stars (
  id integer primary key,
  hip_number integer not null unique,
  name text not null,
  name_jp text not null,
  bayer_designation text not null,
  right_ascension double precision not null,
  declination double precision not null,
  magnitude double precision not null,
  constellation_id integer not null references public.constellations (id)
);

create table public.constellation_lines (
  id integer primary key,
  constellation_id integer not null references public.constellations (id),
  star1_id integer not null references public.stars (id),
  star2_id integer not null references public.stars (id)
);

insert into public.constellations
  (id, name, name_jp, abbreviation, season, right_ascension_center, declination_center, description)
values
  (1, 'Orion', 'オリオン座', 'Ori', '冬', 83.83, 2.78, 'ギリシャ神話の狩人オリオンを表す星座。冬の夜空で最も目立つ星座の1つ。'),
  (2, 'Big Dipper', '北斗七星', 'UMa', '春', 183.5, 56.0, '大熊座の一部を構成する7つの明るい星のアスタリズム。古くから方角を知るための目印として使われてきた。'),
  (3, 'Lyra', 'こと座', 'Lyr', '夏', 279.2, 38.8, '竪琴をかたどった星座。'),
  (4, 'Aquila', 'わし座', 'Aql', '夏', 297.7, 8.9, '大神ゼウスの使いの鷲を表す星座。'),
  (5, 'Cygnus', 'はくちょう座', 'Cyg', '夏', 310.3, 45.3, '白鳥の姿をした星座。天の川に翼を広げる。'),
  (6, 'Summer Triangle', '夏の大三角', 'SUMTRI', '夏', 295.76, 30.98, 'こと座のベガ、わし座のアルタイル、はくちょう座のデネブを結んでできる、夏を代表するアステリズム。');

insert into public.stars
  (id, hip_number, name, name_jp, bayer_designation, right_ascension, declination, magnitude, constellation_id)
values
  (1, 27989, 'Betelgeuse', 'ベテルギウス', 'α Ori', 88.7929, 7.4070, 0.42, 1),
  (2, 24436, 'Rigel', 'リゲル', 'β Ori', 78.6345, -8.2016, 0.18, 1),
  (3, 25336, 'Bellatrix', 'ベラトリックス', 'γ Ori', 81.2828, 6.3497, 1.64, 1),
  (4, 27366, 'Saiph', 'サイフ', 'κ Ori', 86.9391, -9.6697, 2.07, 1),
  (5, 26727, 'Alnitak', 'アルニタク', 'ζ Ori', 85.1897, -1.9425, 1.77, 1),
  (6, 26311, 'Alnilam', 'アルニラム', 'ε Ori', 84.0534, -1.2019, 1.69, 1),
  (7, 25930, 'Mintaka', 'ミンタカ', 'δ Ori', 83.0016, -0.2991, 2.23, 1),
  (8, 54061, 'Dubhe', 'ドゥベー', 'α UMa', 165.932, 61.751, 1.79, 2),
  (9, 53910, 'Merak', 'メラク', 'β UMa', 165.460, 56.382, 2.37, 2),
  (10, 58001, 'Phecda', 'フェクダ', 'γ UMa', 178.457, 53.694, 2.44, 2),
  (11, 59774, 'Megrez', 'メグレズ', 'δ UMa', 183.856, 57.032, 3.31, 2),
  (12, 62956, 'Alioth', 'アリオト', 'ε UMa', 193.507, 55.959, 1.77, 2),
  (13, 65378, 'Mizar', 'ミザール', 'ζ UMa', 200.981, 54.925, 2.27, 2),
  (14, 67301, 'Alkaid', 'アルカイド', 'η UMa', 206.885, 49.313, 1.86, 2),
  (15, 91262, 'Vega', 'ベガ', 'α Lyr', 279.2346, 38.7836, 0.03, 3),
  (16, 97649, 'Altair', 'アルタイル', 'α Aql', 297.696, 8.8683, 0.77, 4),
  (17, 102098, 'Deneb', 'デネブ', 'α Cyg', 310.3578, 45.2803, 1.25, 5);

insert into public.constellation_lines
  (id, constellation_id, star1_id, star2_id)
values
  (1, 1, 1, 3),
  (2, 1, 2, 4),
  (3, 1, 5, 6),
  (4, 1, 6, 7),
  (5, 1, 1, 5),
  (6, 1, 3, 7),
  (7, 1, 5, 4),
  (8, 1, 7, 2),
  (9, 2, 8, 9),
  (10, 2, 9, 10),
  (11, 2, 10, 11),
  (12, 2, 11, 12),
  (13, 2, 12, 13),
  (14, 2, 13, 14),
  (15, 6, 15, 16),
  (16, 6, 16, 17),
  (17, 6, 17, 15);

-- 公開用キーでは読み取りだけを許可する
alter table public.constellations enable row level security;
alter table public.stars enable row level security;
alter table public.constellation_lines enable row level security;

revoke all on public.constellations, public.stars, public.constellation_lines from anon, authenticated;
grant select on public.constellations, public.stars, public.constellation_lines to anon;

create policy "Anyone can read constellations" on public.constellations for select to anon using (true);
create policy "Anyone can read stars" on public.stars for select to anon using (true);
create policy "Anyone can read constellation lines" on public.constellation_lines for select to anon using (true);

commit;
