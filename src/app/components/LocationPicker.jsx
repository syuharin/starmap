import React, { useRef, useState } from 'react';
import { Button, Divider, ListItemIcon, ListItemText, Menu, MenuItem, Paper, Snackbar } from '@mui/material';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import PlaceIcon from '@mui/icons-material/Place';
import { CITIES } from '../utils/locations';

// 観測地点の名前のボタンと、押すと開く地点の一覧を表示するコンポーネント
export const LocationPicker = React.memo(function LocationPicker({ location, onLocationChange }) {
  const [anchor, setAnchor] = useState(null);
  const [isLocating, setIsLocating] = useState(false);
  const [hasError, setHasError] = useState(false);
  const latestRequest = useRef(null);

  const handleCitySelect = (city) => {
    latestRequest.current = null; // 取得中の現在地が後から届いても使わない
    setIsLocating(false);
    setAnchor(null);
    onLocationChange(city);
  };

  const handleCurrentLocation = () => {
    const request = {};
    latestRequest.current = request;
    setIsLocating(true);
    setHasError(false);
    setAnchor(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (latestRequest.current !== request) return;
        setIsLocating(false);
        onLocationChange({ name: '現在地', latitude: coords.latitude, longitude: coords.longitude });
      },
      () => {
        if (latestRequest.current !== request) return;
        setIsLocating(false);
        setHasError(true);
      },
      { timeout: 10000 }
    );
  };

  return (
    <>
      <Paper
        elevation={3}
        sx={{ position: 'fixed', bottom: 64, left: '50%', transform: 'translateX(-50%)', borderRadius: 6 }}
      >
        <Button
          onClick={(event) => setAnchor(event.currentTarget)}
          color="inherit"
          size="small"
          startIcon={<PlaceIcon />}
          title="観測地点を選択する"
          sx={{ px: 2, borderRadius: 6, whiteSpace: 'nowrap' }}
          data-testid="current-location"
        >
          {isLocating ? '現在地を取得中…' : location.name}
        </Button>
      </Paper>

      <Menu
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <MenuItem onClick={handleCurrentLocation}>
          <ListItemIcon><MyLocationIcon fontSize="small" /></ListItemIcon>
          <ListItemText>現在地を使う</ListItemText>
        </MenuItem>
        <Divider />
        {CITIES.map(city => (
          <MenuItem key={city.name} selected={city === location} onClick={() => handleCitySelect(city)}>
            {city.name}
          </MenuItem>
        ))}
      </Menu>

      <Snackbar
        open={hasError}
        onClose={() => setHasError(false)}
        autoHideDuration={6000}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        message="現在地を取得できませんでした。位置情報の許可を確認するか、都市を選んでください。"
      />
    </>
  );
});
