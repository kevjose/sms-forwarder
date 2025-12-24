import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import theme from './theme/theme';
import { AppLayout } from './components/layout';
import { SmsServiceProvider } from './hooks/useSmsService';
import { useDatabase } from './hooks/useDatabase';
import { useSmsForwarding } from './hooks/useSmsForwarding';
import { LoadingSpinner } from './components/common';
import {
  Dashboard,
  Rules,
  RuleEditor,
  Logs,
  LogDetails,
  Settings,
} from './pages';

// Component that handles SMS forwarding
function SmsForwardingHandler({ children }: { children: React.ReactNode }) {
  useSmsForwarding();
  return <>{children}</>;
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60, // 1 minute
      retry: 1,
    },
  },
});

function AppContent() {
  const { isReady, error } = useDatabase();

  if (error) {
    return (
      <div style={{ padding: 20, textAlign: 'center' }}>
        <h2>Database Error</h2>
        <p>{error.message}</p>
      </div>
    );
  }

  if (!isReady) {
    return <LoadingSpinner message="Initializing..." fullScreen />;
  }

  return (
    <SmsServiceProvider>
      <SmsForwardingHandler>
        <Routes>
          <Route path="/" element={<AppLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="rules" element={<Rules />} />
            <Route path="rules/:id" element={<RuleEditor />} />
            <Route path="logs" element={<Logs />} />
            <Route path="logs/:id" element={<LogDetails />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </SmsForwardingHandler>
    </SmsServiceProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
