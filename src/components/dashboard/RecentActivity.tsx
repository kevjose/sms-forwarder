import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Divider from '@mui/material/Divider';
import Skeleton from '@mui/material/Skeleton';
import Button from '@mui/material/Button';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { formatDistanceToNow } from 'date-fns';
import { useLogs } from '../../hooks/useLogs';
import { StatusChip, EmptyState } from '../common';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';

export default function RecentActivity() {
  const navigate = useNavigate();
  const { data, isLoading } = useLogs(undefined);

  const logs = data?.pages[0]?.slice(0, 5) ?? [];

  return (
    <Card>
      <CardContent sx={{ pb: 1 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            mb: 1,
          }}
        >
          <Typography variant="h6">Recent Activity</Typography>
          <Button
            size="small"
            endIcon={<ArrowForwardIcon />}
            onClick={() => navigate('/logs')}
          >
            View All
          </Button>
        </Box>

        {isLoading ? (
          <Box sx={{ py: 1 }}>
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} height={64} sx={{ my: 1 }} />
            ))}
          </Box>
        ) : logs.length === 0 ? (
          <EmptyState
            icon={<HistoryOutlinedIcon />}
            title="No activity yet"
            description="Messages will appear here once you start receiving SMS"
            sx={{ py: 4 }}
          />
        ) : (
          <List disablePadding>
            {logs.map((log, index) => (
              <Box key={log.id}>
                {index > 0 && <Divider />}
                <ListItemButton
                  onClick={() => navigate(`/logs/${log.id}`)}
                  sx={{ mx: -2, px: 2 }}
                >
                  <ListItemText
                    primary={
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          justifyContent: 'space-between',
                          gap: 1,
                        }}
                      >
                        <Typography
                          variant="body2"
                          sx={{
                            fontWeight: 500,
                            wordBreak: 'break-word',
                            flex: 1,
                          }}
                        >
                          {log.originalSender}
                        </Typography>
                        <StatusChip status={log.status} />
                      </Box>
                    }
                    secondary={
                      <Box
                        sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 0.5,
                          mt: 0.5,
                        }}
                      >
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{
                            wordBreak: 'break-word',
                          }}
                        >
                          {log.messageBody}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ opacity: 0.7 }}>
                          {formatDistanceToNow(new Date(log.receivedAt), { addSuffix: true })}
                        </Typography>
                      </Box>
                    }
                  />
                </ListItemButton>
              </Box>
            ))}
          </List>
        )}
      </CardContent>
    </Card>
  );
}
