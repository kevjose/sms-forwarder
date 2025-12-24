import { useNavigate, useParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import RuleOutlinedIcon from '@mui/icons-material/RuleOutlined';
import SendIcon from '@mui/icons-material/Send';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import { format } from 'date-fns';
import { useLog } from '../hooks/useLogs';
import { LoadingSpinner, StatusChip } from '../components/common';

export default function LogDetails() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { data: log, isLoading, error } = useLog(id ?? '');

  if (isLoading) {
    return <LoadingSpinner message="Loading log..." />;
  }

  if (error || !log) {
    return (
      <Box sx={{ p: 2 }}>
        <Typography color="error">Failed to load log details</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
        <IconButton onClick={() => navigate('/logs')}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h5">Message Details</Typography>
      </Box>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              mb: 2,
            }}
          >
            <Typography variant="h6">Status</Typography>
            <StatusChip status={log.status} size="medium" />
          </Box>

          <List disablePadding>
            <ListItem disablePadding sx={{ py: 1 }}>
              <ListItemIcon sx={{ minWidth: 40 }}>
                <PersonOutlineIcon />
              </ListItemIcon>
              <ListItemText
                primary="From"
                secondary={log.originalSender}
                secondaryTypographyProps={{ sx: { fontWeight: 500 } }}
              />
            </ListItem>

            <ListItem disablePadding sx={{ py: 1 }}>
              <ListItemIcon sx={{ minWidth: 40 }}>
                <AccessTimeIcon />
              </ListItemIcon>
              <ListItemText
                primary="Received"
                secondary={format(new Date(log.receivedAt), 'PPpp')}
              />
            </ListItem>

            {log.matchedRuleName && (
              <ListItem disablePadding sx={{ py: 1 }}>
                <ListItemIcon sx={{ minWidth: 40 }}>
                  <RuleOutlinedIcon />
                </ListItemIcon>
                <ListItemText
                  primary="Matched Rule"
                  secondary={log.matchedRuleName}
                  secondaryTypographyProps={{ color: 'primary' }}
                />
              </ListItem>
            )}
          </List>
        </CardContent>
      </Card>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Message Content
          </Typography>
          <Typography
            variant="body2"
            sx={{
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              bgcolor: 'background.default',
              p: 2,
              borderRadius: 1,
            }}
          >
            {log.messageBody}
          </Typography>
        </CardContent>
      </Card>

      {log.forwardedTo.length > 0 && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Forward Results
            </Typography>
            <List disablePadding>
              {log.forwardedTo.map((result, index) => (
                <Box key={index}>
                  {index > 0 && <Divider sx={{ my: 1 }} />}
                  <ListItem disablePadding sx={{ py: 1 }}>
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      {result.status === 'sent' ? (
                        <CheckCircleIcon color="success" />
                      ) : result.status === 'failed' ? (
                        <ErrorIcon color="error" />
                      ) : (
                        <SendIcon color="action" />
                      )}
                    </ListItemIcon>
                    <ListItemText
                      primary={result.recipient}
                      secondary={
                        <>
                          {result.status === 'sent' && result.sentAt
                            ? `Sent at ${format(new Date(result.sentAt), 'h:mm a')}`
                            : result.status === 'failed'
                            ? result.error || 'Failed to send'
                            : 'Pending'}
                        </>
                      }
                      secondaryTypographyProps={{
                        color:
                          result.status === 'failed' ? 'error' : 'text.secondary',
                      }}
                    />
                  </ListItem>
                </Box>
              ))}
            </List>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
