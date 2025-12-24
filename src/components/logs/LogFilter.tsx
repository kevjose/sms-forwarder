import { useState } from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import FilterListIcon from '@mui/icons-material/FilterList';
import { SmsLog } from '../../types';

interface LogFilterProps {
  currentStatus?: SmsLog['status'];
  onStatusChange: (status?: SmsLog['status']) => void;
}

const statusOptions: { value: SmsLog['status'] | undefined; label: string }[] = [
  { value: undefined, label: 'All' },
  { value: 'forwarded', label: 'Forwarded' },
  { value: 'failed', label: 'Failed' },
  { value: 'skipped', label: 'Skipped' },
];

export default function LogFilter({ currentStatus, onStatusChange }: LogFilterProps) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const currentLabel =
    statusOptions.find((opt) => opt.value === currentStatus)?.label || 'All';

  return (
    <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
      <Chip
        icon={<FilterListIcon />}
        label={`Status: ${currentLabel}`}
        onClick={(e) => setAnchorEl(e.currentTarget)}
        variant={currentStatus ? 'filled' : 'outlined'}
        color={currentStatus ? 'primary' : 'default'}
      />

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
      >
        {statusOptions.map((option) => (
          <MenuItem
            key={option.label}
            selected={option.value === currentStatus}
            onClick={() => {
              onStatusChange(option.value);
              setAnchorEl(null);
            }}
          >
            {option.label}
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
}
