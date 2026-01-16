import fs from 'fs/promises';
import path from 'path';
import { PulseHistory, PingRecord, Config } from './types.js';

export class Tracker {
  private config: Config;
  private history: PulseHistory;

  constructor(config: Config) {
    this.config = config;
    this.history = {
      lastRun: null,
      totalPinged: 0,
      records: []
    };
  }

  async init(): Promise<void> {
    // Ensure data directory exists
    const dataDir = path.dirname(this.config.tracking.dataFile);
    await fs.mkdir(dataDir, { recursive: true });

    // Load existing history if it exists
    try {
      const data = await fs.readFile(this.config.tracking.dataFile, 'utf-8');
      this.history = JSON.parse(data);
    } catch {
      // File doesn't exist yet, use default
      await this.save();
    }
  }

  async save(): Promise<void> {
    await fs.writeFile(
      this.config.tracking.dataFile,
      JSON.stringify(this.history, null, 2)
    );
  }

  async loadUrls(): Promise<string[]> {
    try {
      const content = await fs.readFile(this.config.tracking.urlsFile, 'utf-8');
      return content
        .split('\n')
        .map(line => line.trim())
        .filter(line => line && !line.startsWith('#'));
    } catch {
      return [];
    }
  }

  getUnpingedUrls(allUrls: string[]): string[] {
    const pingedUrls = new Set(this.history.records.map(r => r.url));
    return allUrls.filter(url => !pingedUrls.has(url));
  }

  getPingedToday(): number {
    const today = new Date().toDateString();
    return this.history.records.filter(r => 
      new Date(r.pingedAt).toDateString() === today
    ).length;
  }

  async addRecord(record: PingRecord): Promise<void> {
    this.history.records.push(record);
    this.history.totalPinged++;
    this.history.lastRun = new Date().toISOString();
    await this.save();
  }

  getStats(): {
    total: number;
    pinged: number;
    remaining: number;
    todayCount: number;
    lastRun: string | null;
  } {
    return {
      total: this.history.records.length,
      pinged: this.history.totalPinged,
      remaining: 0, // Will be calculated with URL list
      todayCount: this.getPingedToday(),
      lastRun: this.history.lastRun
    };
  }

  getHistory(): PulseHistory {
    return this.history;
  }

  async addUrls(urls: string[]): Promise<number> {
    const dataDir = path.dirname(this.config.tracking.urlsFile);
    await fs.mkdir(dataDir, { recursive: true });
    
    let existingUrls: string[] = [];
    try {
      const content = await fs.readFile(this.config.tracking.urlsFile, 'utf-8');
      existingUrls = content.split('\n').map(l => l.trim()).filter(Boolean);
    } catch {
      // File doesn't exist yet
    }

    const existingSet = new Set(existingUrls);
    const newUrls = urls.filter(url => !existingSet.has(url));

    if (newUrls.length > 0) {
      const content = [...existingUrls, ...newUrls].join('\n') + '\n';
      await fs.writeFile(this.config.tracking.urlsFile, content);
    }

    return newUrls.length;
  }
}
