# Team Pulse

Savvy Signature’s virtual office TV dashboard. The React, Vite and Tailwind app scales a fixed 1920 × 1080 stage to fit the display.

## Run locally

Use Node.js 20.19+ on the Node 20 release line or Node.js 22.12+.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Use the fullscreen button for the TV view. Select a desk to open its member card and try a different status. Demo changes reset when you reload the page.

The dashboard uses fictional team data from [src/demo.json](src/demo.json). [useTeamPulse](src/useTeamPulse.js) is the single entry point for replacing the demo source with Supabase Realtime. Deadline examples start from the day the demo loads. The clock and countdowns use India Standard Time. Current temperature for Gurugram comes from [Open-Meteo](https://open-meteo.com/en/docs).

The office runs in WebGL with React Three Fiber, Drei, bundled Blender GLBs and PBR textures. The first character pass shows Arjun as a skinned and animated 3D model. Select Arjun’s desk or roster button to try his states. The other team members remain available in the dashboard and demo controls. The [office layout](src/scene/layout.ts) defines room and interaction anchors. See the [3D pilot comparison](docs/environment/README.md#live-3d-pilot) and [asset register](ASSETS.md). See [NOTES.md](NOTES.md) for the portal source inspection and integration assumptions. The preview needs a browser with WebGL.

See [the scope notes](docs/implementation-scope.md) for live integration and kiosk requirements still to resolve.

## Git workflow

- Use the repository-local Rajan Puri Git identity linked to `rajan-puri`.
- Commit each substantial, coherent change with a descriptive message and push it to GitHub.
- Keep completed changes on `main`; merge any feature branches into `main` without discarding individual commits.
- Keep credentials, environment files, private team data and generated output out of Git.
- Run automated tests, lint, typechecks, builds or other testing workflows only when explicitly requested.
