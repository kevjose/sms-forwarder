import { useState } from 'react';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import IconButton from '@mui/material/IconButton';
import SettingsIcon from '@mui/icons-material/SettingsOutlined';

type Operator = 'contains' | 'startsWith' | 'endsWith' | 'equals';

interface ConditionInputProps {
  label: string;
  placeholder: string;
  value: string;
  operator: Operator;
  onChange: (value: string) => void;
  onOperatorChange: (operator: Operator) => void;
}

const operatorLabels: Record<Operator, string> = {
  contains: 'contains',
  startsWith: 'starts with',
  endsWith: 'ends with',
  equals: 'equals',
};

export default function ConditionInput({
  label,
  placeholder,
  value,
  operator,
  onChange,
  onOperatorChange,
}: ConditionInputProps) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleOperatorClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleOperatorSelect = (op: Operator) => {
    onOperatorChange(op);
    setAnchorEl(null);
  };

  return (
    <Box sx={{ mb: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {label}
          </Typography>
          <Chip
            label={operatorLabels[operator]}
            size="small"
            variant="outlined"
            onClick={handleOperatorClick}
            sx={{ height: 22, fontSize: '0.75rem', cursor: 'pointer' }}
          />
        </Box>
        <IconButton size="small" onClick={handleOperatorClick} sx={{ p: 0.5 }}>
          <SettingsIcon fontSize="small" />
        </IconButton>
      </Box>

      <TextField
        size="small"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        fullWidth
        helperText="Separate multiple values with commas"
        FormHelperTextProps={{ sx: { mx: 0, mt: 0.5 } }}
      />

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
      >
        {(Object.keys(operatorLabels) as Operator[]).map((op) => (
          <MenuItem
            key={op}
            selected={op === operator}
            onClick={() => handleOperatorSelect(op)}
          >
            {operatorLabels[op]}
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
}
