export interface IncomingSms {
  sender: string;
  body: string;
  timestamp: number;
}

export interface SmsServiceStatus {
  isRunning: boolean;
  startedAt: string | null;
}

export interface PermissionStatus {
  allGranted: boolean;
  permissions: {
    receiveSms: boolean;
    sendSms: boolean;
    readSms: boolean;
    phoneState: boolean;
    notifications: boolean;
  };
}

export interface BatteryOptimizationStatus {
  isOptimized: boolean;
}
