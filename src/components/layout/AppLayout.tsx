import { Outlet } from 'react-router-dom';
import Box from '@mui/material/Box';
import BottomNav from './BottomNav';

export default function AppLayout() {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        bgcolor: 'background.default',
      }}
    >
      <Box
        component="main"
        sx={{
          flex: 1,
          pb: 'calc(56px + env(safe-area-inset-bottom))',
          overflow: 'auto',
        }}
      >
        <Outlet />
      </Box>
      <BottomNav />
    </Box>
  );
}
