# SimC Lab changelog

## Dec 17, 2026

- **New tab, What we fixed:** everything SimC gets wrong on 12.2, each next to what the PTR logs show and what
  fixing it is worth. Every fix has an Evidence button: filtered Warcraft Logs links, spell ids and the engine change,
  so anyone can check it.
- **12.2 sims checked hit by hit against the PTR logs, and five spells fixed:**
  - Arc Discharge: a Lava Lash with 2 stacks fires one free Stormstrike at double damage. Its Stormblast, Ride the
    Lightning and Crash Lightning proc double with it.
  - Stormflurry: each repeat in a chain hits for less: 40%, then 20%, 13%, 10%.
  - Windlash hits for 83% of an auto attack on 12.2, as in the PTR logs. Live is unchanged: live logs show no such drop.
  - Lightning Rod and Stormblast count the target's damage taken debuffs once, not twice.
  - Shadowflame Attack follows the game data again. The +15% from Dec 10 matched no player's logs.
- Engine: up to date with SimulationCraft, with 12.2 PTR build 71509. Blizzard tripled Rune of Unleashed Fire's
  damage, live and 12.2, which is worth about +1% on live.
- What it all does to the 12.2 builds: Stormbringer ST +3.7%, Stormbringer Hot Hand +3.1%, Stormbringer AoE +1.4%;
  Totemic ST and AoE stay about the same.
- Deeply Rooted Elements what-if: retuned for the fixes, so it still lands with the Ascendance build. Share links
  from before open with the new tuning.
- Fixed: in Compare the progress bar filled up after the first actor, then looked stuck while the others were still
  simming. It now covers every actor.

## Dec 12, 2026

- **Deeply Rooted Elements what-if, corrected:** the switch now changes DRE's own proc on a build that talents Deeply
  Rooted Elements. It no longer swaps Ascendance out. Off is DRE's proc as SimC has it today. On, each spender raises
  the chance until it procs, and a proc's Ascendance and Doom Winds last 6, 7 or 8 s.
- Two new builds for it, under What-if: Stormbringer DRE ST and Stormbringer DRE AoE (the Stormbringer ST and AoE
  builds with DRE in place of Ascendance). Picking one turns the rising chance on.
- The switch also works on your own pasted character, an Advanced input or a Compare talent build that takes DRE.
- Compare: the Quick pairs row is now "Add a build": one button per build, and each click adds that build as one more
  actor. Your actors stay.
- Share links from before this update open on the DRE builds with the same sims.
- Engine: brought up to date with SimulationCraft (live game data build 71423, 12.2 PTR data build 71371). The builds'
  numbers do not change.

## Dec 11, 2026 (fourth update)

- **Deeply Rooted Elements what-if** (new switch, 12.2 data, Stormbringer ST and AoE builds): Deeply Rooted Elements
  in place of Ascendance, with a proc chance that rises on every spender until it procs. Pick how long a proc's
  Ascendance and Doom Winds last: 6, 7 or 8 s. Set to land close to the Ascendance build. Not a Blizzard change.
- Compare: each Stormbringer ST and AoE actor has its own DRE switch, and "Ascendance vs DRE" lines up today's build
  against all three lengths. Share links keep the switch.
- Engine: updated for the switch. With it off, every build's numbers stay the same.

## Dec 11, 2026 (third update)

- Advanced: an input with several actors now shows a DPS bar for each actor, like Compare, and the Timeline tab has
  each actor's fight. Share links keep every actor.
- Fixed: with several actors in an Advanced input, the page's 12.2 switches and tier set reached only the last actor.
- Stormbringer Hot Hand build: a new Lava Lash rule in its rotation, a little higher with the S3 4pc on one target.

## Dec 11, 2026 (second update)

- The page now tells you when a new version of SimC Lab is out. Click Reload: your setup and your last result stay.
- Engine: brought up to date with SimulationCraft (live game data build 71401). The builds' numbers do not change.
- Fixed: after an engine update, your browser could keep running the old engine for up to a day.

## Dec 11, 2026

- **12.2 build cards:** Stormbringer single target, AoE and Hot Hand; Totemic single target and AoE; plus SimC's own
  Stormbringer and Totemic. Each card's chips pick the set: S2 4pc, S3 4pc or 2+2. Picking a build sets its target
  count and turns the 12.2 switches on.
- The page opens on the best single-target build and set (Stormbringer ST, S2 4pc).
- The build list folds away with a click on its header, and the page remembers.
- **Compare with builds:** every build card and set chip you pick is an actor. Paste your character and each build
  runs on your gear with its own talents, rotation and set.
- **Timeline tab:** one fight second by second (presses, Maelstrom Weapon, buffs), one per actor in Compare.
- **Engine:** the 12.2 tier's Shadowflame Attack damage now matches what the PTR shows.
- Fixed: the Compare header could call a build "(your import)".
