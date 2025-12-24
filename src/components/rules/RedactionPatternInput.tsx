import { useState } from 'react';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import { RedactionPattern } from '../../types';

interface RedactionPatternInputProps {
  patterns: Omit<RedactionPattern, 'id'>[];
  onChange: (patterns: Omit<RedactionPattern, 'id'>[]) => void;
}

export default function RedactionPatternInput({
  patterns,
  onChange,
}: RedactionPatternInputProps) {
  const [inputValue, setInputValue] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [error, setError] = useState('');

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addPattern();
    }
  };

  const addPattern = () => {
    const value = inputValue.trim();
    if (!value) return;

    // Check for duplicate patterns
    if (patterns.some((p) => p.pattern === value && p.caseSensitive === caseSensitive)) {
      setError('This pattern is already added');
      return;
    }

    onChange([...patterns, { pattern: value, caseSensitive }]);
    setInputValue('');
    setError('');
  };

  const removePattern = (index: number) => {
    onChange(patterns.filter((_, i) => i !== index));
  };

  return (
    <Box>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        Text Redaction (Optional)
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Remove specific text from messages before forwarding. Use wildcards:{' '}
        <Box component="span" sx={{ fontWeight: 600 }}>*</Box> = any text,{' '}
        <Box component="span" sx={{ fontWeight: 600 }}>#</Box> = any digit.
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Example: <Box component="code" sx={{ bgcolor: 'action.hover', px: 0.5, borderRadius: 0.5 }}>
          for card ending ####
        </Box> removes "for card ending 1234"
      </Typography>

      {patterns.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1.5 }}>
          {patterns.map((pattern, index) => (
            <Chip
              key={index}
              label={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <span>{pattern.pattern}</span>
                  {pattern.caseSensitive && (
                    <Typography
                      component="span"
                      variant="caption"
                      sx={{ opacity: 0.7, fontSize: '0.65rem' }}
                    >
                      (Aa)
                    </Typography>
                  )}
                </Box>
              }
              onDelete={() => removePattern(index)}
              size="small"
              variant="outlined"
            />
          ))}
        </Box>
      )}

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        <TextField
          size="small"
          placeholder="Enter pattern to redact (e.g., card ending ####)"
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            setError('');
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            if (inputValue.trim()) addPattern();
          }}
          error={!!error}
          helperText={error || 'Press Enter to add multiple patterns'}
          fullWidth
        />
        <FormControlLabel
          control={
            <Checkbox
              size="small"
              checked={caseSensitive}
              onChange={(e) => setCaseSensitive(e.target.checked)}
            />
          }
          label={
            <Typography variant="body2" color="text.secondary">
              Case sensitive
            </Typography>
          }
          sx={{ ml: 0 }}
        />
      </Box>
    </Box>
  );
}
