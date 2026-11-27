# Dial In

A first-person coffee bar simulator that runs in the browser. You stand behind the bar, take orders, and make every cup by hand: weigh the beans, grind, stir the grounds, tamp, pull the shot, steam the milk. The numbers are the ones a barista works with, and the cup is judged on them.

**Play it: https://8o8incodes.github.io/dial-in/**

![The bar, a colour theme, the bean bags and the coffee tester](media/bar.jpg)

![Close-ups: clumpy grounds, the needle tool, the tamper, the finished puck, the hand grinder, the press](media/closeups.jpg)

## What is in it

- **A shop that grows.** You start with instant coffee and a kettle. Sales buy a milk frother, a hand grinder and French press, then an espresso machine, and each one puts new drinks on the menu.
- **Real variables.** Dose, grind, water temperature, steep time, brew ratio, shot time, tamp force, milk temperature and foam. Extraction and strength are worked out from what you actually did.
- **Four beans.** House Blend, Colombia Huila, Ethiopia Guji and Sumatra Mandheling. A light roast wants hotter water and a finer grind; a dark roast turns bitter fast.
- **Hands-on prep.** Turn the hand grinder's handle with your finger, stir the grounds with a needle tool, tamp by dragging down, plunge the press. The grounds are simulated on the GPU, so the needles leave furrows.
- **No overlay.** Weights are on the scales, orders are paper tickets you can pick up, and the till, the recipes and the shop's settings are on a tablet on the bar.
- **Playground.** Everything unlocked and free, with a tester that scores a cup and says what to change, and a checklist that ticks each step as you do it.
- **Your bar.** Rearrange every piece of gear, set things down anywhere, and repaint the shop.

## Install it as an app

The site is a progressive web app: it works offline once it has loaded, and it can live on your home screen.

- **iPhone or iPad:** open the link in Safari, tap Share, then *Add to Home Screen*.
- **Android:** open the link in Chrome and choose *Install app* from the menu.
- **Desktop Chrome or Edge:** use the install button in the address bar.

Progress is saved in the browser on that device.

## Controls

| | Touch | Mouse and keyboard |
|---|---|---|
| Look | drag | drag |
| Walk | joystick, or tap a spot on the bar | WASD or arrow keys, or click a spot |
| Pick up, use, set down | tap | click |
| Pour, fill, grind | press and hold | press and hold |
| Stir, tamp, crank, plunge | drag in the close-up | drag in the close-up |

## Build

There are no dependencies to install. Node is only used to stitch the source files together.

```
node build.js
```

That writes the site to `docs/`. To try it locally, serve that folder over HTTP (a service worker does not run from a `file://` page):

```
python3 -m http.server 8080 --directory docs
```

The live site is the `gh-pages` branch, which holds the contents of `docs/` and nothing else. After committing a new build, publish it with:

```
git subtree push --prefix docs origin gh-pages
```

## Layout

| Path | What it holds |
|---|---|
| `src/gfx.js` | renderer, lights, materials, saves |
| `src/room.js` | the shop: floor, walls, bar, sink, street outside |
| `src/play.js` | first-person movement, taps, holds and drags, sound |
| `src/_model.js`, `src/_judge.js` | the brewing maths and how a cup is scored |
| `src/people.js` | menu, beans, customers and their orders |
| `src/shop.js` | where gear stands, layout mode, colour themes, playground |
| `src/stations.js` | every piece of gear on the bar and what it does |
| `src/rites.js` | the hands-on close-ups and the GPU coffee bed |
| `src/pos.js` | the tablet |
| `src/lab.js` | the coffee tester and the recipe checklist |
| `src/main.js` | the frame loop |
| `pwa/` | web app manifest, service worker, icons |
| `vendor/` | three.js r149 |
| `docs/` | the built site |

## Credits

Rendering uses [three.js](https://threejs.org) r149 (MIT). Type is Bagel Fat One, DM Mono and Familjen Grotesk from Google Fonts. Models, textures and sounds are generated in code; there are no art or audio files.
