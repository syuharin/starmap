import React, { useState, useEffect } from 'react';
import { Autocomplete, TextField, CircularProgress } from '@mui/material';
import { searchCelestialObjects } from '../services/starService';
import StarIcon from '@mui/icons-material/Star';
import PublicIcon from '@mui/icons-material/Public';
import CircleIcon from '@mui/icons-material/Circle';
import NightlightIcon from '@mui/icons-material/Nightlight';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { PLANETS } from '../utils/astronomy';
import { METEOR_SHOWERS } from '../utils/meteors';

const MOON = { type: 'moon', id: 'moon', name: 'Moon', name_jp: '月', label: '月 (Moon)' };

const OPTION_ICONS = {
  star: StarIcon,
  constellation: PublicIcon,
  planet: CircleIcon,
  moon: NightlightIcon,
  meteorShower: AutoAwesomeIcon,
};

// meteorShowerName は表示中の流星群の名前。表示中のものだけを検索できる
// 時間の早送り中に毎フレーム作り直さないよう、memo で囲む
export const SearchBar = React.memo(function SearchBar({ onResultSelect, meteorShowerName }) {
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [query, setQuery] = useState(''); // 検索する文字。候補を選んで入力欄が書き換わったときは変えない
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // 検索クエリが空の場合は検索しない
    if (!query.trim()) {
      setOptions([]);
      return;
    }

    // 入力が変わった後に届いた古い検索結果は無視する
    let isCurrent = true;

    // 検索を実行
    const searchTimer = setTimeout(async () => {
      setLoading(true);
      try {
        const results = await searchCelestialObjects(query);
        if (!isCurrent) return;
        const showers = METEOR_SHOWERS
          .filter(({ name }) => name === meteorShowerName)
          .map(shower => ({ ...shower, type: 'meteorShower', id: shower.name, label: shower.name }));
        const planets = PLANETS
          .map(planet => ({ ...planet, type: 'planet', id: planet.name, label: `${planet.name_jp} (${planet.name})` }));
        const keyword = query.trim().toLowerCase();
        // 星座・星・惑星・月・流星群の結果を統合（星座名は「さそり座η星」などにも含まれるため、星座を先に出す）
        const combinedResults = [
          ...results.constellations.map(constellation => ({
            ...constellation,
            type: 'constellation',
            label: `${constellation.name_jp} (${constellation.name})`,
            right_ascension_center: parseFloat(constellation.right_ascension_center),
            declination_center: parseFloat(constellation.declination_center)
          })),
          ...results.stars.map(star => ({
            ...star,
            type: 'star',
            label: `${star.name_jp || star.name} (${star.bayer_designation || '名称不明'})`
          })),
          ...[...planets, { ...MOON }, ...showers].filter(({ label }) => label.toLowerCase().includes(keyword))
        ];
        setOptions(combinedResults);
      } catch (error) {
        if (!isCurrent) return;
        console.error('検索エラー:', error);
        setOptions([]);
      } finally {
        if (isCurrent) setLoading(false);
      }
    }, 300); // 300ms後に検索を実行（タイピング中の過剰なAPIコールを防ぐ）

    return () => {
      isCurrent = false;
      clearTimeout(searchTimer);
      setLoading(false);
    };
  }, [query, meteorShowerName]);

  return (
    <Autocomplete
      sx={{ width: 300 }}
      open={open}
      onOpen={() => {
        // Autocomplete は選択中と同じオブジェクトを選んでも onChange を呼ばないため、複製して選び直せるようにする
        setOptions(current => current.map(option => ({ ...option })));
        setOpen(true);
      }}
      onClose={() => setOpen(false)}
      inputValue={inputValue}
      onInputChange={(event, newInputValue, reason) => {
        setInputValue(newInputValue);
        if (reason !== 'reset') setQuery(newInputValue);
      }}
      onChange={(event, newValue) => {
        onResultSelect(newValue || null);
      }}
      clearOnBlur={false}
      clearOnEscape={true}
      isOptionEqualToValue={(option, value) => 
        option.type === value.type && option.id === value.id
      }
      getOptionLabel={(option) => option.label || ''}
      options={options}
      filterOptions={(x) => x} // 絞り込みは検索時に済んでいる
      loading={loading}
      renderOption={(props, option) => {
        const Icon = OPTION_ICONS[option.type];
        return (
          <li {...props}>
            <Icon sx={{ mr: 1 }} />
            {option.label}
          </li>
        );
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label="天体を検索"
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <React.Fragment>
                {loading ? <CircularProgress color="inherit" size={20} /> : null}
                {params.InputProps.endAdornment}
              </React.Fragment>
            ),
          }}
        />
      )}
    />
  );
});
