# Flux Knot

A procedural motion generator. Braided light strands travel along a curved spine, pinch through a knot, and fan out on the far side. The midpoint of the knot is the accelerator: every particle reaches maximum speed exactly there, so the field compresses on approach and stretches into long streaks on the way out.

**Live:** https://natochi.cv/tools/flux-knot/

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build          # outputs to dist/
npm run verify:final   # typecheck, tests, build, browser tests
```

Built with React, Vite and TypeScript. See `specs/` for the product spec.

## License

See [LICENSE.md](LICENSE.md).
