import React from 'react';
import { SxProps, Theme } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs, { Dayjs } from 'dayjs';

export interface AppDatePickerProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  minDate?: string;
  maxDate?: string;
  format?: string;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
  required?: boolean;
  disabled?: boolean;
  error?: boolean;
  helperText?: string;
  clearable?: boolean;
  sx?: SxProps<Theme>;
}

export const AppDatePicker: React.FC<AppDatePickerProps> = ({
  label,
  value,
  onChange,
  minDate,
  maxDate,
  format = 'DD-MM-YYYY',
  size = 'medium',
  fullWidth = true,
  required = false,
  disabled = false,
  error = false,
  helperText,
  clearable = false,
  sx,
}) => {
  const parsedValue: Dayjs | null = value && dayjs(value).isValid() ? dayjs(value) : null;
  const parsedMin: Dayjs | undefined = minDate && dayjs(minDate).isValid() ? dayjs(minDate) : undefined;
  const parsedMax: Dayjs | undefined = maxDate && dayjs(maxDate).isValid() ? dayjs(maxDate) : undefined;

  return (
    <DatePicker
      label={label}
      value={parsedValue}
      onChange={(nextVal) => {
        if (!nextVal) {
          onChange('');
        } else if (nextVal.isValid()) {
          onChange(nextVal.format('YYYY-MM-DD'));
        }
      }}
      minDate={parsedMin}
      maxDate={parsedMax}
      format={format}
      disabled={disabled}
      slotProps={{
        textField: {
          size,
          fullWidth,
          required,
          error,
          helperText,
          sx,
        },
        field: {
          clearable,
        },
      }}
    />
  );
};
