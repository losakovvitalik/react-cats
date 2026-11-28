# React Cats 🐈

An endless feed of cats from [cataas.com](https://cataas.com): an infinite scroll playground built with React.

**Demo:** https://losakovvitalik.github.io/react-cats/

## Features

- **Infinite scroll without repeats.** Every cat in the catalogue (about 2,200) appears exactly once, in a new random order on every visit.
- **Virtualized list.** Only the cards near the viewport are in the DOM, so the page stays fast after hundreds of cats.
- **Prefetching.** The next batch starts loading a few cards before the end, so you never wait at the bottom.
- **Photos in their own shape.** Portrait cats get a portrait card (up to 4:5), landscape ones a landscape card (up to 16:9). Extra-tall or extra-wide photos are shown whole over a blurred copy of themselves instead of losing a head or a tail.
- **Feeds by tag.** Tap a tag under a cat (fluffy, funny, sleepy…) to see only cats with that tag. The tag lives in the URL (`?tag=fluffy`), so the link can be shared and the back button returns to the full feed. Most tags have under 100 cats and load, shuffled, in one request.
- **Favorites.** Like a cat with the heart button or a double-tap on the photo. Liked cats are kept in `localStorage` and live in the Favorites panel (`#favorites`, so the back gesture closes it).
- **Error handling.** Failed requests and broken images show a message with a retry button instead of an empty gap.
- **Sharing.** VK, Telegram, copy link, and the native share sheet on phones.

## How the feed avoids repeats

The obvious approach is to call the random endpoint (`/cat?json=true`) once per card. That has two problems:

1. **Random means repeats.** With ~2,200 cats, the odds of seeing a duplicate reach ~44% by the 50th cat and ~90% by the 100th.
2. **It breaks on iPhone.** iOS WebKit (Safari, the Telegram in-app browser) merges simultaneous identical XHR requests into one, so all ten cards of a batch got the same cat.

Instead, the app asks `/api/count` once, splits the catalogue into pages of 10, and shuffles the page numbers. Each batch is a single `fetch` to `/api/cats?skip=…&limit=10` for the next page in that order. Pages never overlap, so no cat appears twice until the catalogue runs out. As a safety net, the feed also drops any id it has already shown. See [`src/hooks/useCatFeed.ts`](src/hooks/useCatFeed.ts).

## Stack

- React 19 + TypeScript, built with Vite
- [TanStack Query](https://tanstack.com/query) (`useInfiniteQuery`) for loading, caching and retries
- [TanStack Virtual](https://tanstack.com/virtual) (`useWindowVirtualizer`) for the virtualized list
- CSS Modules
- Vitest + Testing Library, oxlint

## Scripts

```bash
npm install
npm run dev        # dev server at http://localhost:5173/react-cats/
npm test           # unit and component tests
npm run lint
npm run build      # type-check and build into dist/
```

## Deployment

Every push to `main` is linted, tested, built and published to GitHub Pages by [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). It can also be started by hand from the Actions tab.
