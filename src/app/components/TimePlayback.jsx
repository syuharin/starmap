import React, { useEffect } from 'react';
import { IconButton, Paper, Typography } from '@mui/material';
import PauseIcon from '@mui/icons-material/Pause';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';

const SPEED = 600; // 再生中は1秒で10分進む

// 表示中の日時と、時間を早送りするボタンを表示するコンポーネント
export const TimePlayback = ({ selectedDate, onDateChange, isPlaying, onPlayingChange }) => {
  useEffect(() => {
    if (!isPlaying) return;

    let previous = performance.now();
    let frame = requestAnimationFrame(function advance(now) {
      const elapsed = now - previous;
      previous = now;
      onDateChange(date => date.add(elapsed * SPEED, 'millisecond'));
      frame = requestAnimationFrame(advance);
    });
    return () => cancelAnimationFrame(frame);
  }, [isPlaying, onDateChange]);

  return (
    <Paper
      elevation={3}
      sx={{
        position: 'fixed',
        bottom: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        display: 'flex',
        alignItems: 'center',
        pr: 2,
        borderRadius: 6
      }}
    >
      <IconButton
        onClick={() => onPlayingChange(!isPlaying)}
        color="inherit"
        title={isPlaying ? '時間を止める' : '時間を早送りする'}
      >
        {isPlaying ? <PauseIcon /> : <PlayArrowIcon />}
      </IconButton>
      <Typography
        variant="body2"
        noWrap
        sx={{ fontVariantNumeric: 'tabular-nums' }}
        data-testid="current-time"
      >
        {selectedDate.format('YYYY/MM/DD HH:mm')}
      </Typography>
    </Paper>
  );
};
