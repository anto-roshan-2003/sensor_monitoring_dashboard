export interface SoundSensorData {
  value: number;
  unit: string;
  timestamp: string;
}

export interface ResetCommand {
  command: 'reset';
  source: 'dashboard';
  timestamp: string;
}
