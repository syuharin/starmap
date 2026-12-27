import React from 'react';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';
import { DateTimeField } from '@mui/x-date-pickers/DateTimeField';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import 'dayjs/locale/ja';
import { Box, Button, Popover, Slider, alpha, useMediaQuery } from '@mui/material';

dayjs.locale('ja');

const HOUR_MARKS = [0, 6, 12, 18].map(hour => ({ value: hour * 60, label: `${hour}時` }));

// 表示中の日時のボタンと、押すと開く日時の選択画面。選んだ日時はすぐ星図に反映する
export const DateTimePicker = ({ selectedDate, onDateChange, onOpen }) => {
  const [anchor, setAnchor] = React.useState(null);
  const isWide = useMediaQuery('(min-width:700px)');
  const minDate = dayjs().subtract(100, 'year');
  const maxDate = dayjs().add(100, 'year');

  const handleOpen = (event) => {
    onOpen();
    setAnchor(event.currentTarget);
  };

  // 入力途中の値や範囲外の値は反映しない
  const handleFieldChange = (date, { validationError }) => {
    if (date && !validationError) onDateChange(date);
  };

  const handleTimeChange = (_, minutes) => {
    onDateChange(selectedDate.hour(Math.floor(minutes / 60)).minute(minutes % 60));
  };

  return (
    <>
      <Button
        onClick={handleOpen}
        color="inherit"
        title="日時を選択する"
        sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
        data-testid="current-time"
      >
        {selectedDate.format('YYYY/MM/DD HH:mm')}
      </Button>

      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        // 星図が隠れないよう半透明にし、幅があるときは画面中央を避けて左に開く
        anchorOrigin={isWide ? { vertical: 'bottom', horizontal: 'left' } : { vertical: 'top', horizontal: 'center' }}
        transformOrigin={isWide ? { vertical: 'bottom', horizontal: 368 } : { vertical: 'bottom', horizontal: 'center' }}
        slotProps={{
          paper: {
            sx: {
              backgroundColor: theme => alpha(theme.palette.background.paper, 0.5),
              backgroundImage: 'none',
            },
          },
        }}
      >
        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="ja">
          <Box sx={{ width: 320, pt: 2 }}>
            <Box sx={{ px: 3 }}>
              <DateTimeField
                label="日時"
                value={selectedDate}
                onChange={handleFieldChange}
                minDateTime={minDate}
                maxDateTime={maxDate}
                format="YYYY/MM/DD HH:mm"
                size="small"
                fullWidth
              />
              <Slider
                value={selectedDate.hour() * 60 + selectedDate.minute()}
                onChange={handleTimeChange}
                max={1439}
                step={10}
                marks={HOUR_MARKS}
                color="secondary"
                aria-label="時刻"
                sx={{ mt: 1 }}
              />
            </Box>
            {/* 素早く入力すると途中の月（12月なら1月）の表示が残るため、月が変わったら作り直す */}
            <DateCalendar
              key={selectedDate.format('YYYY-MM')}
              value={selectedDate}
              onChange={onDateChange}
              minDate={minDate}
              maxDate={maxDate}
              slotProps={{ calendarHeader: { format: 'YYYY年M月' } }}
            />
          </Box>
        </LocalizationProvider>
      </Popover>
    </>
  );
};
