# Reloader Math

A standalone first-person reloading-bench progression game. Sit at a 3D shop bench, pull the press, load ammo at the machine's pace, then shoot those rounds at the range to collect the factory-price savings.

## Play loop

1. Start with $150.00, a Single Stage Press, 9mm dies, and 50 starter supplies.
2. Load rounds into ammo cans. Cash does not increase until you shoot.
3. Unlock higher-priced calibers and faster Dillon presses as the bench grows.
4. Progress auto-saves in `localStorage`, including offline loading time.

## Commands

`buy [qty|max]`, `load`, `stop`, `pull`, `shoot [qty|all]`, `shoot range`, `caliber [name]`, `press`, `brass`, `reset`, `help`

## Develop

```bash
npm install
npm run dev
npm test
npm run build
```

Game numbers are flavor for the progression loop, not reloading load data.
