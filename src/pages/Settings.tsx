import { useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemSecondaryAction from '@mui/material/ListItemSecondaryAction';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Alert from '@mui/material/Alert';
import {
  usePermissions,
  useRequestPermissions,
  useBatteryOptimization,
  useRequestBatteryExemption,
} from '../hooks/usePermissions';
import { useClearLogs, useLogStats } from '../hooks/useLogs';
import { ConfirmDialog } from '../components/common';

export default function Settings() {
  const { data: permissions } = usePermissions();
  const { data: batteryStatus } = useBatteryOptimization();
  const { data: stats } = useLogStats();
  const requestPermissions = useRequestPermissions();
  const requestBatteryExemption = useRequestBatteryExemption();
  const clearLogs = useClearLogs();

  const [showClearDialog, setShowClearDialog] = useState(false);

  const handleClearLogs = async () => {
    await clearLogs.mutateAsync(undefined);
    setShowClearDialog(false);
  };

  return (
    <Box sx={{ p: 2, pb: 4 }}>
      <Typography variant="h5" sx={{ mb: 3 }}>
        Settings
      </Typography>

      {/* Permissions */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Permissions
          </Typography>

          {permissions?.allGranted ? (
            <Alert severity="success" sx={{ mb: 2 }}>
              All permissions granted
            </Alert>
          ) : (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Some permissions are missing. The app may not work correctly.
            </Alert>
          )}

          <List disablePadding>
            <ListItem disablePadding sx={{ py: 1 }}>
              <ListItemText
                primary="SMS Permissions"
                secondary="Read, receive, and send SMS"
              />
              <ListItemSecondaryAction>
                <Chip
                  label={permissions?.allGranted ? 'Granted' : 'Required'}
                  color={permissions?.allGranted ? 'success' : 'warning'}
                  size="small"
                />
              </ListItemSecondaryAction>
            </ListItem>
          </List>

          {!permissions?.allGranted && (
            <Button
              variant="contained"
              onClick={() => requestPermissions.mutate()}
              disabled={requestPermissions.isPending}
              fullWidth
              sx={{ mt: 2 }}
            >
              Grant Permissions
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Battery Optimization */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Battery Optimization
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Disable battery optimization to ensure the app runs reliably in the
            background.
          </Typography>

          <List disablePadding>
            <ListItem disablePadding sx={{ py: 1 }}>
              <ListItemText
                primary="Battery Optimization"
                secondary={
                  batteryStatus?.isOptimized
                    ? 'Enabled (may affect reliability)'
                    : 'Disabled (recommended)'
                }
              />
              <ListItemSecondaryAction>
                <Chip
                  label={batteryStatus?.isOptimized ? 'Enabled' : 'Disabled'}
                  color={batteryStatus?.isOptimized ? 'warning' : 'success'}
                  size="small"
                />
              </ListItemSecondaryAction>
            </ListItem>
          </List>

          {batteryStatus?.isOptimized && (
            <Button
              variant="outlined"
              onClick={() => requestBatteryExemption.mutate()}
              fullWidth
              sx={{ mt: 2 }}
            >
              Disable Optimization
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Data Management */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Data Management
          </Typography>

          <List disablePadding>
            <ListItem disablePadding sx={{ py: 1 }}>
              <ListItemText
                primary="Total Messages"
                secondary={`${stats?.totalReceived ?? 0} received, ${stats?.totalForwarded ?? 0} forwarded`}
              />
            </ListItem>
          </List>

          <Divider sx={{ my: 2 }} />

          <Button
            variant="outlined"
            color="error"
            onClick={() => setShowClearDialog(true)}
            disabled={clearLogs.isPending || (stats?.totalReceived ?? 0) === 0}
            fullWidth
          >
            Clear All Logs
          </Button>
        </CardContent>
      </Card>

      {/* About */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            About
          </Typography>
          <List disablePadding>
            <ListItem disablePadding sx={{ py: 0.5 }}>
              <ListItemText
                primary="Version"
                secondary="1.0.0"
              />
            </ListItem>
            <ListItem disablePadding sx={{ py: 0.5 }}>
              <ListItemText
                primary="Package"
                secondary="com.kevinjose.smsforwarder"
              />
            </ListItem>
          </List>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={showClearDialog}
        title="Clear All Logs"
        message="Are you sure you want to delete all message logs? This action cannot be undone."
        confirmLabel="Clear Logs"
        confirmColor="error"
        onConfirm={handleClearLogs}
        onCancel={() => setShowClearDialog(false)}
      />
    </Box>
  );
}
