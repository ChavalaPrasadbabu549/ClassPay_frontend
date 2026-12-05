import React from 'react';
import { Button, ButtonProps, CircularProgress, Tooltip } from '@mui/material';

export interface AppButtonProps extends ButtonProps {
  loading?: boolean;
  tooltip?: string;
}

export const AppButton: React.FC<AppButtonProps> = ({
  loading = false,
  tooltip,
  disabled,
  startIcon,
  children,
  ...rest
}) => {
  const buttonEl = (
    <Button
      disabled={disabled || loading}
      startIcon={loading ? <CircularProgress size={16} color="inherit" /> : startIcon}
      {...rest}
    >
      {children}
    </Button>
  );

  if (tooltip) {
    return (
      <Tooltip title={tooltip}>
        <span>{buttonEl}</span>
      </Tooltip>
    );
  }

  return buttonEl;
};
