import React from 'react';
import { Typography, TypographyProps } from '@mui/material';

export interface AppTypographyProps extends TypographyProps {
  muted?: boolean;
  bold?: boolean;
  tabularNums?: boolean;
}

export const AppTypography: React.FC<AppTypographyProps> = ({
  muted = false,
  bold = false,
  tabularNums = false,
  color,
  fontWeight,
  sx,
  children,
  ...rest
}) => {
  return (
    <Typography
      color={color ?? (muted ? 'text.secondary' : undefined)}
      fontWeight={fontWeight ?? (bold ? 700 : undefined)}
      sx={[
        tabularNums ? { fontVariantNumeric: 'tabular-nums' } : {},
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
      {...rest}
    >
      {children}
    </Typography>
  );
};
