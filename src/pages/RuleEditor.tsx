import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Switch from '@mui/material/Switch';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import IconButton from '@mui/material/IconButton';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import { RuleCondition, RedactionPattern, CreateRuleInput } from '../types';
import { useRule, useCreateRule, useUpdateRule } from '../hooks/useRules';
import { ConditionRow, RecipientInput, RedactionPatternInput, RuleTestSection } from '../components/rules';
import { LoadingSpinner } from '../components/common';

const defaultCondition: Omit<RuleCondition, 'id'> = {
  field: 'sender',
  operator: 'contains',
  value: '',
  caseSensitive: false,
};

export default function RuleEditor() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';

  const { data: existingRule, isLoading } = useRule(isNew ? '' : (id ?? ''));
  const createRule = useCreateRule();
  const updateRule = useUpdateRule();

  const [name, setName] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [conditions, setConditions] = useState<Omit<RuleCondition, 'id'>[]>([
    { ...defaultCondition },
  ]);
  const [conditionLogic, setConditionLogic] = useState<'AND' | 'OR'>('AND');
  const [recipients, setRecipients] = useState<string[]>([]);
  const [redactionPatterns, setRedactionPatterns] = useState<Omit<RedactionPattern, 'id'>[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (existingRule) {
      setName(existingRule.name);
      setEnabled(existingRule.enabled);
      setConditions(
        existingRule.conditions.map((c) => ({
          field: c.field,
          operator: c.operator,
          value: c.value,
          caseSensitive: c.caseSensitive,
        }))
      );
      setConditionLogic(existingRule.conditionLogic);
      setRecipients(existingRule.recipients);
      setRedactionPatterns(
        (existingRule.redactionPatterns || []).map((p) => ({
          pattern: p.pattern,
          caseSensitive: p.caseSensitive,
        }))
      );
    }
  }, [existingRule]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) {
      newErrors.name = 'Rule name is required';
    }

    if (conditions.some((c) => !c.value.trim())) {
      newErrors.conditions = 'All conditions must have a value';
    }

    if (recipients.length === 0) {
      newErrors.recipients = 'At least one recipient is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;

    const ruleData: CreateRuleInput = {
      name: name.trim(),
      enabled,
      conditions,
      conditionLogic,
      recipients,
      redactionPatterns,
    };

    try {
      if (isNew) {
        await createRule.mutateAsync(ruleData);
      } else {
        await updateRule.mutateAsync({ id: id!, updates: ruleData });
      }
      navigate('/rules');
    } catch (error) {
      console.error('Failed to save rule:', error);
    }
  };

  const addCondition = () => {
    setConditions([...conditions, { ...defaultCondition }]);
  };

  const updateCondition = (index: number, updated: Omit<RuleCondition, 'id'>) => {
    setConditions(conditions.map((c, i) => (i === index ? updated : c)));
  };

  const removeCondition = (index: number) => {
    setConditions(conditions.filter((_, i) => i !== index));
  };

  if (!isNew && isLoading) {
    return <LoadingSpinner message="Loading rule..." />;
  }

  const isSaving = createRule.isPending || updateRule.isPending;

  return (
    <Box sx={{ p: 2, pb: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
        <IconButton onClick={() => navigate('/rules')}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h5">
          {isNew ? 'Create Rule' : 'Edit Rule'}
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {/* Basic Info */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label="Rule Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={!!errors.name}
            helperText={errors.name}
            fullWidth
          />

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              p: 1.5,
              bgcolor: 'action.hover',
              borderRadius: 1,
            }}
          >
            <Typography variant="body2">Enable rule</Typography>
            <Switch
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
          </Box>
        </Box>

        {/* Conditions */}
        <Box>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              mb: 1.5,
            }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              Conditions
            </Typography>
            <ToggleButtonGroup
              value={conditionLogic}
              exclusive
              onChange={(_, value) => value && setConditionLogic(value)}
              size="small"
            >
              <ToggleButton value="AND">AND</ToggleButton>
              <ToggleButton value="OR">OR</ToggleButton>
            </ToggleButtonGroup>
          </Box>

          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {conditionLogic === 'AND'
              ? 'All conditions must match'
              : 'Any condition can match'}
          </Typography>

          {errors.conditions && (
            <Typography color="error" variant="body2" sx={{ mb: 1 }}>
              {errors.conditions}
            </Typography>
          )}

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {conditions.map((condition, index) => (
              <ConditionRow
                key={index}
                condition={condition}
                onChange={(updated) => updateCondition(index, updated)}
                onRemove={() => removeCondition(index)}
                canRemove={conditions.length > 1}
              />
            ))}
          </Box>

          <Button
            startIcon={<AddIcon />}
            onClick={addCondition}
            sx={{ mt: 1.5 }}
          >
            Add Condition
          </Button>
        </Box>

        {/* Recipients */}
        <Box>
          {errors.recipients && (
            <Typography color="error" variant="body2" sx={{ mb: 1 }}>
              {errors.recipients}
            </Typography>
          )}
          <RecipientInput recipients={recipients} onChange={setRecipients} />
        </Box>

        {/* Redaction Patterns */}
        <Box>
          <RedactionPatternInput
            patterns={redactionPatterns}
            onChange={setRedactionPatterns}
          />
        </Box>

        {/* Test Section */}
        <RuleTestSection
          conditions={conditions}
          conditionLogic={conditionLogic}
          enabled={enabled}
          redactionPatterns={redactionPatterns}
        />

        {/* Actions */}
        <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
          <Button
            variant="outlined"
            onClick={() => navigate('/rules')}
            fullWidth
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={isSaving}
            fullWidth
          >
            {isSaving ? 'Saving...' : 'Save Rule'}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
