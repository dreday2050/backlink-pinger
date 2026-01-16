import { Config, PingResult } from './types.js';
import crypto from 'crypto';

export class Pinger {
  private config: Config;
  private indexNowKey: string;

  constructor(config: Config) {
    this.config = config;
    this.indexNowKey = config.indexNow.key || this.generateIndexNowKey();
  }

  private generateIndexNowKey(): string {
    return crypto.randomBytes(16).toString('hex');
  }

  async ensureIndexNowKey(): Promise<void> {
    console.log(`\n📋 IndexNow Key: ${this.indexNowKey}`);
    console.log(`   Create a file at: https://${this.config.indexNow.host}/${this.indexNowKey}.txt`);
    console.log(`   File contents should be: ${this.indexNowKey}\n`);
  }

  async pingIndexNow(urls: string[]): Promise<PingResult> {
    if (!this.config.indexNow.enabled) {
      return { service: 'IndexNow', success: false, error: 'Disabled' };
    }

    try {
      const response = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host: this.config.indexNow.host,
          key: this.indexNowKey,
          urlList: urls
        })
      });

      if (response.ok || response.status === 200 || response.status === 202) {
        return { service: 'IndexNow', success: true };
      } else {
        return { service: 'IndexNow', success: false, error: `HTTP ${response.status}` };
      }
    } catch (error) {
      return { 
        service: 'IndexNow', 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  async pingService(url: string, serviceUrl: string): Promise<PingResult> {
    try {
      const xmlPayload = `<?xml version="1.0"?>
<methodCall>
  <methodName>weblogUpdates.ping</methodName>
  <params>
    <param><value><string>My Site</string></value></param>
    <param><value><string>${url}</string></value></param>
  </params>
</methodCall>`;

      const response = await fetch(serviceUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/xml' },
        body: xmlPayload,
        signal: AbortSignal.timeout(10000)
      });

      return { service: serviceUrl, success: response.ok };
    } catch (error) {
      return { 
        service: serviceUrl, 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  async pingUrl(url: string): Promise<{
    indexNow: PingResult;
    services: PingResult[];
  }> {
    const results: PingResult[] = [];

    if (this.config.pingServices.enabled) {
      for (const service of this.config.pingServices.services) {
        const result = await this.pingService(url, service);
        results.push(result);
        await this.delay(500);
      }
    }

    const indexNowResult = await this.pingIndexNow([url]);

    return { indexNow: indexNowResult, services: results };
  }

  async pingBatchIndexNow(urls: string[]): Promise<PingResult> {
    return this.pingIndexNow(urls);
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  getIndexNowKey(): string {
    return this.indexNowKey;
  }
}
