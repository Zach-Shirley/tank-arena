# Tank Arena.io

A top-down tank shooter against 20–40 bots, in the browser. No server, no accounts.

**Play:** https://zach-shirley.github.io/tank-arena/

- Pick a chassis at spawn: Scout, Striker, Bulwark or Lancer.
- Shoot crates, gems and cores for score. Your hull grows heavier on its own as your score climbs (Light → Titan); at Assault you get twin cannons. There are no stat points or class trees.
- Pick your parts: at 60, 250, 700, 1,500, 3,500, 7,500 and 15,000 points three cards appear and you bolt one on: Side guns, Tail gun, Guard drone, Blast shells, Dozer blade, Scrap magnet, Welder, Turbo or Long barrel. The game keeps running while you choose (keys 1 to 3, or tap). Bots fit parts too, at random and one step later than you. In a Daily everyone is offered the same ones.
- Firing slows your tank a little, so running away means holding fire. Blocks give cover and block line of sight; bots duck behind them between shots and bank ricochet shots off them.
- Grab pickups lying on the map: Spread Shot, Shield, Ricochet, Overdrive, Repair and Piercer (shells punch through two tanks or crates).
- Twist: **Salvage & Bounty.** Destroyed tanks burst into salvage that anyone can grab, so every fight draws scavengers. The Free-for-all leader wears a bounty crown that pays more the longer they lead.
- Modes: Free-for-all, Teams (first to the kill target) and Zones (hold A, B, C).
- Three layouts: Open field (scattered walls), Fortress (a walled keep with four gates around the middle, corner bastions, mirrored cover) or Canyons (two long ridges cut the arena into three lanes, with three crossings each). On Canyons Zones each zone sits in its own lane and a zone with enemies inside stops scoring.
- ★ Daily arena: the same map all day (seeded by your local date; the layout rotates Fortress, Open field, Canyons from 2026-12-18) with one rotating twist: Bank Holiday (every shell ricochets), Glass Cannons, Pickup Storm, Heavy Start, Relic Rush or Overdrive. Strikers adapt to twists (+10% armour, 8% faster reload). On Canyons with Pickup Storm or Bank Holiday, Bulwarks carry 12% less armour. Your best for the day is saved.
- Arenas: Easy (20 bots), Normal (30), Hard (40). Bots have three skill levels and dodge, kite and flee.
- 20 medals unlock 20 paints in the Garage.

Controls: WASD + mouse (click or hold to fire, E auto-fire), or twin-stick touch. Esc pauses, M mutes.

Plain HTML/JS modules, no build step. Headless tools: `node scripts/sim.mjs ffa normal 120 3` (bots-only balance), `node scripts/survive.mjs normal 1 24` (stand-in player survival), `node scripts/fair.mjs zones normal 12` (team fairness sweep), `node scripts/best.mjs` (which runs count towards a best), `node scripts/parts.mjs` (the parts).

All rights reserved; source is public to read.
