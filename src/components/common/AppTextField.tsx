import React, { useState } from 'react';
import { IconButton, InputAdornment, TextField, TextFieldProps } from '@mui/material';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';

export type AppTextFieldProps = TextFieldProps & {
  startAdornment?: React.ReactNode;
  endAdornment?: React.ReactNode;
  showPasswordToggle?: boolean;
};

export const AppTextField: React.FC<AppTextFieldProps> = ({
  fullWidth = true,
  size = 'medium',
  type,
  startAdornment,
  endAdornment,
  showPasswordToggle = true,
  slotProps,
  ...rest
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPasswordField = type === 'password' && showPasswordToggle;
  const resolvedType = isPasswordField && showPassword ? 'text' : type;

  const passwordToggleAdornment = isPasswordField ? (
    <InputAdornment position="end">
      <IconButton
        aria-label={showPassword ? 'Hide password' : 'Show password'}
        onClick={() => setShowPassword((prev) => !prev)}
        onMouseDown={(e) => e.preventDefault()}
        edge="end"
        size="small"
      >
        {showPassword ? <VisibilityOutlinedIcon fontSize="small" /> : <VisibilityOffOutlinedIcon fontSize="small" />}
      </IconButton>
    </InputAdornment>
  ) : undefined;

  const resolvedEndAdornment = endAdornment ? (
    <InputAdornment position="end">{endAdornment}</InputAdornment>
  ) : (
    passwordToggleAdornment
  );

  return (
    <TextField
      fullWidth={fullWidth}
      size={size}
      type={resolvedType}
      slotProps={{
        ...slotProps,
        input: {
          ...(startAdornment ? { startAdornment: <InputAdornment position="start">{startAdornment}</InputAdornment> } : {}),
          ...(resolvedEndAdornment ? { endAdornment: resolvedEndAdornment } : {}),
          ...(slotProps?.input ?? {}),
        },
      }}
      {...rest}
    />
  );
};
