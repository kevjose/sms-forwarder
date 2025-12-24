import { WebPlugin } from '@capacitor/core';
import type { SmsForwarderPlugin } from './SmsForwarderPlugin';

// Web implementation (mock for development/testing)
export class SmsForwarderWeb extends WebPlugin implements SmsForwarderPlugin {
  async startService(): Promise<{ started: boolean }> {
    console.log('SmsForwarder: startService (web mock)');
    return { started: true };
  }

  async stopService(): Promise<{ stopped: boolean }> {
    console.log('SmsForwarder: stopService (web mock)');
    return { stopped: true };
  }

  async getServiceStatus() {
    return {
      isRunning: false,
      startedAt: null,
    };
  }

  async sendSms(options: { recipient: string; message: string }): Promise<{ sent: boolean }> {
    console.log('SmsForwarder: sendSms (web mock)', options);
    return { sent: true };
  }

  async checkAllPermissions() {
    return {
      allGranted: true,
      permissions: {
        receiveSms: true,
        sendSms: true,
        readSms: true,
        phoneState: true,
        notifications: true,
      },
    };
  }

  async requestAllPermissions() {
    return this.checkAllPermissions();
  }

  async checkBatteryOptimization() {
    return { isOptimized: false };
  }

  async requestBatteryOptimizationExemption(): Promise<void> {
    console.log('SmsForwarder: requestBatteryOptimizationExemption (web mock)');
  }

  async syncRules(options: { rules: string }): Promise<{ synced: boolean }> {
    console.log('SmsForwarder: syncRules (web mock)', options);
    return { synced: true };
  }

  async getPendingLogs(): Promise<{ logs: string }> {
    console.log('SmsForwarder: getPendingLogs (web mock)');
    return { logs: '[]' };
  }

  async clearPendingLogs(): Promise<{ cleared: boolean }> {
    console.log('SmsForwarder: clearPendingLogs (web mock)');
    return { cleared: true };
  }
}
