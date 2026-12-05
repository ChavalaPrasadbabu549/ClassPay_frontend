import React from 'react';
import { Box, Card, CardContent } from '@mui/material';
import { AppTypography } from './common';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  accentColor?: string;
  color?: string;
  bgColor?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  accentColor,
  color,
  bgColor,
}) => {
  const resolvedColor = accentColor ?? color ?? '#1E40AF';
  const resolvedBg = bgColor ?? `${resolvedColor}18`;

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1.5 }}>
          <Box>
            <AppTypography variant="body2" muted fontWeight={500} gutterBottom>
              {title}
            </AppTypography>
            <AppTypography variant="h5" bold tabularNums>
              {value}
            </AppTypography>
            {subtitle && (
              <AppTypography variant="caption" muted sx={{ mt: 0.5, display: 'block' }}>
                {subtitle}
              </AppTypography>
            )}
          </Box>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 2.5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: resolvedBg,
              color: resolvedColor,
              flexShrink: 0,
            }}
          >
            {icon}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
};
