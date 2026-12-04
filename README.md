Pocket Hollow

You run it on your own computer. You need Node.js 18 or newer (from nodejs.org) and Git.

1. Get the code (first time only):

   Paste folliwung into GitBASH:

"git clone https://github.com/skellatora-jpg/aetherfall-shattered-meridian.git

cd aetherfall-shattered-meridian

git checkout claude/pocket-hollow-game-eigp7a"

If you've cloned it before, just type "git pull" inside GitBASH

2. Start the game from GitBASH:

"cd pocket-hollow

npm start"

Then open "http://localhost:5173" in your browser. Tap the screen to wake the hollow; this also turns on the sound. No API key is needed, since everything works offline.

3. Optional: smarter AI chat and item tagging.

Run npm install inside pocket-hollow.
Copy .env.example to .env.
Put your key in it: ANTHROPIC_API_KEY=........
Restart npm start.

The key stays on your computer and is never sent to the browser.

4. On your phone: the server accepts connections from other devices on your network.

Put the phone on the same Wi-Fi as the computer running npm start.
Find the computer's local IP address:
Mac: System Settings → Wi-Fi → Details.
Windows: run ipconfig and look for the IPv4 address.
Open http://<that-ip>:5173 on the phone, for example http://192.168.1.20:5173.

If the phone can't connect, your computer's firewall is probably blocking it, so allow Node through.
