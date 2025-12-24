import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import IconButton from '@mui/material/IconButton';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { RuleCondition } from '../../types';

interface ConditionRowProps {
  condition: Omit<RuleCondition, 'id'> & { id?: string };
  onChange: (condition: Omit<RuleCondition, 'id'>) => void;
  onRemove: () => void;
  canRemove: boolean;
}

const fieldOptions = [
  { value: 'sender', label: 'Sender' },
  { value: 'body', label: 'Message Body' },
];

const operatorOptions = [
  { value: 'contains', label: 'Contains' },
  { value: 'startsWith', label: 'Starts with' },
  { value: 'endsWith', label: 'Ends with' },
  { value: 'equals', label: 'Equals' },
];

export default function ConditionRow({
  condition,
  onChange,
  onRemove,
  canRemove,
}: ConditionRowProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        p: 2,
        bgcolor: 'background.default',
        borderRadius: 1,
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
        <FormControl size="small" sx={{ flex: '1 1 100px', minWidth: 0 }}>
          <InputLabel>Field</InputLabel>
          <Select
            value={condition.field}
            label="Field"
            onChange={(e) =>
              onChange({ ...condition, field: e.target.value as 'sender' | 'body' })
            }
          >
            {fieldOptions.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ flex: '1 1 110px', minWidth: 0 }}>
          <InputLabel>Operator</InputLabel>
          <Select
            value={condition.operator}
            label="Operator"
            onChange={(e) =>
              onChange({
                ...condition,
                operator: e.target.value as RuleCondition['operator'],
              })
            }
          >
            {operatorOptions.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {canRemove && (
          <IconButton onClick={onRemove} size="small" color="error">
            <DeleteOutlineIcon />
          </IconButton>
        )}
      </Box>

      <TextField
        size="small"
        label="Value"
        value={condition.value}
        onChange={(e) => onChange({ ...condition, value: e.target.value })}
        placeholder={
          condition.field === 'sender'
            ? 'e.g., +1234567890 or Bank'
            : 'e.g., OTP or verification code'
        }
        fullWidth
      />

      <FormControlLabel
        control={
          <Checkbox
            checked={condition.caseSensitive}
            onChange={(e) =>
              onChange({ ...condition, caseSensitive: e.target.checked })
            }
            size="small"
          />
        }
        label="Case sensitive"
        sx={{ '& .MuiTypography-root': { fontSize: '0.875rem' } }}
      />
    </Box>
  );
}
