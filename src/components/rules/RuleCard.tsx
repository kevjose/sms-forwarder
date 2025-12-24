import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Switch from '@mui/material/Switch';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { Rule } from '../../types';
import { useToggleRule, useDeleteRule } from '../../hooks/useRules';
import { ConfirmDialog } from '../common';

interface RuleCardProps {
  rule: Rule;
}

export default function RuleCard({ rule }: RuleCardProps) {
  const navigate = useNavigate();
  const toggleRule = useToggleRule();
  const deleteRule = useDeleteRule();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const handleToggle = () => {
    toggleRule.mutate({ id: rule.id, enabled: !rule.enabled });
  };

  const handleDelete = () => {
    deleteRule.mutate(rule.id);
    setShowDeleteDialog(false);
  };

  const formatOperator = (operator: string) => {
    switch (operator) {
      case 'contains': return 'contains';
      case 'startsWith': return 'starts with';
      case 'endsWith': return 'ends with';
      case 'equals': return 'equals';
      default: return operator;
    }
  };

  return (
    <>
      <Card sx={{ mb: 2 }}>
        <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
          {/* Header: Rule Name + Toggle */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              p: 2,
              pb: 1.5,
            }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              {rule.name}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Typography
                variant="caption"
                color={rule.enabled ? 'success.main' : 'text.secondary'}
                sx={{ fontWeight: 500 }}
              >
                {rule.enabled ? 'Active' : 'Inactive'}
              </Typography>
              <Switch
                checked={rule.enabled}
                onChange={handleToggle}
                disabled={toggleRule.isPending}
                size="small"
              />
            </Box>
          </Box>

          <Divider />

          {/* Conditions Section */}
          <Box sx={{ p: 2, py: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}
              >
                Conditions
              </Typography>
              <Chip
                label={rule.conditionLogic}
                size="small"
                variant="outlined"
                sx={{ height: 18, fontSize: '0.65rem' }}
              />
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
              {rule.conditions.map((condition, index) => (
                <Typography
                  key={index}
                  variant="body2"
                  sx={{
                    wordBreak: 'break-word',
                    color: 'text.secondary',
                  }}
                >
                  • <strong>{condition.field}</strong> {formatOperator(condition.operator)}{' '}
                  <Box
                    component="span"
                    sx={{
                      bgcolor: 'action.hover',
                      px: 0.5,
                      borderRadius: 0.5,
                      fontFamily: 'monospace',
                      fontSize: '0.8rem',
                    }}
                  >
                    "{condition.value}"
                  </Box>
                  {condition.caseSensitive && (
                    <Typography component="span" variant="caption" sx={{ ml: 0.5, opacity: 0.7 }}>
                      (case sensitive)
                    </Typography>
                  )}
                </Typography>
              ))}
            </Box>
          </Box>

          <Divider />

          {/* Recipients Section */}
          <Box sx={{ p: 2, py: 1.5 }}>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 1 }}
            >
              Forward to
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {rule.recipients.map((recipient, index) => (
                <Chip
                  key={index}
                  label={recipient}
                  size="small"
                  sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}
                />
              ))}
            </Box>
          </Box>

          {/* Redaction Patterns Section (conditional) */}
          {rule.redactionPatterns && rule.redactionPatterns.length > 0 && (
            <>
              <Divider />
              <Box sx={{ p: 2, py: 1.5 }}>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 1 }}
                >
                  Text Redaction
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {rule.redactionPatterns.map((pattern, index) => (
                    <Chip
                      key={index}
                      label={pattern.pattern}
                      size="small"
                      variant="outlined"
                      sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}
                    />
                  ))}
                </Box>
              </Box>
            </>
          )}

          {/* Stats Section */}
          {rule.matchCount > 0 && (
            <>
              <Divider />
              <Box sx={{ px: 2, py: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  {rule.matchCount} match{rule.matchCount !== 1 ? 'es' : ''}
                </Typography>
              </Box>
            </>
          )}

          <Divider />

          {/* Actions Footer */}
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 1,
              p: 1.5,
              bgcolor: 'action.hover',
            }}
          >
            <Button
              size="small"
              variant="outlined"
              startIcon={<EditOutlinedIcon />}
              onClick={() => navigate(`/rules/${rule.id}`)}
            >
              Edit
            </Button>
            <Button
              size="small"
              color="error"
              startIcon={<DeleteOutlineIcon />}
              onClick={() => setShowDeleteDialog(true)}
            >
              Delete
            </Button>
          </Box>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={showDeleteDialog}
        title="Delete Rule"
        message={`Are you sure you want to delete "${rule.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        confirmColor="error"
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteDialog(false)}
      />
    </>
  );
}
