import React, { useState, useEffect, useMemo, useCallback } from 'react';
// Canvas, OrbitControls, CompassRose は StarMap コンポーネント内で直接使用されていないため削除
import { Constellation } from './components/Constellation'; // Constellation は StarMap で使用
import { createTheme, ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Box from '@mui/material/Box';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Brightness4Icon from '@mui/icons-material/Brightness4';
import Brightness7Icon from '@mui/icons-material/Brightness7';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ExploreIcon from '@mui/icons-material/Explore';
import HeightIcon from '@mui/icons-material/Height';
import dayjs from 'dayjs';
import { LocationPicker } from './components/LocationPicker';
import { SearchBar } from './components/SearchBar';
import { TimePlayback } from './components/TimePlayback';
import { DEFAULT_LOCATION } from './utils/locations';
import { getActiveMeteorShower } from './utils/meteors';

// スターマップコンポーネント (StarMap は App 内で使用)
function StarMap({ showCompass, showAltitude, selectedDate, location, focusedObject, meteorShower }) {
  return (
    <Constellation 
      selectedDate={selectedDate} 
      location={location}
      showCompass={showCompass}
      showAltitude={showAltitude}
      focusedObject={focusedObject}
      meteorShower={meteorShower}
    />
  );
}

// メインアプリケーション
export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [showCompass, setShowCompass] = useState(true);
  const [showAltitude, setShowAltitude] = useState(true);
  const [showMeteors, setShowMeteors] = useState(true);
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [location, setLocation] = useState(DEFAULT_LOCATION);
  const [playDirection, setPlayDirection] = useState(0);
  const [focusedObject, setFocusedObject] = useState(null);

  const activeShower = useMemo(() => getActiveMeteorShower(selectedDate), [selectedDate]);
  const visibleShower = showMeteors ? activeShower : null;
  // 選択中の流星群が表示されていない間は、選択していないものとして扱う
  const visibleFocus = focusedObject?.type === 'meteorShower' && focusedObject.name !== visibleShower?.name
    ? null
    : focusedObject;

  // フォーカス解除のハンドラー
  const handleClearFocus = () => {
    setFocusedObject(null);
  };

  // ESCキーでフォーカス解除
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        handleClearFocus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // 日時選択のハンドラー（選択中の天体があれば、新しい日時の位置に視点を向け直す）
  const handleDateSelect = (date) => {
    setSelectedDate(date);
    setFocusedObject(current => current && { ...current });
  };

  // 観測地点選択のハンドラー（日時選択と同じく、選択中の天体に視点を向け直す）
  const handleLocationChange = useCallback((newLocation) => {
    setLocation(newLocation);
    setFocusedObject(current => current && { ...current });
  }, []);

  // 背景クリックでフォーカス解除
  const handleBackgroundClick = (event) => {
    // クリックがツールバーやUI要素以外の場合のみフォーカス解除
    if (event.target.tagName === 'CANVAS') {
      handleClearFocus();
    }
  };

  const theme = useMemo(() => createTheme({
    palette: {
      mode: darkMode ? 'dark' : 'light',
      primary: {
        main: darkMode ? '#1a237e' : '#3f51b5',
      },
      background: {
        default: darkMode ? '#000000' : '#ffffff',
        paper: darkMode ? '#1a1a1a' : '#f5f5f5',
      },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          // 標準の inherit は、動くラベルが多いとスタイルの再計算が非常に重くなるため、同じ結果になる値を直接指定する
          '*, *::before, *::after': { boxSizing: 'border-box' },
        },
      },
    },
  }), [darkMode]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
        <AppBar position="static" color="primary" enableColorOnDark>
          <Toolbar>
            <Typography variant="h6" component="div" sx={{ flexGrow: 0, mr: 2, display: { xs: 'none', sm: 'block' } }}>
              星図表示アプリケーション
            </Typography>
            <SearchBar onResultSelect={setFocusedObject} meteorShowerName={visibleShower?.name} />
            <Box sx={{ flexGrow: 1 }} />
            <IconButton
              onClick={() => setShowCompass(!showCompass)}
              color="inherit"
              sx={{ mr: 1 }}
              title="方位表示の切り替え"
            >
              <ExploreIcon />
            </IconButton>
            <IconButton
              onClick={() => setShowAltitude(!showAltitude)}
              color="inherit"
              sx={{ mr: 1 }}
              title="高度線の表示/非表示"
            >
              <HeightIcon />
            </IconButton>
            {activeShower && (
              <IconButton
                onClick={() => setShowMeteors(!showMeteors)}
                color="inherit"
                sx={{ mr: 1 }}
                title="流星群の表示/非表示"
              >
                <AutoAwesomeIcon />
              </IconButton>
            )}
            <IconButton 
              onClick={() => setDarkMode(!darkMode)} 
              color="inherit"
              title="ダークモード切り替え"
            >
              {darkMode ? <Brightness7Icon /> : <Brightness4Icon />}
            </IconButton>
          </Toolbar>
        </AppBar>
        
        <Box 
          sx={{ 
            flexGrow: 1, 
            position: 'relative',
            isolation: 'isolate', // 星図内のラベルがダイアログなどより手前に出ないようにする
            backgroundColor: darkMode ? '#000000' : '#ffffff',
            overflow: 'hidden'
          }}
          onClick={handleBackgroundClick}
          data-testid="starmap-container" // Add data-testid
        >
          <StarMap
            showCompass={showCompass}
            showAltitude={showAltitude}
            selectedDate={selectedDate}
            location={location}
            focusedObject={visibleFocus}
            meteorShower={visibleShower}
          />
        </Box>
        <LocationPicker location={location} onLocationChange={handleLocationChange} />
        <TimePlayback
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          onDateSelect={handleDateSelect}
          direction={playDirection}
          onDirectionChange={setPlayDirection}
        />
      </Box>
    </ThemeProvider>
  );
}
