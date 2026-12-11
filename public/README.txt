bmxMertra (BETA 1.3) - game files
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
  03-track.js           track surface, obstacles, moving hazards (boulder, toy train)
  04-racers.js          bike + rider models, race state
  05-input-audio.js     keyboard / gamepad input, sound effects
  06-riding-ai.js       bike handling, tricks, crashes, CPU rider
  07-items.js           scoring, particles, power-ups
  08-hud.js             in-race HUD, title, loading screens, pause, results
  09-settings-save.js   settings, save data, backups, certificates
  10-languages.js       translations (EN | ES | FR | DE | PT, one line per phrase)
  11-changelog.js       version history shown in the CHANGELOG screen
  12-menus.js           front-end screens: main menu, settings pages, certificates
  13-music-visuals.js   music, rider animation, per-frame visuals, camera
  14-online.js          online races (rooms, lobby, syncing riders)
  15-loop.js            main game loop

Swapping a picture: replace the file in assets/ with one of the same name.
Adding a new icon: drop the png in assets/icons/ and add a line for it in js/assets.js.

Note: double-clicking index.html on your computer won't show the textures (browsers block
local image files in 3D). Play it from Neocities, or run a local server, e.g.
  python -m http.server   (then open http://localhost:8000)
