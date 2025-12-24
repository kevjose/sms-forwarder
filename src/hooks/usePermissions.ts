import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { App } from '@capacitor/app';
import SmsForwarder from '../plugins/SmsForwarderPlugin';

const PERMISSIONS_KEY = ['permissions'];
const BATTERY_KEY = ['batteryOptimization'];

export function usePermissions() {
  const queryClient = useQueryClient();

  // Refetch permissions when app resumes from background
  useEffect(() => {
    const listener = App.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        queryClient.invalidateQueries({ queryKey: PERMISSIONS_KEY });
        queryClient.invalidateQueries({ queryKey: BATTERY_KEY });
      }
    });

    return () => {
      listener.then((l) => l.remove());
    };
  }, [queryClient]);

  return useQuery({
    queryKey: PERMISSIONS_KEY,
    queryFn: () => SmsForwarder.checkAllPermissions(),
    refetchOnWindowFocus: true,
    refetchInterval: 3000, // Poll every 3 seconds while on screen
    staleTime: 1000,
  });
}

export function useRequestPermissions() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => SmsForwarder.requestAllPermissions(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PERMISSIONS_KEY });
    },
  });
}

export function useBatteryOptimization() {
  return useQuery({
    queryKey: BATTERY_KEY,
    queryFn: () => SmsForwarder.checkBatteryOptimization(),
  });
}

export function useRequestBatteryExemption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => SmsForwarder.requestBatteryOptimizationExemption(),
    onSuccess: () => {
      // Wait a bit before refetching as user needs to navigate back
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: BATTERY_KEY });
      }, 1000);
    },
  });
}
