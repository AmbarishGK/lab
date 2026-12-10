# lab

Open-source robots you can explore in the browser.
Live at https://ambarishgk.me/lab/

Open a robot, turn it around, and move each joint with a slider. The models
are real URDF files from open-source robot projects.

## Robots

| Robot | Status | Source | License |
| --- | --- | --- | --- |
| SO-101 robot arm | Available | [TheRobotStudio/SO-ARM100](https://github.com/TheRobotStudio/SO-ARM100) | Apache-2.0 |
| Open Duck Mini | Coming soon | | |
| LeKiwi | Coming soon | | |
| Unitree G1 | Coming soon | | |

Each robot folder in `assets/robots/` has the upstream license and a
`SOURCE.md` that lists where the files came from and what was changed.

## How it is built

- Static site: HTML, CSS and plain JavaScript. No build step for the site,
  no server, no cookies, no tracking, no requests to other domains.
- 3D: three.js and urdf-loader, vendored in `vendor/` with their licenses.
- Self-collision: `assets/js/collision.js` samples each link's mesh surface into
  4 mm cubes when the model loads. A slider move that would make two links touch,
  or push the arm into the table, stops just before that point.
- Font: Inter, self-hosted in `vendor/inter/`.
- All links are relative, so the site works under `/lab/` on GitHub Pages.

```
index.html              home: robot cards
about.html
robots/so101/           SO-101 page and its config (joint text, presets)
assets/css, assets/js   shared styles, theme toggle, robot viewer
assets/robots/so101/    URDF, GLB meshes, LICENSE.txt, SOURCE.md
vendor/                 third-party code and font, with licenses
tools/                  scripts to rebuild vendor/ and convert meshes (not served to users)
```

## Run locally

```sh
mkdir -p /tmp/site && ln -s "$PWD" /tmp/site/lab
python3 -m http.server 8000 --directory /tmp/site
# open http://localhost:8000/lab/
```

## Adding a robot

1. Check the license allows redistribution. Copy the URDF and meshes into
   `assets/robots/<name>/` with the license and a `SOURCE.md`.
2. Convert meshes to GLB: `cd tools && npm install && node convert-meshes.mjs <stlDir> <outDir>`.
3. Copy `robots/so101/` to `robots/<name>/` and edit the joint text and presets.
4. Add a card to `index.html`.

## License

Site code: MIT (see `LICENSE`). Robot models and vendored libraries keep
their own licenses, listed above and in `vendor/README.md`.
