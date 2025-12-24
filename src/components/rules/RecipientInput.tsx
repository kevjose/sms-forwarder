import { useState } from 'react';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';

interface RecipientInputProps {
  recipients: string[];
  onChange: (recipients: string[]) => void;
}

function isValidPhoneNumber(phone: string): boolean {
  // Basic validation: at least 6 digits, optionally with + prefix
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');
  return /^\+?\d{6,15}$/.test(cleaned);
}

export default function RecipientInput({ recipients, onChange }: RecipientInputProps) {
  const [inputValue, setInputValue] = useState('');
  const [error, setError] = useState('');

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addRecipient();
    }
  };

  const addRecipient = () => {
    const value = inputValue.trim();
    if (!value) return;

    if (!isValidPhoneNumber(value)) {
      setError('Invalid phone number format');
      return;
    }

    if (recipients.includes(value)) {
      setError('This number is already added');
      return;
    }

    onChange([...recipients, value]);
    setInputValue('');
    setError('');
  };

  const removeRecipient = (index: number) => {
    onChange(recipients.filter((_, i) => i !== index));
  };

  return (
    <Box>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        Forward To
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Enter phone numbers to forward matching messages to
      </Typography>

      {recipients.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1.5 }}>
          {recipients.map((recipient, index) => (
            <Chip
              key={index}
              label={recipient}
              onDelete={() => removeRecipient(index)}
              size="small"
            />
          ))}
        </Box>
      )}

      <TextField
        size="small"
        placeholder="Enter phone number and press Enter"
        value={inputValue}
        onChange={(e) => {
          setInputValue(e.target.value);
          setError('');
        }}
        onKeyDown={handleKeyDown}
        onBlur={addRecipient}
        error={!!error}
        helperText={error || 'Press Enter to add multiple numbers'}
        fullWidth
      />
    </Box>
  );
}
