import React from 'react';
import { Box, Stack, Tooltip } from '@mui/material';
import { formatCurrency } from '../utils/formatters';
import { AppTypography } from './common';

export interface BarDatum {
  label: string;
  primary: number;
  secondary?: number;
}

interface SimpleBarChartProps {
  data: BarDatum[];
  primaryLabel: string;
  secondaryLabel?: string;
  primaryColor?: string;
  secondaryColor?: string;
}

export const SimpleBarChart: React.FC<SimpleBarChartProps> = ({
  data,
  primaryLabel,
  secondaryLabel,
  primaryColor = '#1E40AF',
  secondaryColor = '#F59E0B',
}) => {
  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.primary, d.secondary ?? 0]),
  );

  return (
    <Box>
      <Stack direction="row" spacing={3} sx={{ mb: 2 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Box sx={{ width: 12, height: 12, borderRadius: 0.75, bgcolor: primaryColor }} />
          <AppTypography variant="caption" fontWeight={600} muted>
            {primaryLabel}
          </AppTypography>
        </Stack>
        {secondaryLabel && (
          <Stack direction="row" spacing={1} alignItems="center">
            <Box sx={{ width: 12, height: 12, borderRadius: 0.75, bgcolor: secondaryColor }} />
            <AppTypography variant="caption" fontWeight={600} muted>
              {secondaryLabel}
            </AppTypography>
          </Stack>
        )}
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))`,
          gap: 1.5,
          alignItems: 'end',
          height: 210,
          pt: 2,
          pb: 1,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        {data.map((d) => {
          const primaryPct = Math.max(4, Math.round((d.primary / maxVal) * 100));
          const secondaryPct =
            d.secondary !== undefined
              ? Math.max(4, Math.round((d.secondary / maxVal) * 100))
              : 0;

          return (
            <Box
              key={d.label}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                height: '100%',
                justifyContent: 'flex-end',
              }}
            >
              <Stack
                direction="row"
                spacing={0.5}
                alignItems="flex-end"
                sx={{ height: '100%', width: '100%', justifyContent: 'center' }}
              >
                <Tooltip title={`${primaryLabel}: ${formatCurrency(d.primary)}`} arrow>
                  <Box
                    sx={{
                      width: secondaryLabel ? 16 : 26,
                      height: `${primaryPct}%`,
                      bgcolor: primaryColor,
                      borderRadius: '6px 6px 0 0',
                      transition: 'height 0.25s ease',
                      '&:hover': { opacity: 0.85 },
                    }}
                  />
                </Tooltip>
                {secondaryLabel && d.secondary !== undefined && (
                  <Tooltip title={`${secondaryLabel}: ${formatCurrency(d.secondary)}`} arrow>
                    <Box
                      sx={{
                        width: 16,
                        height: `${secondaryPct}%`,
                        bgcolor: secondaryColor,
                        borderRadius: '6px 6px 0 0',
                        transition: 'height 0.25s ease',
                        '&:hover': { opacity: 0.85 },
                      }}
                    />
                  </Tooltip>
                )}
              </Stack>
              <AppTypography variant="caption" muted fontWeight={600} sx={{ mt: 1 }}>
                {d.label}
              </AppTypography>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};
