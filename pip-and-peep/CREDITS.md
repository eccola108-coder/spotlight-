# Pip & Peep · provenance

- **Visual reference** — the requester supplied a picture of a plush sprout with a green satchel and a yellow duck. The original illustrator, studio and rights holder were not identified. The reference image is not distributed in this repository.
- **New 3D work** — the character models, skeletons, expressions, grooming, material recipes, action choreography, set, lighting, and viewer were built procedurally for this request with OpenAI Codex. Working names are Pip (sprout) and Peep (duckling). No third-party character mesh, motion capture, presentation, HDRI, image texture or sound file is embedded.
- **Tools** — [Blender 4.3.2](https://www.blender.org/) with Cycles and its glTF 2.0 exporter. Preview cleanup uses [Open Image Denoise](https://www.openimagedenoise.org/) via the oidn Python package.
- **Viewer** — [Three.js r174](https://threejs.org/) with GLTFLoader and OrbitControls, bundled with esbuild 0.25.0. The Three.js MIT notice is in [viewer/THREE-LICENSE.txt](viewer/THREE-LICENSE.txt) and the portable HTML file.

Keep this record with downstream projects. The character reference has no documented license here. Confirm permissions with its rights holder before distribution or commercial use. No attribution to an unknown artist or blanket rights grant is implied.

- **Encoding** — [FFmpeg](https://ffmpeg.org/) produced the MP4 and animated WebP previews.
