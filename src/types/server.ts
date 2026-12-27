export interface MetaserverServerEntry {
  id: string;
  name: string;
  baseUrl: string;
  region: string;
  languages: string[];
  official: boolean;
  description?: string;
  descriptions?: Record<string, string>;
  tags?: string[];
}

export interface MetaserverDirectory {
  schemaVersion: number;
  lastUpdated?: string;
  servers: MetaserverServerEntry[];
}

export type ProbeStatus = 'idle' | 'checking' | 'online' | 'offline' | 'error';

export interface ServerProbeState {
  status: ProbeStatus;
  version?: string | null;
  pingMs?: number | null;
  error?: string | null;
}

export interface ManualServerEntry {
  id: string;
  name: string;
  url: string;
  createdAt: string;
}