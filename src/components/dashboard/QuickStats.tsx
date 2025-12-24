import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Skeleton from '@mui/material/Skeleton';
import ForwardToInboxOutlinedIcon from '@mui/icons-material/ForwardToInboxOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { useLogStats } from '../../hooks/useLogs';

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
  isLoading?: boolean;
}

function StatCard({ label, value, icon, color, isLoading }: StatCardProps) {
  return (
    <Card sx={{ flex: 1, minWidth: 0 }}>
      <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
          <Box sx={{ color, display: 'flex' }}>{icon}</Box>
          <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.2 }}>
            {label}
          </Typography>
        </Box>
        {isLoading ? (
          <Skeleton width={40} height={28} />
        ) : (
          <Typography variant="h5" sx={{ fontWeight: 600 }}>
            {value}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}

export default function QuickStats() {
  const { data: stats, isLoading } = useLogStats();

  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1.5 }}>
        Today
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(90px, 1fr))',
          gap: 1,
        }}
      >
        <StatCard
          label="Received"
          value={stats?.todayReceived ?? 0}
          icon={<ForwardToInboxOutlinedIcon fontSize="small" />}
          color="#3B82F6"
          isLoading={isLoading}
        />
        <StatCard
          label="Forwarded"
          value={stats?.todayForwarded ?? 0}
          icon={<CheckCircleOutlineIcon fontSize="small" />}
          color="#22C55E"
          isLoading={isLoading}
        />
        <StatCard
          label="Failed"
          value={stats?.todayFailed ?? 0}
          icon={<ErrorOutlineIcon fontSize="small" />}
          color="#EF4444"
          isLoading={isLoading}
        />
      </Box>
    </Box>
  );
}
