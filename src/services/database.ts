import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite';
import { Capacitor } from '@capacitor/core';
import { v4 as uuidv4 } from 'uuid';
import { Rule, RuleCondition, RedactionPattern, CreateRuleInput, SmsLog, ForwardResult, LogFilter, LogStats } from '../types';

const DB_NAME = 'sms_forwarder_db';

class DatabaseService {
  private sqlite: SQLiteConnection;
  private db: SQLiteDBConnection | null = null;
  private initialized = false;

  constructor() {
    this.sqlite = new SQLiteConnection(CapacitorSQLite);
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;

    const platform = Capacitor.getPlatform();

    if (platform === 'web') {
      await this.sqlite.initWebStore();
    }

    this.db = await this.sqlite.createConnection(
      DB_NAME,
      false,
      'no-encryption',
      1,
      false
    );

    await this.db.open();
    await this.createTables();
    this.initialized = true;
  }

  private async createTables(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const createRulesTable = `
      CREATE TABLE IF NOT EXISTS rules (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1,
        conditions TEXT NOT NULL,
        condition_logic TEXT NOT NULL DEFAULT 'AND',
        recipients TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        match_count INTEGER NOT NULL DEFAULT 0
      );
    `;

    const createLogsTable = `
      CREATE TABLE IF NOT EXISTS sms_logs (
        id TEXT PRIMARY KEY,
        original_sender TEXT NOT NULL,
        message_body TEXT NOT NULL,
        received_at TEXT NOT NULL,
        matched_rule_id TEXT,
        matched_rule_name TEXT,
        forwarded_to TEXT NOT NULL,
        status TEXT NOT NULL
      );
    `;

    const createSettingsTable = `
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `;

    const createIndexes = `
      CREATE INDEX IF NOT EXISTS idx_logs_received_at ON sms_logs(received_at);
      CREATE INDEX IF NOT EXISTS idx_logs_status ON sms_logs(status);
      CREATE INDEX IF NOT EXISTS idx_rules_enabled ON rules(enabled);
    `;

    await this.db.execute(createRulesTable);
    await this.db.execute(createLogsTable);
    await this.db.execute(createSettingsTable);
    await this.db.execute(createIndexes);

    // Run migrations for existing databases
    await this.runMigrations();
  }

  private async runMigrations(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    // Migration: Add redaction_patterns column to rules table
    try {
      await this.db.execute(
        `ALTER TABLE rules ADD COLUMN redaction_patterns TEXT DEFAULT '[]'`
      );
      console.log('Migration: Added redaction_patterns column to rules table');
    } catch {
      // Column already exists, ignore error
    }
  }

  // Rules CRUD
  async getAllRules(): Promise<Rule[]> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.query('SELECT * FROM rules ORDER BY created_at DESC');
    return (result.values || []).map(this.mapRowToRule);
  }

  async getEnabledRules(): Promise<Rule[]> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.query('SELECT * FROM rules WHERE enabled = 1 ORDER BY created_at DESC');
    return (result.values || []).map(this.mapRowToRule);
  }

  async getRuleById(id: string): Promise<Rule | null> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.query('SELECT * FROM rules WHERE id = ?', [id]);
    if (!result.values || result.values.length === 0) return null;
    return this.mapRowToRule(result.values[0]);
  }

  async createRule(input: CreateRuleInput): Promise<Rule> {
    if (!this.db) throw new Error('Database not initialized');

    const now = new Date().toISOString();
    const rule: Rule = {
      id: uuidv4(),
      name: input.name,
      enabled: input.enabled ?? true,
      conditions: input.conditions.map((c) => ({ ...c, id: uuidv4() })),
      conditionLogic: input.conditionLogic,
      recipients: input.recipients,
      redactionPatterns: (input.redactionPatterns || []).map((p) => ({ ...p, id: uuidv4() })),
      createdAt: now,
      updatedAt: now,
      matchCount: 0,
    };

    await this.db.run(
      `INSERT INTO rules (id, name, enabled, conditions, condition_logic, recipients, redaction_patterns, created_at, updated_at, match_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        rule.id,
        rule.name,
        rule.enabled ? 1 : 0,
        JSON.stringify(rule.conditions),
        rule.conditionLogic,
        JSON.stringify(rule.recipients),
        JSON.stringify(rule.redactionPatterns),
        rule.createdAt,
        rule.updatedAt,
        rule.matchCount,
      ]
    );

    return rule;
  }

  async updateRule(id: string, updates: Partial<CreateRuleInput>): Promise<Rule | null> {
    if (!this.db) throw new Error('Database not initialized');

    const existing = await this.getRuleById(id);
    if (!existing) return null;

    const now = new Date().toISOString();
    const updated: Rule = {
      ...existing,
      name: updates.name ?? existing.name,
      enabled: updates.enabled ?? existing.enabled,
      conditions: updates.conditions
        ? updates.conditions.map((c) => ({ ...c, id: uuidv4() }))
        : existing.conditions,
      conditionLogic: updates.conditionLogic ?? existing.conditionLogic,
      recipients: updates.recipients ?? existing.recipients,
      redactionPatterns: updates.redactionPatterns !== undefined
        ? updates.redactionPatterns.map((p) => ({ ...p, id: uuidv4() }))
        : existing.redactionPatterns,
      updatedAt: now,
    };

    await this.db.run(
      `UPDATE rules SET name = ?, enabled = ?, conditions = ?, condition_logic = ?, recipients = ?, redaction_patterns = ?, updated_at = ?
       WHERE id = ?`,
      [
        updated.name,
        updated.enabled ? 1 : 0,
        JSON.stringify(updated.conditions),
        updated.conditionLogic,
        JSON.stringify(updated.recipients),
        JSON.stringify(updated.redactionPatterns),
        updated.updatedAt,
        id,
      ]
    );

    return updated;
  }

  async deleteRule(id: string): Promise<boolean> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.run('DELETE FROM rules WHERE id = ?', [id]);
    return (result.changes?.changes ?? 0) > 0;
  }

  async toggleRule(id: string, enabled: boolean): Promise<Rule | null> {
    return this.updateRule(id, { enabled });
  }

  async incrementRuleMatchCount(id: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.run('UPDATE rules SET match_count = match_count + 1 WHERE id = ?', [id]);
  }

  // Logs CRUD
  async getLogs(filter?: LogFilter, limit = 50, offset = 0): Promise<SmsLog[]> {
    if (!this.db) throw new Error('Database not initialized');

    let query = 'SELECT * FROM sms_logs WHERE 1=1';
    const params: (string | number)[] = [];

    if (filter?.startDate) {
      query += ' AND received_at >= ?';
      params.push(filter.startDate);
    }
    if (filter?.endDate) {
      query += ' AND received_at <= ?';
      params.push(filter.endDate);
    }
    if (filter?.status) {
      query += ' AND status = ?';
      params.push(filter.status);
    }
    if (filter?.ruleId) {
      query += ' AND matched_rule_id = ?';
      params.push(filter.ruleId);
    }

    query += ' ORDER BY received_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const result = await this.db.query(query, params);
    return (result.values || []).map(this.mapRowToLog);
  }

  async getLogById(id: string): Promise<SmsLog | null> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.query('SELECT * FROM sms_logs WHERE id = ?', [id]);
    if (!result.values || result.values.length === 0) return null;
    return this.mapRowToLog(result.values[0]);
  }

  async createLog(log: Omit<SmsLog, 'id'>): Promise<SmsLog> {
    if (!this.db) throw new Error('Database not initialized');

    const newLog: SmsLog = {
      id: uuidv4(),
      ...log,
    };

    await this.db.run(
      `INSERT INTO sms_logs (id, original_sender, message_body, received_at, matched_rule_id, matched_rule_name, forwarded_to, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newLog.id,
        newLog.originalSender,
        newLog.messageBody,
        newLog.receivedAt,
        newLog.matchedRuleId,
        newLog.matchedRuleName,
        JSON.stringify(newLog.forwardedTo),
        newLog.status,
      ]
    );

    return newLog;
  }

  async updateLogStatus(id: string, status: SmsLog['status'], forwardedTo?: ForwardResult[]): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    if (forwardedTo) {
      await this.db.run('UPDATE sms_logs SET status = ?, forwarded_to = ? WHERE id = ?', [
        status,
        JSON.stringify(forwardedTo),
        id,
      ]);
    } else {
      await this.db.run('UPDATE sms_logs SET status = ? WHERE id = ?', [status, id]);
    }
  }

  async getLogStats(): Promise<LogStats> {
    if (!this.db) throw new Error('Database not initialized');

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString();

    const totalResult = await this.db.query(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'forwarded' THEN 1 ELSE 0 END) as forwarded,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed
      FROM sms_logs
    `);

    const todayResult = await this.db.query(
      `
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'forwarded' THEN 1 ELSE 0 END) as forwarded,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed
      FROM sms_logs
      WHERE received_at >= ?
    `,
      [todayStr]
    );

    const total = totalResult.values?.[0] || { total: 0, forwarded: 0, failed: 0 };
    const todayStats = todayResult.values?.[0] || { total: 0, forwarded: 0, failed: 0 };

    return {
      totalReceived: Number(total.total) || 0,
      totalForwarded: Number(total.forwarded) || 0,
      totalFailed: Number(total.failed) || 0,
      todayReceived: Number(todayStats.total) || 0,
      todayForwarded: Number(todayStats.forwarded) || 0,
      todayFailed: Number(todayStats.failed) || 0,
    };
  }

  async clearLogs(beforeDate?: string): Promise<number> {
    if (!this.db) throw new Error('Database not initialized');

    let result;
    if (beforeDate) {
      result = await this.db.run('DELETE FROM sms_logs WHERE received_at < ?', [beforeDate]);
    } else {
      result = await this.db.run('DELETE FROM sms_logs');
    }
    return result.changes?.changes ?? 0;
  }

  // Settings
  async getSetting(key: string): Promise<string | null> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.query('SELECT value FROM settings WHERE key = ?', [key]);
    return result.values?.[0]?.value ?? null;
  }

  async setSetting(key: string, value: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.run(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
      [key, value]
    );
  }

  // Mappers
  private mapRowToRule(row: Record<string, unknown>): Rule {
    // Handle redaction_patterns - default to empty array for existing rules without this column
    let redactionPatterns: RedactionPattern[] = [];
    try {
      const patternsStr = row.redaction_patterns as string | null | undefined;
      if (patternsStr) {
        redactionPatterns = JSON.parse(patternsStr) as RedactionPattern[];
      }
    } catch {
      redactionPatterns = [];
    }

    return {
      id: row.id as string,
      name: row.name as string,
      enabled: row.enabled === 1,
      conditions: JSON.parse(row.conditions as string) as RuleCondition[],
      conditionLogic: row.condition_logic as 'AND' | 'OR',
      recipients: JSON.parse(row.recipients as string) as string[],
      redactionPatterns,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
      matchCount: row.match_count as number,
    };
  }

  private mapRowToLog(row: Record<string, unknown>): SmsLog {
    return {
      id: row.id as string,
      originalSender: row.original_sender as string,
      messageBody: row.message_body as string,
      receivedAt: row.received_at as string,
      matchedRuleId: row.matched_rule_id as string | null,
      matchedRuleName: row.matched_rule_name as string | null,
      forwardedTo: JSON.parse(row.forwarded_to as string) as ForwardResult[],
      status: row.status as SmsLog['status'],
    };
  }

  async close(): Promise<void> {
    if (this.db) {
      await this.sqlite.closeConnection(DB_NAME, false);
      this.db = null;
      this.initialized = false;
    }
  }
}

export const db = new DatabaseService();
export default db;
