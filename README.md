# LearnBlox

LearnBlox is a bright, playful, Roblox-style homeschool game hub PWA. Kids jump in with **zero login**, earn **BloxCoins**, customize a blocky avatar in **BloxShop**, raise an evolving pet, and play subject worlds. Progress lives in `localStorage`.

## Play locally

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

`vite.config.ts` sets `base: './'` so the same build works at `/` and at a GitHub Pages project path such as `/LearnBlox/`.

## Playable worlds

- **Math Brawl Arena** — solve to punch, Super Punches, bosses, power-ups
- **History Time Quest** — era portals, relics, and Time Detective cases
- **Solar System Rocket Sim** — upgrade a rocket, mine planet crystals, visit 8 planets
- **Math Rivals** — neon 1v1 blaster duels and Base Defense tower waves
- **Science Battlegrounds** — pick a science fighter and land cinematic energy clashes

Reading Dungeon stays as a Coming Soon teaser.

## Shared hub systems

Daily Quests, login streak chests, weekend 2x BloxCoins, hidden daily secret coins, Perfect Round bonuses, pet evolution rewards, and Pet Home sleep/wake all feed the same wallet.

## Add a new subject game

1. Create a folder `src/games/<id>/` with the game’s React component and helpers.
2. Export a `GameDefinition` (`id`, `title`, `subject`, `gradeLevel`, `tagline`, `status`, `accentColor`, and `component` when playable).
3. Add **one entry** to `GAME_REGISTRY` in `src/games/registry.ts`.

Playable games receive the shared `GamePlayContext`: coins, avatar, pet, daily quests, secret coins, sound, and persistence helpers.

## GitHub Pages

Enable Pages with **GitHub Actions** as the source. `.github/workflows/deploy-pages.yml` builds `dist` and deploys on pushes to `main`.
