import React, { useEffect, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { Constellation2D } from './Constellation2D';
import { Constellation3D } from './Constellation3D';
import { fetchConstellations } from '../services/starService';

// 星座全体を表示するコンポーネント
export const Constellation = ({ selectedDate, location, showCompass, showAltitude, focusedObject, meteorShower }) => {
  const [constellationData, setConstellationData] = useState(null);
  const [error, setError] = useState(null);
  const [use2D, setUse2D] = useState(false);

  // WebGL2サポートチェック（three.js は WebGL 1 に対応していない）
  useEffect(() => {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) {
      setUse2D(true);
      console.log('WebGL2がサポートされていないため、2Dモードで表示します。');
    }
  }, []);

  useEffect(() => {
    const loadConstellationData = async () => {
      try {
        const data = await fetchConstellations();
        setConstellationData(data);
        setError(null);
      } catch (err) {
        console.error('星座データの取得に失敗しました:', err);
        setError(err.message);
      }
    };

    loadConstellationData();
  }, []);

  if (error) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography color="error">
          データの取得に失敗しました: {error}
        </Typography>
      </Box>
    );
  }

  if (!constellationData) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography>データを読み込み中...</Typography>
      </Box>
    );
  }

  if (use2D) {
    return <Constellation2D constellationData={constellationData} />;
  }

  // Note: Wrapping Constellation3D in a div to reliably apply data-testid for testing.
  // Add height: 100% to the wrapper div to ensure it fills the parent Box.
  return (
    <div data-testid="constellation-container" style={{ height: '100%' }}>
      <Constellation3D
        constellationData={constellationData}
        selectedDate={selectedDate}
        location={location}
        showCompass={showCompass}
        showAltitude={showAltitude}
        focusedObject={focusedObject}
        meteorShower={meteorShower}
      />
    </div>
  );
};
