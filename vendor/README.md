# Vendored libraries

Everything here is a third-party file, copied or built from a pinned version.
Nothing is loaded from a CDN, so the site makes no requests to other domains.

| File | What | Version | License |
| --- | --- | --- | --- |
| `lab-vendor.min.js` | three.js core (only the parts the site uses), OrbitControls, GLTFLoader | three 0.187.0 (r187) | MIT, `licenses/three.js-MIT.txt` |
| (same bundle) | meshoptimizer decoder (from three.js `examples/jsm/libs`) | meshoptimizer 1.1 | MIT, `licenses/meshoptimizer-MIT.txt` |
| (same bundle) | urdf-loader by Garrett Johnson | 0.13.1 | Apache-2.0, `licenses/urdf-loader-Apache-2.0.txt` |
| `inter/*.woff2` | Inter variable font, latin and latin-ext, from @fontsource-variable/inter | 5.3.1 | SIL OFL 1.1, `licenses/inter-OFL-1.1.txt` |

urdf-loader notice, from its README: "Copyright © 2020 California Institute of
Technology. ALL RIGHTS RESERVED. United States Government Sponsorship
Acknowledged." Source: https://github.com/gkjohnson/urdf-loaders

The meshoptimizer notice comes from the header of `meshopt_decoder.module.js`:
"This file is part of meshoptimizer library and is distributed under the terms
of MIT License. Copyright (C) 2016-2026, by Arseny Kapoulkine."

## Why one bundle

three.js r187 on npm has no minified build, and the unminified core is 2.1 MB.
`lab-vendor.min.js` is the same code, unchanged, bundled and minified with
esbuild into one ES module. A banner at the top names every component and its
license.

To keep the download small, `tools/vendor-entry.js` exports only the three.js
classes the site imports, so the minifier leaves the rest out. urdf-loader
imports the STL and Collada loaders, but the site gives it its own GLB loader,
so `tools/build-vendor.mjs` puts small stubs in their place. The bundle went
from 912 KB (about 236 KB gzipped) to 719 KB (about 184 KB gzipped). If a page
needs a three.js class that is not exported yet, add its name to the entry
file and rebuild.

## Rebuild

```sh
cd tools
npm install
npm run vendor
```

The entry file is `tools/vendor-entry.js`.
