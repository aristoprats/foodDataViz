# foodDataViz

A personal dashboard of restaurants, bars and other food spots. Saving a place is as easy as pinning it in Google Maps: share it from Maps on your phone. Searching is far more flexible than a Maps list: filter by place type, tags, vibe, area and rating on a map and in a table, and see stats about the whole list. Friends can view any filtered list through a shareable link, and invited co-editors may be added after the first version.

This is a non-commercial learning project, exploring how far AI agents can take full-code development.

**Status:** requirements defined; implementation starts with Phase 0.

## Run it

First follow [laptop setup](docs/guides/laptop-setup.md) parts 1 and 2 (Node.js). Then, in this folder:

```
npm ci
npm run dev        # the site, at the address Vite prints
npm run regression # all checks; read the summary lines
```

## Docs

- [Product requirements (PRD)](docs/PRD.md)
- [Architecture](docs/architecture.md) and [decision notes](docs/decisions/)
- [How it's built](docs/development-process.md) and [testing](docs/testing.md)
- [Phase plans](docs/plans/)
- [Laptop setup: Node.js and Python](docs/guides/laptop-setup.md)
- [Repository file structure](docs/file-structure.md)
