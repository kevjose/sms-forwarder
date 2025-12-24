import { Rule, RuleCondition, RedactionPattern, IncomingSms } from '../types';

export interface MatchResult {
  matched: boolean;
  rule: Rule | null;
}

export function evaluateCondition(condition: RuleCondition, sms: IncomingSms): boolean {
  const fieldValue = condition.field === 'sender' ? sms.sender : sms.body;
  const value = condition.caseSensitive ? condition.value : condition.value.toLowerCase();
  const target = condition.caseSensitive ? fieldValue : fieldValue.toLowerCase();

  switch (condition.operator) {
    case 'contains':
      return target.includes(value);
    case 'startsWith':
      return target.startsWith(value);
    case 'endsWith':
      return target.endsWith(value);
    case 'equals':
      return target === value;
    default:
      return false;
  }
}

export function evaluateRule(rule: Rule, sms: IncomingSms): boolean {
  if (!rule.enabled || rule.conditions.length === 0) {
    return false;
  }

  if (rule.conditionLogic === 'AND') {
    return rule.conditions.every((condition) => evaluateCondition(condition, sms));
  } else {
    return rule.conditions.some((condition) => evaluateCondition(condition, sms));
  }
}

export function findMatchingRule(rules: Rule[], sms: IncomingSms): MatchResult {
  for (const rule of rules) {
    if (evaluateRule(rule, sms)) {
      return { matched: true, rule };
    }
  }
  return { matched: false, rule: null };
}

/**
 * Converts a user-friendly wildcard pattern to a regex.
 * - * = any text (any characters, any length including zero)
 * - # = any single digit (0-9)
 * All other characters are treated as literals.
 */
export function wildcardPatternToRegex(pattern: string, caseSensitive: boolean): RegExp {
  // Escape regex special chars except * and #
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&');

  // Replace wildcards with regex equivalents
  const regexStr = escaped
    .replace(/\*/g, '.*') // * -> any characters
    .replace(/#/g, '[0-9]'); // # -> single digit

  const flags = caseSensitive ? 'g' : 'gi';
  return new RegExp(regexStr, flags);
}

/**
 * Apply redaction patterns to a message body.
 * Returns the redacted message with matched patterns removed.
 */
export function applyRedactions(
  body: string,
  patterns: Array<RedactionPattern | Omit<RedactionPattern, 'id'>>
): string {
  let result = body;

  for (const pattern of patterns) {
    if (!pattern.pattern.trim()) continue;

    const regex = wildcardPatternToRegex(pattern.pattern, pattern.caseSensitive);
    result = result.replace(regex, '');
  }

  // Clean up multiple spaces and trim
  return result.replace(/\s{2,}/g, ' ').trim();
}

export function formatForwardMessage(
  sms: IncomingSms,
  redactionPatterns?: Array<RedactionPattern | Omit<RedactionPattern, 'id'>>
): string {
  let body = sms.body;

  if (redactionPatterns && redactionPatterns.length > 0) {
    body = applyRedactions(body, redactionPatterns);
  }

  return `[From: ${sms.sender}]\n${body}`;
}

interface TestRuleInput {
  name: string;
  enabled: boolean;
  conditions: Omit<RuleCondition, 'id'>[];
  conditionLogic: 'AND' | 'OR';
  recipients: string[];
}

export function testRule(rule: TestRuleInput, sms: IncomingSms): boolean {
  if (!rule.enabled || rule.conditions.length === 0) {
    return false;
  }

  const evaluateTestCondition = (condition: Omit<RuleCondition, 'id'>): boolean => {
    const fieldValue = condition.field === 'sender' ? sms.sender : sms.body;
    const value = condition.caseSensitive ? condition.value : condition.value.toLowerCase();
    const target = condition.caseSensitive ? fieldValue : fieldValue.toLowerCase();

    switch (condition.operator) {
      case 'contains':
        return target.includes(value);
      case 'startsWith':
        return target.startsWith(value);
      case 'endsWith':
        return target.endsWith(value);
      case 'equals':
        return target === value;
      default:
        return false;
    }
  };

  if (rule.conditionLogic === 'AND') {
    return rule.conditions.every(evaluateTestCondition);
  } else {
    return rule.conditions.some(evaluateTestCondition);
  }
}
