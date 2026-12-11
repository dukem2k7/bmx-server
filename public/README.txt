bmxMertra (BETA 1.6) - game files
=================================

Upload this whole folder to Neocities as-is (keep the folders). index.html is the game.

index.html            the page: loads everything below, in order
css/style.css         page layout (black letterbox around the 800x600 window)
js/config.js          ONLINE SERVER address (https://bmxserver.onrender.com)
js/assets.js          list of every texture and icon file the game uses
assets/textures/      3D world textures (jpg)
assets/icons/         menu / settings / certificate / pop-up icons (png)

js/game/  (loaded in this order; they all share one scope)
  01-core.js            utils, constants, track list, renderer, textures, materials, physics world
  02-themes.js          the three tracks' scenery (br_meadow, br_aztec, br_christmas)
  03-features.js        shortcuts (pond jump, temple causeway, frozen pond) + boost pads,
                        dart traps and gift kickers
  04-track.js           track surface, jumps, fences, moving hazards (boulder, toy train)
  05-racers.js          bike + rider models, playable riders (CHARS), the CPU rivals (BOLT, FLIP, MOJO, ROXY), race state
  06-input-audio.js     keyboard / gamepad input, race start grid, sound effects
  07-riding-ai.js       bike handling, landings + perfect landings, crashes, CPU riding
  08-items.js           scoring, particles, power-ups
  09-hud.js             in-race HUD, title, loading screens, pause, results
  10-settings-save.js   settings, save data, backups, certificates, stats
  11-languages.js       translations (EN | ES | FR | DE | PT, one line per phrase)
  12-changelog.js       version history shown in the CHANGELOG screen
  13-menus.js           front-end screens: main menu, race setup, settings pages, certificates
  14-briefcase.js       the BMX BRIEFCASE shop: wallet + race payouts, part upgrades, envelopes
                        (odds are in ENVS), the 24 bike wraps (WRAPS) and the envelope reel
  15-profiles.js        profiles: create / switch / rename / delete, rider select, profile cards
                        (the 8 riders themselves are CHARS in 05-racers.js)
  16-music-visuals.js   music, rider animation, per-frame visuals, camera
  17-online.js          online races (rooms, lobby, syncing riders)
  18-loop.js            main game loop

Swapping a picture: replace the file in assets/ with one of the same name.
Adding a new icon: drop the png in assets/icons/ and add a line for it in js/assets.js.

Note: double-clicking index.html on your computer won't show the textures (browsers block
local image files in 3D). Play it from Neocities, or run a local server, e.g.
  python -m http.server   (then open http://localhost:8000)

Profiles: each profile's progress is saved separately. Profile 1 uses the original save keys
(bmxm_stats, bmxm_certs, ...); other profiles use bmxm_p<number>_... Settings are shared.
