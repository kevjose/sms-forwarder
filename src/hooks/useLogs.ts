import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { db } from '../services/database';
import { LogFilter, SmsLog, ForwardResult } from '../types';

export const LOGS_QUERY_KEY = ['logs'];
export const LOG_STATS_QUERY_KEY = ['logStats'];

const PAGE_SIZE = 50;

export function useLogs(filter?: LogFilter) {
  return useInfiniteQuery({
    queryKey: [...LOGS_QUERY_KEY, filter],
    queryFn: ({ pageParam = 0 }) => db.getLogs(filter, PAGE_SIZE, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.length < PAGE_SIZE) return undefined;
      return allPages.length * PAGE_SIZE;
    },
  });
}

export function useLog(id: string) {
  return useQuery({
    queryKey: [...LOGS_QUERY_KEY, id],
    queryFn: () => db.getLogById(id),
    enabled: !!id,
  });
}

export function useLogStats() {
  return useQuery({
    queryKey: LOG_STATS_QUERY_KEY,
    queryFn: () => db.getLogStats(),
    refetchInterval: 30000, // Refresh every 30 seconds
  });
}

export function useCreateLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (log: Omit<SmsLog, 'id'>) => db.createLog(log),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LOGS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: LOG_STATS_QUERY_KEY });
    },
  });
}

export function useUpdateLogStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      status,
      forwardedTo,
    }: {
      id: string;
      status: SmsLog['status'];
      forwardedTo?: ForwardResult[];
    }) => db.updateLogStatus(id, status, forwardedTo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LOGS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: LOG_STATS_QUERY_KEY });
    },
  });
}

export function useClearLogs() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (beforeDate?: string) => db.clearLogs(beforeDate),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LOGS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: LOG_STATS_QUERY_KEY });
    },
  });
}
