import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Fab from '@mui/material/Fab';
import AddIcon from '@mui/icons-material/Add';
import RuleOutlinedIcon from '@mui/icons-material/RuleOutlined';
import { useRules } from '../hooks/useRules';
import { RuleCard } from '../components/rules';
import { LoadingSpinner, EmptyState } from '../components/common';

export default function Rules() {
  const navigate = useNavigate();
  const { data: rules, isLoading, error } = useRules();

  if (isLoading) {
    return <LoadingSpinner message="Loading rules..." />;
  }

  if (error) {
    return (
      <Box sx={{ p: 2 }}>
        <Typography color="error">Failed to load rules</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 2, pb: 10 }}>
      <Typography variant="h5" sx={{ mb: 3 }}>
        Forwarding Rules
      </Typography>

      {rules && rules.length > 0 ? (
        rules.map((rule) => <RuleCard key={rule.id} rule={rule} />)
      ) : (
        <EmptyState
          icon={<RuleOutlinedIcon />}
          title="No rules yet"
          description="Create your first forwarding rule to start automatically forwarding SMS messages"
          action={{
            label: 'Create Rule',
            onClick: () => navigate('/rules/new'),
          }}
        />
      )}

      <Fab
        color="primary"
        aria-label="Add rule"
        onClick={() => navigate('/rules/new')}
        sx={{
          position: 'fixed',
          bottom: 'calc(72px + env(safe-area-inset-bottom))',
          right: 16,
        }}
      >
        <AddIcon />
      </Fab>
    </Box>
  );
}
