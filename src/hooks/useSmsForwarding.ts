import { useEffect, useCallback, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLastReceivedSms, useClearLastSms } from './useSmsService';
import { LOGS_QUERY_KEY, LOG_STATS_QUERY_KEY } from './useLogs';
import { RULES_QUERY_KEY } from './useRules';
import { db } from '../services/database';
import SmsForwarder from '../plugins/SmsForwarderPlugin';

/**
 * This hook syncs pending logs from the native service to SQLite.
 *
 * IMPORTANT: SMS forwarding is handled EXCLUSIVELY by the native SmsForwarderService.
 * This React layer should NEVER send SMS to avoid duplicates.
 *
 * Flow:
 * 1. Native SmsReceiver receives SMS
 * 2. Native SmsForwarderService processes, forwards, and logs to SharedPreferences
 * 3. This hook syncs those pending logs to SQLite for UI display
 */
export function useSmsForwarding() {
  const lastSms = useLastReceivedSms();
  const clearLastSms = useClearLastSms();
  const queryClient = useQueryClient();
  const syncInProgress = useRef(false);

  // Sync pending logs from native SharedPreferences to SQLite
  const syncPendingLogs = useCallback(async () => {
    // Prevent concurrent syncs
    if (syncInProgress.current) {
      return;
    }

    syncInProgress.current = true;

    try {
      const { logs: logsJson } = await SmsForwarder.getPendingLogs();
      const pendingLogs = JSON.parse(logsJson);

      if (pendingLogs.length === 0) {
        syncInProgress.current = false;
        return;
      }

      console.log(`Syncing ${pendingLogs.length} pending logs from native`);

      // Process each pending log
      for (const log of pendingLogs) {
        try {
          // Convert native log format to SQLite format
          const forwardedTo = (log.forwardedTo || []).map((recipient: string) => ({
            recipient,
            status: log.status === 'forwarded' ? 'sent' : 'failed',
            sentAt: log.status === 'forwarded' ? new Date(log.receivedAt).toISOString() : null,
            error: log.status === 'failed' ? 'Failed to send' : null,
          }));

          await db.createLog({
            originalSender: log.originalSender,
            messageBody: log.messageBody,
            receivedAt: new Date(log.receivedAt).toISOString(),
            matchedRuleId: log.matchedRuleId,
            matchedRuleName: log.matchedRuleName,
            forwardedTo,
            status: log.status === 'no_match' ? 'skipped' : log.status,
          });

          // Update rule match count if there was a match
          if (log.matchedRuleId) {
            await db.incrementRuleMatchCount(log.matchedRuleId);
          }
        } catch (err) {
          console.error('Error creating log entry:', err);
        }
      }

      // Clear pending logs from native after successful sync
      await SmsForwarder.clearPendingLogs();

      // Refresh UI
      queryClient.invalidateQueries({ queryKey: LOGS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: LOG_STATS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: RULES_QUERY_KEY });

      console.log('Pending logs synced successfully');
    } catch (error) {
      console.error('Failed to sync pending logs:', error);
    } finally {
      syncInProgress.current = false;
    }
  }, [queryClient]);

  // When we receive notification of a new SMS, sync pending logs
  // NOTE: We do NOT forward SMS here - that's done exclusively by native service
  useEffect(() => {
    if (lastSms) {
      // Small delay to ensure native service has finished processing
      const timer = setTimeout(() => {
        syncPendingLogs();
      }, 500);

      clearLastSms();

      return () => clearTimeout(timer);
    }
  }, [lastSms, syncPendingLogs, clearLastSms]);

  // Also sync on mount (in case there are logs from when app was killed)
  useEffect(() => {
    syncPendingLogs();
  }, [syncPendingLogs]);

  // Periodically sync (every 30 seconds) as a backup
  useEffect(() => {
    const interval = setInterval(syncPendingLogs, 30000);
    return () => clearInterval(interval);
  }, [syncPendingLogs]);
}
