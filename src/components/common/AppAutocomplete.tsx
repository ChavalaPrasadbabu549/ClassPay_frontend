import React from 'react';
import { Autocomplete, Box, Checkbox, SxProps, TextField, Theme, Typography } from '@mui/material';

export interface AutocompleteOption<T extends string | number = string> {
  label: string;
  value: T;
  secondaryLabel?: string;
}

export interface AppAutocompleteProps<T extends string | number = string> {
  label: string;
  options: AutocompleteOption<T>[];
  value: T | null;
  onChange: (value: T | null) => void;
  placeholder?: string;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
  required?: boolean;
  disabled?: boolean;
  error?: boolean;
  helperText?: string;
  disableClearable?: boolean;
  sx?: SxProps<Theme>;
}

export function AppAutocomplete<T extends string | number = string>({
  label,
  options,
  value,
  onChange,
  placeholder,
  size = 'medium',
  fullWidth = true,
  required = false,
  disabled = false,
  error = false,
  helperText,
  disableClearable = false,
  sx,
}: AppAutocompleteProps<T>): React.ReactElement {
  const selectedOption = options.find((opt) => opt.value === value) ?? null;

  return (
    <Autocomplete
      options={options}
      value={selectedOption}
      onChange={(_, newValue) => onChange(newValue ? newValue.value : null)}
      getOptionLabel={(opt) => opt.label}
      isOptionEqualToValue={(opt, val) => opt.value === val.value}
      disabled={disabled}
      fullWidth={fullWidth}
      size={size}
      disableClearable={disableClearable as false}
      sx={sx}
      renderOption={(props, option) => {
        const { key, ...rest } = props;
        return (
          <Box component="li" key={key} {...rest}>
            <Box>
              <Typography variant="body2" fontWeight={600}>
                {option.label}
              </Typography>
              {option.secondaryLabel && (
                <Typography variant="caption" color="text.secondary">
                  {option.secondaryLabel}
                </Typography>
              )}
            </Box>
          </Box>
        );
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder={placeholder}
          required={required}
          error={error}
          helperText={helperText}
        />
      )}
    />
  );
}

export interface AppMultiAutocompleteProps<T extends string | number = string> {
  label: string;
  options: AutocompleteOption<T>[];
  value: T[];
  onChange: (value: T[]) => void;
  placeholder?: string;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
  disabled?: boolean;
  error?: boolean;
  helperText?: string;
  sx?: SxProps<Theme>;
}

export function AppMultiAutocomplete<T extends string | number = string>({
  label,
  options,
  value,
  onChange,
  placeholder,
  size = 'medium',
  fullWidth = true,
  disabled = false,
  error = false,
  helperText,
  sx,
}: AppMultiAutocompleteProps<T>): React.ReactElement {
  const selectedOptions = options.filter((opt) => value.includes(opt.value));

  return (
    <Autocomplete
      multiple
      disableCloseOnSelect
      options={options}
      value={selectedOptions}
      onChange={(_, newValues) => onChange(newValues.map((v) => v.value))}
      getOptionLabel={(opt) => opt.label}
      isOptionEqualToValue={(opt, val) => opt.value === val.value}
      disabled={disabled}
      fullWidth={fullWidth}
      size={size}
      sx={sx}
      renderOption={(props, option, { selected }) => {
        const { key, ...rest } = props;
        return (
          <Box component="li" key={key} {...rest}>
            <Checkbox size="small" checked={selected} sx={{ mr: 1 }} />
            <Box>
              <Typography variant="body2" fontWeight={600}>
                {option.label}
              </Typography>
              {option.secondaryLabel && (
                <Typography variant="caption" color="text.secondary">
                  {option.secondaryLabel}
                </Typography>
              )}
            </Box>
          </Box>
        );
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder={placeholder}
          error={error}
          helperText={helperText}
        />
      )}
    />
  );
}
