-- こと座・わし座・はくちょう座に星と星座線を加える。supabase/add-constellations.sql を実行済みのプロジェクトの SQL Editor で、1回だけ実行する。
-- すでに追加済みの場合はエラーになり、何も変更しない。
-- 星の位置（J2000.0）・等級・固有名の出典: IAU Catalog of Star Names（CC BY）。固有名のない星は Wikidata（CC0）
begin;

insert into public.stars
  (id, hip_number, name, name_jp, bayer_designation, right_ascension, declination, magnitude, constellation_id)
values
  (97, 92420, 'Sheliak', 'シェリアク', 'β Lyr', 282.5200, 33.3627, 3.60, 3),
  (98, 93194, 'Sulafat', 'スラファト', 'γ Lyr', 284.7359, 32.6896, 3.25, 3),
  (99, 92791, 'Delta2 Lyrae', 'こと座δ²星', 'δ² Lyr', 283.6262, 36.8986, 4.30, 3),
  (100, 91971, 'Zeta1 Lyrae', 'こと座ζ¹星', 'ζ¹ Lyr', 281.1932, 37.6051, 4.36, 3),
  (101, 98036, 'Alshain', 'アルシャイン', 'β Aql', 298.8283, 6.4068, 3.71, 4),
  (102, 97278, 'Tarazed', 'タラゼド', 'γ Aql', 296.5649, 10.6133, 2.72, 4),
  (103, 95501, 'Delta Aquilae', 'わし座δ星', 'δ Aql', 291.3757, 3.1151, 3.36, 4),
  (104, 93747, 'Okab', 'オカブ', 'ζ Aql', 286.3525, 13.8635, 2.99, 4),
  (105, 99473, 'Theta Aquilae', 'わし座θ星', 'θ Aql', 302.8262, -0.8215, 3.22, 4),
  (106, 93805, 'Lambda Aquilae', 'わし座λ星', 'λ Aql', 286.5622, -4.8826, 3.43, 4),
  (107, 95947, 'Albireo', 'アルビレオ', 'β Cyg', 292.6804, 27.9597, 3.37, 5),
  (108, 100453, 'Sadr', 'サドル', 'γ Cyg', 305.5571, 40.2567, 2.23, 5),
  (109, 97165, 'Fawaris', 'ファワリス', 'δ Cyg', 296.2437, 45.1308, 2.90, 5),
  (110, 102488, 'Aljanah', 'アルジャナー', 'ε Cyg', 311.5528, 33.9703, 2.48, 5),
  (111, 98110, 'Eta Cygni', 'はくちょう座η星', 'η Cyg', 299.0765, 35.0834, 3.88, 5);

insert into public.constellation_lines
  (id, constellation_id, star1_id, star2_id)
values
  (91, 3, 15, 100),
  (92, 3, 100, 99),
  (93, 3, 99, 98),
  (94, 3, 98, 97),
  (95, 3, 97, 100),
  (96, 4, 102, 16),
  (97, 4, 16, 101),
  (98, 4, 16, 103),
  (99, 4, 103, 106),
  (100, 4, 104, 103),
  (101, 4, 103, 105),
  (102, 5, 17, 108),
  (103, 5, 108, 111),
  (104, 5, 111, 107),
  (105, 5, 109, 108),
  (106, 5, 108, 110);

-- 星座の中心を、1つの星の位置から星全体の中心に改める
update public.constellations set right_ascension_center = 282.31, declination_center = 35.88 where id = 3;
update public.constellations set right_ascension_center = 294.34, declination_center = 5.34 where id = 4;
update public.constellations set right_ascension_center = 302.39, declination_center = 38.17 where id = 5;

commit;
