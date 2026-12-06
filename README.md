Pocket Hollow

## Put Pocket Hollow on itch.io (or any game website)

Use **PocketHollow-web.zip** (in this folder on GitHub: click it, then the download button). Don't use GitHub's green "Code → Download ZIP": that zip also has an unfinished project's `index.html` at the top, which is why the site showed a blank screen.

On itch.io: Create new project → Kind of project: **HTML** → Upload `PocketHollow-web.zip` → tick **"This file will be played in the browser"** → Viewport 1280 × 800 (tick "Mobile friendly" and "Fullscreen button") → Save. Other sites that take an HTML5 game zip work the same way.

This zip is a special single-file build, so it also works on sites that run games in a locked-down frame (that's what caused "The game took too long to start"). Saves live in each player's own browser; a few very locked-down sites don't allow saving, and then progress lasts only for that visit. To rebuild the zip after changes: `cd pocket-hollow` then `npm run web-zip`.


You run it on your own computer. You need Node.js 18 or newer installed (from nodejs.org) and GitBASH



Paste folliwuig into GitBASH:


"git clone https://github.com/skellatora-jpg/aetherfall-shattered-meridian.git

cd aetherfall-shattered-meridian

git checkout claude/pocket-hollow-game-eigp7a"


(If you've cloned it before, just type "git pull" inside GitBASH)


Start the game from GitBASH:

"cd pocket-hollow

npm start"


Then open "http://localhost:5173" in your browser. Tap the screen to wake the hollow; this also turns on the sound. No API key is needed, since everything works offline.

Optional: smarter AI chat and item tagging.
Run npm install inside GitBASH. Copy .env.example to .env. Put your key in it: ANTHROPIC_API_KEY=........ Restart npm start.

The key stays on your computer and is never sent to the browser.

On your phone: the server accepts connections from other devices on your network.
Put the phone on the same Wi-Fi as the computer running npm start. Find the computer's local IP address: Mac: System Settings → Wi-Fi → Details. Windows: run ipconfig and look for the IPv4 address. Open http://:5173 on the phone, for example http://192.168.1.20:5173.

If the phone can't connect, your computer's firewall is probably blocking it, so allow Node through.
