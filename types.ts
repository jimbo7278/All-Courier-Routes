export enum ConnectionState {
  DISCONNECTED = 'DISCONNECTED',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  ERROR = 'ERROR',
}

export interface WorkStep {
  id: number;
  text: string;
  completed: boolean;
}

export interface AudioVolume {
  input: number;
  output: number;
}
