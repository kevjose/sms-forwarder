import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { db } from '../services/database';
import { CreateRuleInput } from '../types';
import SmsForwarder from '../plugins/SmsForwarderPlugin';

export const RULES_QUERY_KEY = ['rules'];

// Sync all rules to native SharedPreferences for background processing
async function syncRulesToNative() {
  try {
    const rules = await db.getAllRules();
    const rulesJson = JSON.stringify(rules);
    await SmsForwarder.syncRules({ rules: rulesJson });
    console.log('Rules synced to native:', rules.length);
  } catch (error) {
    console.error('Failed to sync rules to native:', error);
  }
}

export function useRules() {
  return useQuery({
    queryKey: RULES_QUERY_KEY,
    queryFn: () => db.getAllRules(),
  });
}

export function useEnabledRules() {
  return useQuery({
    queryKey: [...RULES_QUERY_KEY, 'enabled'],
    queryFn: () => db.getEnabledRules(),
  });
}

export function useRule(id: string) {
  return useQuery({
    queryKey: [...RULES_QUERY_KEY, id],
    queryFn: () => db.getRuleById(id),
    enabled: !!id,
  });
}

export function useCreateRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateRuleInput) => db.createRule(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: RULES_QUERY_KEY });
      await syncRulesToNative();
    },
  });
}

export function useUpdateRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<CreateRuleInput> }) =>
      db.updateRule(id, updates),
    onSuccess: async (_, { id }) => {
      await queryClient.invalidateQueries({ queryKey: RULES_QUERY_KEY });
      await queryClient.invalidateQueries({ queryKey: [...RULES_QUERY_KEY, id] });
      await syncRulesToNative();
    },
  });
}

export function useDeleteRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => db.deleteRule(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: RULES_QUERY_KEY });
      await syncRulesToNative();
    },
  });
}

export function useToggleRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      db.toggleRule(id, enabled),
    onSuccess: async (_, { id }) => {
      await queryClient.invalidateQueries({ queryKey: RULES_QUERY_KEY });
      await queryClient.invalidateQueries({ queryKey: [...RULES_QUERY_KEY, id] });
      await syncRulesToNative();
    },
  });
}

// Export for initial sync on app start
export { syncRulesToNative };
