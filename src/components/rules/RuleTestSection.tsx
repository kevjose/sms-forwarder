import { useState } from 'react';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import Collapse from '@mui/material/Collapse';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import { RuleCondition, RedactionPattern } from '../../types';
import { testRule, applyRedactions } from '../../services/rulesEngine';

interface RuleTestSectionProps {
  conditions: Omit<RuleCondition, 'id'>[];
  conditionLogic: 'AND' | 'OR';
  enabled: boolean;
  redactionPatterns?: Omit<RedactionPattern, 'id'>[];
}

export default function RuleTestSection({
  conditions,
  conditionLogic,
  enabled,
  redactionPatterns = [],
}: RuleTestSectionProps) {
  const [expanded, setExpanded] = useState(false);
  const [testSender, setTestSender] = useState('');
  const [testBody, setTestBody] = useState('');
  const [testResult, setTestResult] = useState<boolean | null>(null);
  const [redactedBody, setRedactedBody] = useState<string | null>(null);

  const handleTest = () => {
    if (!testSender && !testBody) return;

    const result = testRule(
      {
        name: 'Test',
        enabled,
        conditions,
        conditionLogic,
        recipients: [],
      },
      {
        sender: testSender,
        body: testBody,
        timestamp: Date.now(),
      }
    );

    setTestResult(result);

    // Compute redacted body if rule matches and there are redaction patterns
    if (result && redactionPatterns.length > 0 && testBody) {
      const redacted = applyRedactions(testBody, redactionPatterns);
      setRedactedBody(redacted);
    } else {
      setRedactedBody(null);
    }
  };

  const resetTest = () => {
    setTestResult(null);
    setRedactedBody(null);
    setTestSender('');
    setTestBody('');
  };

  return (
    <Box sx={{ mt: 2 }}>
      <Button
        onClick={() => setExpanded(!expanded)}
        endIcon={expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
        sx={{ mb: 1 }}
      >
        Test Rule
      </Button>

      <Collapse in={expanded}>
        <Box
          sx={{
            p: 2,
            bgcolor: 'background.default',
            borderRadius: 1,
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Test your rule with sample data
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <TextField
              size="small"
              label="Test Sender"
              value={testSender}
              onChange={(e) => {
                setTestSender(e.target.value);
                setTestResult(null);
              }}
              placeholder="e.g., +1234567890"
              fullWidth
            />

            <TextField
              size="small"
              label="Test Message Body"
              value={testBody}
              onChange={(e) => {
                setTestBody(e.target.value);
                setTestResult(null);
              }}
              placeholder="e.g., Your OTP is 123456"
              multiline
              rows={2}
              fullWidth
            />

            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                variant="outlined"
                onClick={handleTest}
                disabled={!testSender && !testBody}
              >
                Run Test
              </Button>
              <Button onClick={resetTest}>Reset</Button>
            </Box>

            {testResult !== null && (
              <Alert severity={testResult ? 'success' : 'info'}>
                {testResult
                  ? 'This message would match the rule and be forwarded.'
                  : 'This message would NOT match the rule.'}
              </Alert>
            )}

            {testResult && redactedBody !== null && (
              <Box
                sx={{
                  mt: 1.5,
                  p: 1.5,
                  bgcolor: 'background.paper',
                  borderRadius: 1,
                  border: '1px solid',
                  borderColor: 'divider',
                }}
              >
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  Forwarded Message Preview:
                </Typography>
                <Box
                  sx={{
                    fontFamily: 'monospace',
                    fontSize: '0.85rem',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                >
                  <Box sx={{ color: 'text.secondary' }}>[From: {testSender}]</Box>
                  <Box>{redactedBody || <em style={{ opacity: 0.5 }}>(empty after redaction)</em>}</Box>
                </Box>
              </Box>
            )}
          </Box>
        </Box>
      </Collapse>
    </Box>
  );
}
