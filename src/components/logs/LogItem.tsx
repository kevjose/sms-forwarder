import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import ListItemButton from '@mui/material/ListItemButton';
import Typography from '@mui/material/Typography';
import { format } from 'date-fns';
import { SmsLog } from '../../types';
import { StatusChip } from '../common';

interface LogItemProps {
  log: SmsLog;
}

export default function LogItem({ log }: LogItemProps) {
  const navigate = useNavigate();

  return (
    <ListItemButton
      onClick={() => navigate(`/logs/${log.id}`)}
      sx={{
        flexDirection: 'column',
        alignItems: 'stretch',
        py: 1.5,
        px: 2,
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          mb: 0.5,
        }}
      >
        <Typography
          variant="body2"
          sx={{
            fontWeight: 500,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {log.originalSender}
        </Typography>
        <StatusChip status={log.status} />
      </Box>

      <Typography
        variant="body2"
        color="text.secondary"
        sx={{
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          mb: 0.5,
        }}
      >
        {log.messageBody}
      </Typography>

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        {log.matchedRuleName ? (
          <Typography variant="caption" color="primary">
            Rule: {log.matchedRuleName}
          </Typography>
        ) : (
          <Typography variant="caption" color="text.secondary">
            No rule matched
          </Typography>
        )}
        <Typography variant="caption" color="text.secondary">
          {format(new Date(log.receivedAt), 'MMM d, h:mm a')}
        </Typography>
      </Box>
    </ListItemButton>
  );
}
