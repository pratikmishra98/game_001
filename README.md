# Roomscape prototype

Open `index.html` to choose a character, adjust settings, play solo or open the LAN lobby. The play page (`play.html`) loads its room from `maps/room-01/map.json`, its furniture catalog from `assets/asset-manifest.json`, and character movement, animation, collision size, spawn, and camera settings from `game-settings.json`. Room 01 is an orthogonal multi-room floor plan with tiled floors, open passages, and collision constrained to the connected walkable floor regions. The camera follows the Explorer from the south entrance; the responsive camera changes the visible window without stretching furniture or the character. Move with the joystick on touch screens or WASD and arrow keys on desktop. Tap food, appliances, gym equipment or liftable furniture to approach and interact. Steering cancels the approach. Tap a player to punch or hold for 380 ms to grab. While carrying, tap a player or landing spot to throw. Empty floor taps never start movement. The Explorer walk cycle is enabled at 6 frames per second.

The motion lab at `animation.html` is a sprite-sheet editor. Load or drop an image, drag boxes around poses, adjust exact source-pixel coordinates and dimensions, label and reorder frames, then preview the animation at 1–24 fps. “Save locally” stores the source sheet and sequence in IndexedDB in the current browser; “Export project” downloads a portable JSON project that includes the image. The saved Explorer animation can be run at `walk-preview.html`; it uses a lossless WebP atlas and retains the original crop coordinates in `assets/explorer-walk-frames.json`. No backend or game engine is required for this preview. Browser storage availability can vary for pages opened directly as `file://`; the portable export is the backup.

The map designer reads `assets/asset-manifest.json`. Open `asset-importer.html` through the local web server to upload prop art. Add each processed asset to the batch; when ready, “Create ZIP” downloads one project-ready archive with all optimized transparent WebP images and the updated asset catalog. Extract that archive into this `prototype` folder. Processing is client-side; no server-side backend is used. The designer displays normal-state assets, lets you position, resize, rotate, reorder them, and drag polygon vertices to refine their collision outline. Choose “Save to project” and select this `prototype` folder; it writes `maps/room-01/map.json`, which the play page reads directly. “Export” downloads that same layout JSON. Images stay as files in `assets/`; the map JSON stores their paths and placement/collision data.

For manually copied or bulk-added files, the catalog can still be rebuilt (from the repository root):

```sh
cd gameforcouples/prototype
node scripts/build-asset-manifest.mjs
cd ../..
```

The play page renders through Phaser's automatic renderer, which selects WebGL when available and falls back to Canvas. The pinned Phaser 3.90.0 build and its MIT license are in `vendor/`, so the game can load over Wi-Fi without internet access.

## LAN lobby

On one computer, run the LAN server from the repository root with Node.js 20 or later.

```sh
node gameforcouples/prototype/scripts/lan-server.mjs
```

Connect the computer running the server and the players' devices to the same Wi-Fi network or personal hotspot. If the server computer provides the hotspot, have players join that hotspot. The network needs to allow devices to reach the server. Internet access is optional.

Open <http://localhost:4173/gameforcouples/prototype/lobby.html>, create a room, and share its **Invite link**. Players on the same Wi-Fi or hotspot can also scan the QR code under **Invite link** with their phone camera. Both open the lobby with the room code filled in. If the server computer is on several networks, open the lobby using the address printed for the players' network before creating the room. The lobby uses that address in the invite. With approval enabled, the host approves each request before the guest enters.

**Start game** sends approved players into the house. Players can move, fight, grab and throw each other, and use gadgets during free roam. The server resolves hits and tracks each player's 100 HP. Knocked-out players recover automatically. Dani, kitchen and gym progress, and collectible availability are local to each player's practice session. **Back to lobby** leaves the house, and **Leave room** removes the guest from the room. The host can close the room for everyone. Room state lives in memory and clears when the server stops. Solo practice is still available at <http://localhost:4173/gameforcouples/prototype/>.

If the port is in use, stop the old server or run the same command with `PORT=4174` in front. Press Ctrl+C in the server's terminal to stop it.
# game_001
# game_001
