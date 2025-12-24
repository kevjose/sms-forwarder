import { useState, useCallback } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import List from '@mui/material/List';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import { SmsLog, LogFilter as LogFilterType } from '../types';
import { useLogs } from '../hooks/useLogs';
import { LogItem, LogFilter } from '../components/logs';
import { LoadingSpinner, EmptyState } from '../components/common';

export default function Logs() {
  const [filter, setFilter] = useState<LogFilterType>({});
  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useLogs(filter);

  const handleStatusChange = useCallback((status?: SmsLog['status']) => {
    setFilter((prev) => ({ ...prev, status }));
  }, []);

  const allLogs = data?.pages.flat() ?? [];

  if (isLoading) {
    return <LoadingSpinner message="Loading logs..." />;
  }

  if (error) {
    return (
      <Box sx={{ p: 2 }}>
        <Typography color="error">Failed to load logs</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ pb: 4 }}>
      <Box sx={{ p: 2, pb: 0 }}>
        <Typography variant="h5" sx={{ mb: 2 }}>
          Message Logs
        </Typography>
        <LogFilter
          currentStatus={filter.status}
          onStatusChange={handleStatusChange}
        />
      </Box>

      {allLogs.length > 0 ? (
        <>
          <List disablePadding>
            {allLogs.map((log) => (
              <LogItem key={log.id} log={log} />
            ))}
          </List>

          {hasNextPage && (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
              <Button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                startIcon={
                  isFetchingNextPage ? (
                    <CircularProgress size={16} />
                  ) : undefined
                }
              >
                {isFetchingNextPage ? 'Loading...' : 'Load More'}
              </Button>
            </Box>
          )}
        </>
      ) : (
        <EmptyState
          icon={<HistoryOutlinedIcon />}
          title="No logs found"
          description={
            filter.status
              ? `No messages with status "${filter.status}"`
              : 'Message logs will appear here once you start receiving SMS'
          }
        />
      )}
    </Box>
  );
}
