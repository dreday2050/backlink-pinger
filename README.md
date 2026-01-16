# 🔗 Backlink Pinger

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)

**Drip-ping your backlinks so search engines actually find them.**

---

## The Problem

You submit your site to directories. They create a page linking back to you. Great — that's a backlink!

But here's the issue: Google has millions of pages to crawl. Your shiny new backlink might sit undiscovered for **weeks or months**.

**If Google doesn't see it, it doesn't count.**

## The Solution

Ping those URLs to notify search engines they exist. This tool automates that process with:

- 🚀 **IndexNow Protocol** — Official API for Bing, Yandex, DuckDuckGo
- 📡 **Traditional Ping Services** — XML-RPC pings to blog ping servers  
- 💧 **Drip Schedule** — Spread pings over days (configurable, default 10/day)
- 📊 **Tracking** — Never double-ping the same URL

---

## Quick Start

```bash
# Clone the repo
git clone https://github.com/yourusername/backlink-pinger.git
cd backlink-pinger

# Install dependencies
npm install

# Build
npm run build

# Add some backlink URLs
npm run add -- "https://producthunt.com/products/yoursite" "https://betalist.com/yoursite"

# Check your queue
npm run status

# Start pinging!
npm run pulse
```

---

## Commands

| Command | Description |
|---------|-------------|
| `npm run pulse` | Ping today's batch (respects daily limit) |
| `npm run status` | Show queue status |
| `npm run add -- "url1" "url2"` | Add URLs to the queue |
| `npm run start pulse -- --dry` | Dry run (see what would be pinged) |
| `npm run start pulse -- --limit 20` | Override daily limit |
| `npm run start setup` | Show IndexNow setup instructions |

---

## Configuration

Edit `config.json`:

```json
{
  "drip": {
    "urlsPerDay": 10,
    "delayBetweenPingsMs": 2000
  },
  "indexNow": {
    "enabled": true,
    "key": null,
    "host": "yourdomain.com"
  },
  "pingServices": {
    "enabled": true,
    "services": [
      "http://ping.pubsub.com/ping",
      "http://rpc.pingomatic.com/"
    ]
  }
}
```

| Setting | Description | Default |
|---------|-------------|---------|
| `drip.urlsPerDay` | Max URLs to ping per day | `10` |
| `drip.delayBetweenPingsMs` | Delay between pings (ms) | `2000` |
| `indexNow.enabled` | Enable IndexNow protocol | `true` |
| `indexNow.key` | Your IndexNow key (auto-generated if null) | `null` |
| `indexNow.host` | Your domain | `yourdomain.com` |

---

## Automation (Cron Job)

Run automatically every day:

```bash
# Open crontab
crontab -e

# Add this line (runs at 9 AM daily)
0 9 * * * cd /path/to/backlink-pinger && /usr/local/bin/npm run pulse >> logs/cron.log 2>&1
```

Create the logs directory:
```bash
mkdir -p logs
```

**Note:** If your machine is asleep, the cron won't run. Pick a time you're usually active.

---

## IndexNow Setup (Optional but Recommended)

IndexNow requires a verification file on your domain:

1. Run `npm run start setup` to get your key
2. Create a file at `https://yourdomain.com/{key}.txt`
3. File contents should just be the key itself

This proves you own the domain. Without it, IndexNow pings may be ignored.

---

## The Strategy

```
┌─────────────────────────────────────────┐
│  1. Submit to directories               │
│     (ProductHunt, Crunchbase, etc.)     │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│  2. Collect your listing URLs           │
│     (these are your backlinks)          │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│  3. Add to Backlink Pinger              │
│     npm run add -- "url1" "url2"        │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│  4. Run daily                           │
│     npm run pulse (or use cron)         │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│  5. Search engines discover backlinks   │
│     → Domain authority increases        │
│     → Rankings improve                  │
└─────────────────────────────────────────┘
```

---

## Combine with SpeedyIndex

This tool focuses on **Bing, Yandex, and DuckDuckGo** via IndexNow.

For **Google** specifically, pair it with [SpeedyIndex](https://speedyindex.com) or similar services.

**Same URL list works for both** — no conflict, just more coverage.

| Tool | Best For |
|------|----------|
| Backlink Pinger | Bing, Yandex, DuckDuckGo |
| SpeedyIndex | Google |

---

## Directory Submission List

Here are high-value directories to submit to:

| Directory | DA | Submit URL |
|-----------|-----|------------|
| Product Hunt | 90 | producthunt.com/posts/new |
| G2 | 92 | g2.com/products/new |
| Crunchbase | 91 | crunchbase.com/add-new |
| AngelList | 89 | wellfound.com/company/create |
| AlternativeTo | 72 | alternativeto.net/add-application |
| BetaList | 55 | betalist.com/submit |
| SaaSHub | 52 | saashub.com/submit |
| Indie Hackers | 65 | indiehackers.com/products |
| Hacker News | 91 | news.ycombinator.com/showhn.html |

After submitting, add the resulting listing URLs to this tool.

---

## File Structure

```
backlink-pinger/
├── src/
│   ├── index.ts      # CLI entry point
│   ├── pinger.ts     # IndexNow + ping service logic
│   ├── tracker.ts    # URL queue management
│   └── types.ts      # TypeScript interfaces
├── data/
│   ├── urls.txt      # Your backlink URLs (add these!)
│   └── history.json  # Tracking data (auto-generated)
├── config.json       # Configuration
├── package.json
└── tsconfig.json
```

---

## FAQ

**Q: Will this get me penalized by Google?**  
A: No. Pinging is a legitimate way to notify search engines. You're not manipulating rankings, just helping discovery.

**Q: How many URLs should I ping per day?**  
A: 10-20 is plenty. No need to rush — backlinks are a long game.

**Q: Do I need to run this forever?**  
A: Each URL only gets pinged once. Once your queue is empty, you're done until you add more backlinks.

**Q: Can I use this with other indexing services?**  
A: Yes! Use the same `urls.txt` format. No conflicts.

---

## Contributing

Contributions welcome! Feel free to:

- 🐛 Report bugs
- 💡 Suggest features  
- 🔧 Submit PRs

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

## License

MIT © [Your Name]

---

## Acknowledgments

- [IndexNow](https://www.indexnow.org/) — The protocol that makes this possible
- Built with [TypeScript](https://www.typescriptlang.org/), [Commander.js](https://github.com/tj/commander.js), and [Chalk](https://github.com/chalk/chalk)

---

**If this helped you, give it a ⭐️**
