# gridandgears.in: Grid & Gears / RYDEX ONE site

A static site: `index.html`, `styles.css`, `main.js` and `assets/`, about 9 MB in total. Most of that is the scroll animation frames in `assets/seq/`, which load only as the visitor scrolls near them. It needs no build step and no server code.

## Preview locally
```
python -m http.server 5180 --directory gridandgears-site
```
Then open http://localhost:5180.

## Put it online (free)
1. **Cloudflare Pages** (recommended) or **Netlify**: create a project and choose "Upload assets" (Direct upload). Drag in the `gridandgears-site` folder.
2. In the project's **Custom domains** settings, add `gridandgears.in` and `www.gridandgears.in`. Follow the DNS records it shows, at your registrar or by moving the domain's nameservers to Cloudflare.
3. If you buy gridandgears.com later, set it to redirect to gridandgears.in in your registrar's forwarding settings.

## Before going live
- Create the `hello@gridandgears.in` mailbox (Zoho Mail free, or Google Workspace). The "Get updates" button links to it.
- Create the Instagram accounts @gridandgears.in and @rydex.gg. The page links to both.

## Where the images come from
`RYDEX_ONE_Teaser/comp2/web_assets.py` exports the stills from the reel project: the Blender renders, the real firmware screens and the app captures. `web_sequences.py`, in the same folder, exports the scroll frames and exploded-view label positions (`assets/seq/`). The page uses frames 1–70, so delete 071–120 after re-running it.

The page claims only what the prototype does today. Keep it that way: no price, no "available now", and no waterproof rating until those are true.
