# Third-party notices — tiny-visualizer.html

The single HTML file embeds the following third-party assets directly (base64),
so the app makes zero network requests at runtime.

## three.js r160 (MIT License)
- https://github.com/mrdoob/three.js
- Includes GLTFLoader and the MeshoptDecoder (meshoptimizer, MIT).
- Bundled inline with esbuild.

## 3D models in the Cyberpunk City world (license stated as CC0 1.0)
Source: mint.gg free 3D model library — https://mint.gg/free-3d-models/collection/cyberpunk-and-futuristic
The site states "CC0: free for commercial use, no credit needed" and no account is
required for GLB downloads. Model metadata indicates AI-assisted generation
(pygltflib); provenance is as stated by the source site.

| Model (embedded name) | Source page |
|---|---|
| cyberpunk-city-block | https://mint.gg/free-3d-models/cyberpunk-city-block |
| cyberpunk-city-building | https://mint.gg/free-3d-models/cyberpunk-city-building |
| futuristic-building | https://mint.gg/free-3d-models/futuristic-building |
| retro-futuristic-hover-car | https://mint.gg/free-3d-models/retro-futuristic-hover-car |
| sci-fi-cargo-crate | https://mint.gg/free-3d-models/sci-fi-cargo-crate |
| sci-fi-computer-terminal | https://mint.gg/free-3d-models/sci-fi-computer-terminal |
| sci-fi-hologram-projector | https://mint.gg/free-3d-models/sci-fi-hologram-projector |
| sci-fi-hover-car | https://mint.gg/free-3d-models/sci-fi-hover-car |
| sci-fi-hover-drone | https://mint.gg/free-3d-models/sci-fi-hover-drone |

Build-time optimization (not shipped as tools): textures downscaled and
re-encoded with Pillow, geometry simplified/compressed with
gltf-transform 4.1.1 (MIT) using meshopt. Original downloads were ~19 MB total;
embedded optimized versions total ~1.9 MB.

All other visuals (worlds 1–7, neon signs, billboards, rain, particles and all
textures) are generated procedurally in code.

## User-provided concept art (embedded JPEG data)
Five cyberpunk concept images supplied by the project owner are embedded and used
as in-world holographic billboards and a distant aerial backdrop in the Cyberpunk
City world (Neon Canyon, Night Market, Chronos Works, Megastructure, aerial vista).
They are art-directed references and textures, not scanned geometry; the districts
themselves are built procedurally and from the CC0 models listed above.
