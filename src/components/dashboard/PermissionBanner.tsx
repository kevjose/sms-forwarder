import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Box from '@mui/material/Box';
import { usePermissions, useRequestPermissions } from '../../hooks/usePermissions';

export default function PermissionBanner() {
  const { data: permissions, isLoading } = usePermissions();
  const requestPermissions = useRequestPermissions();

  if (isLoading || permissions?.allGranted) {
    return null;
  }

  return (
    <Alert
      severity="warning"
      sx={{ mb: 2 }}
      action={
        <Button
          color="inherit"
          size="small"
          onClick={() => requestPermissions.mutate()}
          disabled={requestPermissions.isPending}
        >
          Grant
        </Button>
      }
    >
      <Box>
        <strong>Permissions Required</strong>
        <Box sx={{ fontSize: '0.875rem', mt: 0.5 }}>
          SMS forwarding needs access to read and send messages.
        </Box>
      </Box>
    </Alert>
  );
}
