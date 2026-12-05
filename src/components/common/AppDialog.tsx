import React from 'react';
import {
  Box,
  Breakpoint,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { AppButton } from './AppButton';

export interface AppDialogProps {
  open: boolean;
  title: React.ReactNode;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: Breakpoint | false;
  fullWidth?: boolean;
  onSubmit?: (e: React.FormEvent) => void;
  submitLabel?: string;
  cancelLabel?: string;
  submitColor?: 'primary' | 'secondary' | 'success' | 'warning' | 'error';
  submitDisabled?: boolean;
  loading?: boolean;
  actions?: React.ReactNode;
}

export const AppDialog: React.FC<AppDialogProps> = ({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'xs',
  fullWidth = true,
  onSubmit,
  submitLabel = 'Save',
  cancelLabel = 'Cancel',
  submitColor = 'primary',
  submitDisabled = false,
  loading = false,
  actions,
}) => {
  const inner = (
    <>
      <DialogTitle sx={{ pr: 6 }}>
        <Typography variant="h6" component="span" display="block">
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.25 }}>
            {subtitle}
          </Typography>
        )}
        <IconButton
          aria-label="close"
          onClick={onClose}
          size="small"
          sx={{ position: 'absolute', right: 12, top: 12, color: 'text.secondary' }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>{children}</DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        {actions ?? (
          <>
            <AppButton onClick={onClose} color="inherit">
              {cancelLabel}
            </AppButton>
            {onSubmit && (
              <AppButton
                type="submit"
                variant="contained"
                color={submitColor}
                disabled={submitDisabled}
                loading={loading}
              >
                {submitLabel}
              </AppButton>
            )}
          </>
        )}
      </DialogActions>
    </>
  );

  return (
    <Dialog open={open} onClose={onClose} maxWidth={maxWidth} fullWidth={fullWidth}>
      {onSubmit ? (
        <Box component="form" onSubmit={onSubmit}>
          {inner}
        </Box>
      ) : (
        inner
      )}
    </Dialog>
  );
};
