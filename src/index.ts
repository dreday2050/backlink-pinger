#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { Config, PingRecord } from './types.js';
import { Tracker } from './tracker.js';
import { Pinger } from './pinger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.join(__dirname, '..', 'config.json');

async function loadConfig(): Promise<Config> {
  const content = await fs.readFile(configPath, 'utf-8');
  return JSON.parse(content);
}

function banner() {
  console.log(chalk.cyan(`
  ╔═══════════════════════════════════════╗
  ║        BACKLINK PINGER                ║
  ║   Drip ping URLs for faster indexing  ║
  ╚═══════════════════════════════════════╝
  `));
}

async function pulse(options: { limit?: number; dry?: boolean }) {
  banner();
  
  const config = await loadConfig();
  const tracker = new Tracker(config);
  const pinger = new Pinger(config);
  
  await tracker.init();
  
  const allUrls = await tracker.loadUrls();
  
  if (allUrls.length === 0) {
    console.log(chalk.yellow('⚠️  No URLs found in data/urls.txt'));
    console.log(chalk.gray('   Add your backlink URLs (one per line)\n'));
    return;
  }

  const unpinged = tracker.getUnpingedUrls(allUrls);
  const todayCount = tracker.getPingedToday();
  const dailyLimit = options.limit || config.drip.urlsPerDay;
  const remaining = Math.max(0, dailyLimit - todayCount);

  console.log(chalk.white(`📊 Status:`));
  console.log(chalk.gray(`   Total URLs: ${allUrls.length}`));
  console.log(chalk.gray(`   Already pinged: ${allUrls.length - unpinged.length}`));
  console.log(chalk.gray(`   Remaining: ${unpinged.length}`));
  console.log(chalk.gray(`   Pinged today: ${todayCount}/${dailyLimit}\n`));

  if (remaining === 0) {
    console.log(chalk.yellow('✋ Daily limit reached. Come back tomorrow!\n'));
    return;
  }

  if (unpinged.length === 0) {
    console.log(chalk.green('✅ All URLs have been pinged!\n'));
    return;
  }

  const toPing = unpinged.slice(0, remaining);
  
  console.log(chalk.cyan(`🚀 Pinging ${toPing.length} URLs...\n`));

  if (options.dry) {
    console.log(chalk.yellow('🔍 DRY RUN - No actual pings\n'));
    toPing.forEach(url => console.log(chalk.gray(`   Would ping: ${url}`)));
    console.log('');
    return;
  }

  if (config.indexNow.enabled) {
    console.log(chalk.blue('📡 Sending batch to IndexNow...'));
    const indexNowResult = await pinger.pingBatchIndexNow(toPing);
    if (indexNowResult.success) {
      console.log(chalk.green('   ✓ IndexNow batch submitted\n'));
    } else {
      console.log(chalk.red(`   ✗ IndexNow failed: ${indexNowResult.error}\n`));
    }
  }

  for (let i = 0; i < toPing.length; i++) {
    const url = toPing[i];
    console.log(chalk.white(`[${i + 1}/${toPing.length}] ${url}`));

    const results = await pinger.pingUrl(url);
    
    const successCount = results.services.filter(r => r.success).length;
    console.log(chalk.gray(`   Ping services: ${successCount}/${results.services.length} successful`));

    const record: PingRecord = {
      url,
      pingedAt: new Date().toISOString(),
      services: results.services.filter(r => r.success).map(r => r.service),
      indexNow: results.indexNow.success,
      success: successCount > 0 || results.indexNow.success
    };

    await tracker.addRecord(record);

    if (i < toPing.length - 1) {
      await new Promise(r => setTimeout(r, config.drip.delayBetweenPingsMs));
    }
  }

  console.log(chalk.green(`\n✅ Done! Pinged ${toPing.length} URLs.\n`));
}

async function status() {
  banner();
  
  const config = await loadConfig();
  const tracker = new Tracker(config);
  await tracker.init();

  const allUrls = await tracker.loadUrls();
  const unpinged = tracker.getUnpingedUrls(allUrls);
  const history = tracker.getHistory();
  const todayCount = tracker.getPingedToday();

  console.log(chalk.white('📊 Queue Status\n'));
  console.log(chalk.gray(`   Total URLs:           ${allUrls.length}`));
  console.log(chalk.gray(`   Pinged:               ${allUrls.length - unpinged.length}`));
  console.log(chalk.gray(`   Waiting:              ${unpinged.length}`));
  console.log(chalk.gray(`   Today:                ${todayCount}/${config.drip.urlsPerDay}`));
  console.log(chalk.gray(`   Last run:             ${history.lastRun || 'Never'}`));
  
  if (unpinged.length > 0) {
    console.log(chalk.cyan(`\n📋 Next up:`));
    unpinged.slice(0, 5).forEach(url => {
      console.log(chalk.gray(`   • ${url}`));
    });
  }

  console.log('');
}

async function add(urls: string[]) {
  banner();
  
  const config = await loadConfig();
  const tracker = new Tracker(config);
  await tracker.init();

  if (urls.length === 0) {
    console.log(chalk.yellow('⚠️  No URLs provided'));
    console.log(chalk.gray('   Usage: npm run add -- "url1" "url2"\n'));
    return;
  }

  const added = await tracker.addUrls(urls);
  
  console.log(chalk.green(`✅ Added ${added} new URLs (${urls.length - added} duplicates skipped)\n`));
}

async function setup() {
  banner();
  
  const config = await loadConfig();
  const pinger = new Pinger(config);

  console.log(chalk.white('🔧 IndexNow Setup\n'));
  await pinger.ensureIndexNowKey();
  
  console.log(chalk.white('📁 Files:'));
  console.log(chalk.gray('   data/urls.txt     - Your backlink URLs'));
  console.log(chalk.gray('   data/history.json - Tracking (auto)'));
  console.log(chalk.gray('   config.json       - Settings\n'));
}

const program = new Command();

program
  .name('backlink-pinger')
  .description('Drip ping backlinks for faster indexing')
  .version('1.0.0');

program
  .command('pulse')
  .description('Ping URLs (respects daily limit)')
  .option('-l, --limit <number>', 'Override daily limit', parseInt)
  .option('-d, --dry', 'Dry run')
  .action(pulse);

program
  .command('status')
  .description('Show queue status')
  .action(status);

program
  .command('add [urls...]')
  .description('Add URLs to queue')
  .action(add);

program
  .command('setup')
  .description('Setup instructions')
  .action(setup);

program.action(() => pulse({}));

program.parse();
