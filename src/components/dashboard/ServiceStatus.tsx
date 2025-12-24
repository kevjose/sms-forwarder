import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Switch from '@mui/material/Switch';
import CircularProgress from '@mui/material/CircularProgress';
import { useServiceStatus, useStartService, useStopService } from '../../hooks/useSmsService';

export default function ServiceStatus() {
  const { data: status, isLoading } = useServiceStatus();
  const startService = useStartService();
  const stopService = useStopService();

  const isRunning = status?.isRunning ?? false;
  const isToggling = startService.isPending || stopService.isPending;

  const handleToggle = async () => {
    if (isRunning) {
      await stopService.mutateAsync();
    } else {
      await startService.mutateAsync();
    }
  };

  return (
    <Card>
      <CardContent>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Box>
            <Typography variant="h6" gutterBottom>
              Forwarding Service
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  bgcolor: isRunning ? 'success.main' : 'text.disabled',
                }}
              />
              <Typography variant="body2" color="text.secondary">
                {isLoading ? 'Checking...' : isRunning ? 'Active' : 'Inactive'}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ position: 'relative' }}>
            {isToggling && (
              <CircularProgress
                size={40}
                sx={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  marginTop: '-20px',
                  marginLeft: '-20px',
                }}
              />
            )}
            <Switch
              checked={isRunning}
              onChange={handleToggle}
              disabled={isLoading || isToggling}
              color="primary"
            />
          </Box>
        </Box>
        {status?.startedAt && isRunning && (
          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
            Running since {new Date(status.startedAt).toLocaleTimeString()}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
