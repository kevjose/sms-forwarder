export interface RuleCondition {
  id: string;
  field: 'sender' | 'body';
  operator: 'contains' | 'startsWith' | 'endsWith' | 'equals';
  value: string;
  caseSensitive: boolean;
}

export interface RedactionPattern {
  id: string;
  pattern: string;
  caseSensitive: boolean;
}

export interface Rule {
  id: string;
  name: string;
  enabled: boolean;
  conditions: RuleCondition[];
  conditionLogic: 'AND' | 'OR';
  recipients: string[];
  redactionPatterns: RedactionPattern[];
  createdAt: string;
  updatedAt: string;
  matchCount: number;
}

export interface CreateRuleInput {
  name: string;
  enabled?: boolean;
  conditions: Omit<RuleCondition, 'id'>[];
  conditionLogic: 'AND' | 'OR';
  recipients: string[];
  redactionPatterns?: Omit<RedactionPattern, 'id'>[];
}

export interface UpdateRuleInput extends Partial<CreateRuleInput> {
  id: string;
}
