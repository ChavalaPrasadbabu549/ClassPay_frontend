import React from 'react';
import { Chip } from '@mui/material';

interface StatusChipProps {
  label?: string;
  status?: string;
  size?: 'small' | 'medium';
}

export const StatusChip: React.FC<StatusChipProps> = ({ label, status, size = 'small' }) => {
  const text = label ?? status ?? '';
  const normalized = text.toLowerCase();

  let color: 'success' | 'warning' | 'error' | 'info' | 'default' = 'default';
  if (['active', 'paid', 'success', 'verified', 'completed', 'sent', 'delivered'].includes(normalized)) {
    color = 'success';
  } else if (['partial', 'pending', 'warning', 'queued', 'due'].includes(normalized)) {
    color = 'warning';
  } else if (['inactive', 'unpaid', 'expired', 'failed', 'critical'].includes(normalized)) {
    color = 'error';
  } else if (['info', 'upcoming', 'restored'].includes(normalized)) {
    color = 'info';
  }

  return <Chip label={text} color={color} size={size} variant="outlined" />;
};
