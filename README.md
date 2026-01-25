# RecipeStrip 🥄

**Strip the garbage. Keep the recipe.**

Paste any recipe URL and get just the ingredients and instructions. No ads, no life stories, no backstories about grandma's kitchen in 1952, no popups, no tracking.

## Features

- 🔗 **Paste & Strip** — Enter any recipe URL, get clean results
- 💾 **Local Saves** — Save recipes to your browser (no account needed)
- 🖨️ **Print-Friendly** — Clean print view for your kitchen
- ✅ **Ingredient Checklist** — Check off items as you go
- 🔒 **Private** — No tracking, no analytics, no cloud

## How It Works

RecipeStrip parses recipe pages using:
1. **JSON-LD Structured Data** (most reliable)
2. **Microdata schemas** (backup)
3. **Heuristic extraction** (fallback)

It works with most popular recipe sites that use standard recipe markup.

## Tech Stack

- Next.js 15 (App Router)
- Tailwind CSS
- Cheerio (HTML parsing)
- TypeScript

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
npm start
```

## Why?

> "The highest frustration scores come from Cooking & Recipes. Users are angry about modern recipe sites being bloated with ads and backstories. They want ultra-minimalist, high-speed tools that just show the ingredients."
> — Analysis of 9,300+ Reddit posts

Recipe sites suck. They're stuffed with:
- Life stories nobody asked for
- Auto-playing videos
- Cookie popups
- Newsletter popups
- Ad after ad after ad
- "Jump to Recipe" buttons that don't even work

RecipeStrip is the antidote.

## License

MIT — Do whatever you want with it.

---

Built at 2 AM by Henry 🗿
