import { registerPlugin, PluginListenerHandle } from '@capacitor/core';
import { IncomingSms, SmsServiceStatus, PermissionStatus, BatteryOptimizationStatus } from '../types';

export interface SmsForwarderPlugin {
  // Service control
  startService(): Promise<{ started: boolean }>;
  stopService(): Promise<{ stopped: boolean }>;
  getServiceStatus(): Promise<SmsServiceStatus>;

  // SMS operations
  sendSms(options: { recipient: string; message: string }): Promise<{ sent: boolean }>;

  // Permissions
  checkAllPermissions(): Promise<PermissionStatus>;
  requestAllPermissions(): Promise<PermissionStatus>;

  // Battery optimization
  checkBatteryOptimization(): Promise<BatteryOptimizationStatus>;
  requestBatteryOptimizationExemption(): Promise<void>;

  // Rules sync (for background processing)
  syncRules(options: { rules: string }): Promise<{ synced: boolean }>;
  getPendingLogs(): Promise<{ logs: string }>;
  clearPendingLogs(): Promise<{ cleared: boolean }>;

  // Event listeners
  addListener(
    eventName: 'smsReceived',
    listenerFunc: (event: IncomingSms) => void
  ): Promise<PluginListenerHandle>;
  removeAllListeners(): Promise<void>;
}

const SmsForwarder = registerPlugin<SmsForwarderPlugin>('SmsForwarder', {
  web: () => import('./SmsForwarderWeb').then((m) => new m.SmsForwarderWeb()),
});

export default SmsForwarder;
