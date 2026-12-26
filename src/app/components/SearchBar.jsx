import React, { useState, useEffect } from 'react';
import { Autocomplete, TextField, CircularProgress } from '@mui/material';
import { searchCelestialObjects } from '../services/starService';
import StarIcon from '@mui/icons-material/Star';
import PublicIcon from '@mui/icons-material/Public';

// 時間の早送り中に毎フレーム作り直さないよう、memo で囲む
export const SearchBar = React.memo(function SearchBar({ onResultSelect }) {
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // 検索クエリが空の場合は検索しない
    if (!inputValue.trim()) {
      setOptions([]);
      return;
    }

    // 入力が変わった後に届いた古い検索結果は無視する
    let isCurrent = true;

    // 検索を実行
    const searchTimer = setTimeout(async () => {
      setLoading(true);
      try {
        const results = await searchCelestialObjects(inputValue);
        if (!isCurrent) return;
        // 星と星座の結果を統合
        const combinedResults = [
          ...results.stars.map(star => ({
            ...star,
            type: 'star',
            label: `${star.name_jp || star.name} (${star.bayer_designation || '名称不明'})`
          })),
          ...results.constellations.map(constellation => ({
            ...constellation,
            type: 'constellation',
            label: `${constellation.name_jp} (${constellation.name})`,
            right_ascension_center: parseFloat(constellation.right_ascension_center),
            declination_center: parseFloat(constellation.declination_center)
          }))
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
  }, [inputValue]);

  return (
    <Autocomplete
      sx={{ width: 300 }}
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      inputValue={inputValue}
      onInputChange={(event, newInputValue) => {
        setInputValue(newInputValue);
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
      filterOptions={(x) => x} // 絞り込みはAPI側で行う
      loading={loading}
      renderOption={(props, option) => (
        <li {...props}>
          {option.type === 'star' ? <StarIcon sx={{ mr: 1 }} /> : <PublicIcon sx={{ mr: 1 }} />}
          {option.label}
        </li>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          label="星・星座を検索"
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
