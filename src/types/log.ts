export interface ForwardResult {
  recipient: string;
  status: 'pending' | 'sent' | 'failed';
  sentAt: string | null;
  error: string | null;
}

export interface SmsLog {
  id: string;
  originalSender: string;
  messageBody: string;
  receivedAt: string;
  matchedRuleId: string | null;
  matchedRuleName: string | null;
  forwardedTo: ForwardResult[];
  status: 'received' | 'matched' | 'forwarded' | 'failed' | 'skipped';
}

export interface LogFilter {
  startDate?: string;
  endDate?: string;
  status?: SmsLog['status'];
  ruleId?: string;
}

export interface LogStats {
  totalReceived: number;
  totalForwarded: number;
  totalFailed: number;
  todayReceived: number;
  todayForwarded: number;
  todayFailed: number;
}
