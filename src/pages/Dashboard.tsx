import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import {
  ServiceStatus,
  QuickStats,
  RecentActivity,
  PermissionBanner,
} from '../components/dashboard';

export default function Dashboard() {
  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="h5" sx={{ mb: 3 }}>
        SMS Forwarder
      </Typography>

      <PermissionBanner />

      <Box sx={{ mb: 3 }}>
        <ServiceStatus />
      </Box>

      <QuickStats />

      <RecentActivity />
    </Box>
  );
}
