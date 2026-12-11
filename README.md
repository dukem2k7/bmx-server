# bmxMertra online server

This small Node.js server does two jobs on one address:

- **Serves the game** at `/`. It also serves the 3D and physics libraries the game needs from the same address, so nothing loads from outside sites.
- **Relays online races** over a secure WebSocket at `/live`. It uses standard HTTPS on port 443, the same as any normal website.

There are rooms of up to 4 riders. Each player's game simulates their own bike. The server passes rider positions, items and box pickups between players, and keeps the shared clock that the countdown, boulder and train use.

```
public/index.html   the game (this is just bmxMertra.html, renamed)
server.js           the server
package.json        dependencies: ws, three, cannon-es
```

## Put it online for free (Render)

1. Make a free GitHub account if you don't have one. Create a new repository and upload everything in this folder (`server.js`, `package.json`, `package-lock.json`, `public/index.html`, this README). You don't need `node_modules`.
2. Make a free account at render.com. Click **New → Web Service** and connect that repository.
3. Use these settings:
   - **Runtime:** Node
   - **Build command:** `npm install`
   - **Start command:** `npm start`
   - **Instance type:** Free
   - Optional, under Settings: **Health Check Path** = `/healthz`
4. Click **Create**. When it says *Live*, your game is at `https://<the-name-you-picked>.onrender.com`. Send that link to your friends.

**Your own domain (optional):** if you own a domain name, add it under the service's **Settings → Custom Domains**, then point your domain's DNS at Render as it tells you. Render sets up the HTTPS certificate automatically. You can use any name you like.

**Free plan note:** the free plan puts the server to sleep after about 15 minutes with nobody connected. The next visit wakes it up, which takes about a minute. While that happens, the game shows *"WAKING UP THE SERVER..."* and keeps retrying by itself. A paid instance stays awake all the time.

## Playing

1. Open the server's link, choose **ONLINE RACE**, then **CREATE ROOM**.
2. Share the 4-letter room code, or the link shown in the lobby. Friends choose **JOIN ROOM** and type the code, or just open the link.
3. The host chooses the track with A/D. Everyone's game loads it automatically. Then the host presses **START RACE**.

You can also open `bmxMertra.html` straight from your computer. Single-player works offline. For online play from a file or another website, paste your server address into `window.BMX_ONLINE_SERVER` near the top of the file.

## Using it with Neocities

Neocities only hosts static files, so the server itself has to run somewhere like Render (above). Free Neocities sites also block web pages from opening connections to other servers. That means a game uploaded straight to Neocities can't go online, though single-player works fine. There are two ways around this:

**Free Neocities site**
1. Upload `bmxMertra.html` (rename it `index.html` if you want it as your homepage). This is the single-player game.
2. Open `online.html`, set the `GAME_URL` line to your Render address (for example `https://bmxmertra.onrender.com`), and upload it too.
3. Link to `online.html` from your site as the "Play online" page. It shows the game from your server in a full-window frame, so online play works. Room links made in the lobby point back to your Neocities page, like `yoursite.neocities.org/online.html#room=ABCD`.

**Neocities Supporter account** (these don't have that restriction)
- Open `bmxMertra.html`. Near the very top you'll see `window.BMX_ONLINE_SERVER = "";`. Paste your Render address between the quotes, for example `window.BMX_ONLINE_SERVER = "https://bmxmertra.onrender.com";`, then upload the file. Online play then works straight from your Neocities page, and room links point at it. You don't need `online.html`.

## Updating the game

Replace `public/index.html` with the new `bmxMertra.html`, then commit and push. Render redeploys automatically.

## Run it on your own computer

```
npm install
npm start
```

Then open `http://localhost:8080`. People on the same Wi-Fi can join with `http://<your-computer's-IP>:8080`.
