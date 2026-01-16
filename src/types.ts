export interface Config {
  drip: {
    urlsPerDay: number;
    delayBetweenPingsMs: number;
  };
  indexNow: {
    enabled: boolean;
    key: string | null;
    host: string;
  };
  pingServices: {
    enabled: boolean;
    services: string[];
  };
  tracking: {
    dataFile: string;
    urlsFile: string;
  };
}

export interface PingRecord {
  url: string;
  pingedAt: string;
  services: string[];
  indexNow: boolean;
  success: boolean;
}

export interface PulseHistory {
  lastRun: string | null;
  totalPinged: number;
  records: PingRecord[];
}

export interface PingResult {
  service: string;
  success: boolean;
  error?: string;
}
