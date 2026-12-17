# Tank Arena.io

A top-down tank shooter against 20–40 bots, in the browser. No server, no accounts.

**Play:** https://zach-shirley.github.io/tank-arena/

- Pick a chassis at spawn: Scout, Striker, Bulwark or Lancer.
- Shoot crates, gems and cores for score. Your hull grows heavier on its own as your score climbs (Light → Titan); at Assault you get twin cannons. There are no stat points or class trees.
- Firing slows your tank a little, so running away means holding fire. Blocks give cover and block line of sight; bots duck behind them between shots and bank ricochet shots off them.
- Grab pickups lying on the map: Spread Shot, Shield, Ricochet, Overdrive and Repair.
- Twist: **Salvage & Bounty.** Destroyed tanks burst into salvage that anyone can grab, so every fight draws scavengers. The Free-for-all leader wears a bounty crown that pays more the longer they lead.
- Modes: Free-for-all, Teams (first to the kill target) and Zones (hold A, B, C).
- Arenas: Easy (20 bots), Normal (30), Hard (40). Bots have three skill levels and dodge, kite and flee.
- 18 medals unlock 18 paints in the Garage.

Controls: WASD + mouse (click or hold to fire, E auto-fire), or twin-stick touch. Esc pauses, M mutes.

Plain HTML/JS modules, no build step. `node scripts/sim.mjs ffa normal 120 3` runs a headless bots-only balance sim.

All rights reserved; source is public to read.
