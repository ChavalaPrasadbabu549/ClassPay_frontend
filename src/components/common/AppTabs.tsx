import React from 'react';
import { Chip, Stack, SxProps, Tab, Tabs, TabsProps, Theme } from '@mui/material';

export interface TabOption<T extends string | number = string> {
  label: string;
  value: T;
  icon?: React.ReactElement;
  disabled?: boolean;
  badgeCount?: number;
}

export interface AppTabsProps<T extends string | number = string> {
  value: T;
  onChange: (value: T) => void;
  tabs: TabOption<T>[];
  variant?: TabsProps['variant'];
  scrollButtons?: TabsProps['scrollButtons'];
  centered?: boolean;
  withBottomBorder?: boolean;
  sx?: SxProps<Theme>;
}

export function AppTabs<T extends string | number = string>({
  value,
  onChange,
  tabs,
  variant = 'scrollable',
  scrollButtons = 'auto',
  centered = false,
  withBottomBorder = true,
  sx,
}: AppTabsProps<T>): React.ReactElement {
  return (
    <Tabs
      value={value}
      onChange={(_, nextVal) => onChange(nextVal as T)}
      variant={variant}
      scrollButtons={scrollButtons}
      centered={centered}
      sx={[
        withBottomBorder ? { borderBottom: '1px solid', borderColor: 'divider' } : {},
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {tabs.map((tab) => (
        <Tab
          key={String(tab.value)}
          value={tab.value}
          icon={tab.icon}
          iconPosition={tab.icon ? 'start' : undefined}
          disabled={tab.disabled}
          label={
            tab.badgeCount !== undefined ? (
              <Stack direction="row" spacing={1} alignItems="center">
                <span>{tab.label}</span>
                <Chip label={tab.badgeCount} size="small" color={value === tab.value ? 'primary' : 'default'} />
              </Stack>
            ) : (
              tab.label
            )
          }
        />
      ))}
    </Tabs>
  );
}
