import { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import constate from 'constate';
import SmsForwarder from '../plugins/SmsForwarderPlugin';
import { SmsServiceStatus, IncomingSms } from '../types';

const SERVICE_STATUS_KEY = ['smsServiceStatus'];

function useSmsServiceState() {
  const [lastReceivedSms, setLastReceivedSms] = useState<IncomingSms | null>(null);

  // Listen for incoming SMS
  useEffect(() => {
    let cleanup: (() => void) | undefined;

    const setupListener = async () => {
      const handle = await SmsForwarder.addListener('smsReceived', (sms) => {
        setLastReceivedSms(sms);
      });
      cleanup = () => handle.remove();
    };

    setupListener();

    return () => {
      cleanup?.();
    };
  }, []);

  const clearLastSms = useCallback(() => {
    setLastReceivedSms(null);
  }, []);

  return { lastReceivedSms, clearLastSms };
}

export const [SmsServiceProvider, useLastReceivedSms, useClearLastSms] = constate(
  useSmsServiceState,
  (value) => value.lastReceivedSms,
  (value) => value.clearLastSms
);

export function useServiceStatus() {
  return useQuery({
    queryKey: SERVICE_STATUS_KEY,
    queryFn: () => SmsForwarder.getServiceStatus(),
    refetchInterval: 5000, // Check status every 5 seconds
  });
}

export function useStartService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => SmsForwarder.startService(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SERVICE_STATUS_KEY });
    },
  });
}

export function useStopService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => SmsForwarder.stopService(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SERVICE_STATUS_KEY });
    },
  });
}

export function useSendSms() {
  return useMutation({
    mutationFn: (options: { recipient: string; message: string }) =>
      SmsForwarder.sendSms(options),
  });
}
