import React, { useEffect } from 'react';
import { Button, IconButton, Paper } from '@mui/material';
import FastForwardIcon from '@mui/icons-material/FastForward';
import FastRewindIcon from '@mui/icons-material/FastRewind';
import PauseIcon from '@mui/icons-material/Pause';
import dayjs from 'dayjs';
import { DateTimePicker } from './DateTimePicker';

const SPEED = 600; // 再生中は1秒で10分進む（巻き戻し中は戻る）

// 時間の巻き戻し・早送りのボタンと、日時の選択を表示するコンポーネント
// direction は 1 が早送り、-1 が巻き戻し、0 が停止
export const TimePlayback = ({ selectedDate, onDateChange, onDateSelect, direction, onDirectionChange }) => {
  useEffect(() => {
    if (!direction) return;

    let previous = performance.now();
    let frame = requestAnimationFrame(function advance(now) {
      const elapsed = now - previous;
      previous = now;
      onDateChange(date => date.add(elapsed * SPEED * direction, 'millisecond'));
      frame = requestAnimationFrame(advance);
    });
    return () => cancelAnimationFrame(frame);
  }, [direction, onDateChange]);

  const renderPlayButton = (buttonDirection, title, icon) => {
    const isActive = direction === buttonDirection;
    return (
      <IconButton
        onClick={() => onDirectionChange(isActive ? 0 : buttonDirection)}
        color="inherit"
        title={isActive ? '時間を止める' : title}
      >
        {isActive ? <PauseIcon /> : icon}
      </IconButton>
    );
  };

  const handleNow = () => {
    onDirectionChange(0);
    onDateSelect(dayjs());
  };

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
        borderRadius: 6
      }}
    >
      {renderPlayButton(-1, '時間を巻き戻す', <FastRewindIcon />)}
      <DateTimePicker
        selectedDate={selectedDate}
        onDateChange={onDateSelect}
        onOpen={() => onDirectionChange(0)}
      />
      {renderPlayButton(1, '時間を早送りする', <FastForwardIcon />)}
      <Button onClick={handleNow} color="inherit" title="現在の日時に戻す" sx={{ borderRadius: 6 }}>
        現在
      </Button>
    </Paper>
  );
};
