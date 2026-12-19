# Blip Dash
Original Couchcade example game: a neon blip hops between 3 lanes, dodges falling glitch blocks and grabs coins. The speed keeps ramping.

| Remote | Action |
|---|---|
| ◀ ▶ | change lane |
| OK | start / retry / resume |
| BACK | pause (press BACK twice quickly on a TV to exit the player) |

Best score and total coins are saved to slot `main` (`{best, coins}`) and shown on the title screen.

```
tools/dev-server.py --cart examples/games/blip-dash/src       # play in desktop Chrome, http://localhost:8080
tools/pack-cart.py examples/games/blip-dash/src -o examples/games/blip-dash/dist/cart.zip
```
The cart loads `/__couchcade/hub.js`, which the host (and dev-server) serves; it is not part of the zip.
MIT licensed.
