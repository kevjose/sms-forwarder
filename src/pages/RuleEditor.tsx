import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Switch from '@mui/material/Switch';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import { RuleCondition, RedactionPattern, CreateRuleInput } from '../types';
import { useRule, useCreateRule, useUpdateRule } from '../hooks/useRules';
import { SectionCard, ConditionInput, RecipientInput, RedactionPatternInput, RuleTestSection } from '../components/rules';
import { LoadingSpinner } from '../components/common';

type Operator = 'contains' | 'startsWith' | 'endsWith' | 'equals';

interface SimpleCondition {
  value: string;
  operator: Operator;
}

export default function RuleEditor() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';

  const { data: existingRule, isLoading } = useRule(isNew ? '' : (id ?? ''));
  const createRule = useCreateRule();
  const updateRule = useUpdateRule();

  const [name, setName] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [senderCondition, setSenderCondition] = useState<SimpleCondition>({ value: '', operator: 'contains' });
  const [bodyCondition, setBodyCondition] = useState<SimpleCondition>({ value: '', operator: 'contains' });
  const [conditionLogic, setConditionLogic] = useState<'AND' | 'OR'>('AND');
  const [recipients, setRecipients] = useState<string[]>([]);
  const [redactionPatterns, setRedactionPatterns] = useState<Omit<RedactionPattern, 'id'>[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Convert existing rule conditions to simple format
  useEffect(() => {
    if (existingRule) {
      setName(existingRule.name);
      setEnabled(existingRule.enabled);
      setConditionLogic(existingRule.conditionLogic);
      setRecipients(existingRule.recipients);
      setRedactionPatterns(
        (existingRule.redactionPatterns || []).map((p) => ({
          pattern: p.pattern,
          caseSensitive: p.caseSensitive,
        }))
      );

      // Group conditions by field and combine values
      const senderConds = existingRule.conditions.filter(c => c.field === 'sender');
      const bodyConds = existingRule.conditions.filter(c => c.field === 'body');

      if (senderConds.length > 0) {
        setSenderCondition({
          value: senderConds.map(c => c.value).join(', '),
          operator: senderConds[0].operator as Operator,
        });
      }

      if (bodyConds.length > 0) {
        setBodyCondition({
          value: bodyConds.map(c => c.value).join(', '),
          operator: bodyConds[0].operator as Operator,
        });
      }
    }
  }, [existingRule]);

  // Convert simple format back to conditions array
  const buildConditions = (): Omit<RuleCondition, 'id'>[] => {
    const conditions: Omit<RuleCondition, 'id'>[] = [];

    // Parse comma-separated sender values
    if (senderCondition.value.trim()) {
      const values = senderCondition.value.split(',').map(v => v.trim()).filter(v => v);
      values.forEach(value => {
        conditions.push({
          field: 'sender',
          operator: senderCondition.operator,
          value,
          caseSensitive: false,
        });
      });
    }

    // Parse comma-separated body values
    if (bodyCondition.value.trim()) {
      const values = bodyCondition.value.split(',').map(v => v.trim()).filter(v => v);
      values.forEach(value => {
        conditions.push({
          field: 'body',
          operator: bodyCondition.operator,
          value,
          caseSensitive: false,
        });
      });
    }

    return conditions;
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) {
      newErrors.name = 'Rule name is required';
    }

    const conditions = buildConditions();
    if (conditions.length === 0) {
      newErrors.conditions = 'At least one condition is required';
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
      conditions: buildConditions(),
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

  if (!isNew && isLoading) {
    return <LoadingSpinner message="Loading rule..." />;
  }

  const isSaving = createRule.isPending || updateRule.isPending;

  // Build conditions for test section
  const testConditions = buildConditions();

  return (
    <Box sx={{ p: 2, pb: 4 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
        <IconButton onClick={() => navigate('/rules')}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h5">
          {isNew ? 'Create Rule' : 'Edit Rule'}
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {/* Rule Name */}
        <TextField
          label="Rule Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={!!errors.name}
          helperText={errors.name || 'Give your rule a descriptive name'}
          fullWidth
        />

        {/* When Message Matches */}
        <SectionCard icon={<EmailOutlinedIcon />} title="When Message Matches">
          {errors.conditions && (
            <Typography color="error" variant="body2" sx={{ mb: 2 }}>
              {errors.conditions}
            </Typography>
          )}

          <ConditionInput
            label="Sender"
            placeholder="e.g., Bank, HDFC, ICICI"
            value={senderCondition.value}
            operator={senderCondition.operator}
            onChange={(value) => setSenderCondition({ ...senderCondition, value })}
            onOperatorChange={(operator) => setSenderCondition({ ...senderCondition, operator })}
          />

          <Divider sx={{ my: 2 }}>
            <Chip
              label={conditionLogic}
              size="small"
              onClick={() => setConditionLogic(conditionLogic === 'AND' ? 'OR' : 'AND')}
              sx={{ cursor: 'pointer' }}
            />
          </Divider>

          <ConditionInput
            label="Message body"
            placeholder="e.g., OTP, verification code, password"
            value={bodyCondition.value}
            operator={bodyCondition.operator}
            onChange={(value) => setBodyCondition({ ...bodyCondition, value })}
            onOperatorChange={(operator) => setBodyCondition({ ...bodyCondition, operator })}
          />

          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
            {conditionLogic === 'AND'
              ? 'Both sender AND message conditions must match'
              : 'Either sender OR message condition can match'}
          </Typography>
        </SectionCard>

        {/* Forward To */}
        <SectionCard icon={<SendOutlinedIcon />} title="Forward To">
          {errors.recipients && (
            <Typography color="error" variant="body2" sx={{ mb: 1 }}>
              {errors.recipients}
            </Typography>
          )}
          <RecipientInput recipients={recipients} onChange={setRecipients} />
        </SectionCard>

        {/* Options (collapsible) */}
        <SectionCard
          icon={<SettingsOutlinedIcon />}
          title="Options"
          collapsible
          defaultExpanded={false}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              mb: 2,
              p: 1.5,
              bgcolor: 'background.default',
              borderRadius: 1,
            }}
          >
            <Typography variant="body2">Enable this rule</Typography>
            <Switch
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
          </Box>

          <RedactionPatternInput
            patterns={redactionPatterns}
            onChange={setRedactionPatterns}
          />
        </SectionCard>

        {/* Test Rule (collapsible) */}
        <SectionCard
          icon={<ScienceOutlinedIcon />}
          title="Test Rule"
          collapsible
          defaultExpanded={false}
        >
          <RuleTestSection
            conditions={testConditions}
            conditionLogic={conditionLogic}
            enabled={enabled}
            redactionPatterns={redactionPatterns}
          />
        </SectionCard>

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
