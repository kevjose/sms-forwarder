import Chip from '@mui/material/Chip';
import { SmsLog } from '../../types';

interface StatusChipProps {
  status: SmsLog['status'];
  size?: 'small' | 'medium';
}

const statusConfig: Record<SmsLog['status'], { label: string; color: 'success' | 'error' | 'warning' | 'default' | 'info' }> = {
  received: { label: 'Received', color: 'info' },
  matched: { label: 'Matched', color: 'info' },
  forwarded: { label: 'Forwarded', color: 'success' },
  failed: { label: 'Failed', color: 'error' },
  skipped: { label: 'Skipped', color: 'default' },
};

export default function StatusChip({ status, size = 'small' }: StatusChipProps) {
  const config = statusConfig[status];

  return (
    <Chip
      label={config.label}
      color={config.color}
      size={size}
      variant="filled"
    />
  );
}
