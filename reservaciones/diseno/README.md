# diseno/: the redesign's reference frames and the checks against them

The approved look of the Pulso redesign lives on a Design canvas (https://claude.ai/artifact/P6pDRQcdcKEMKS2Z4SBCti, page
"Híbrido"). This folder freezes it as files and holds the tools that compare the live app with it. Nothing here is served
or bundled: the Worker ships `src/` and `public/` only. The rollout plan and its status are in
https://claude.ai/artifact/J9wwXHd1NDUr44UMR4ZhZb.

## ref/: what the app has to look like

32 frames, one standalone HTML page each, as approved on 15 Dec 2026. `marcos.json` lists them: frame, width (390 phone,
1440 computer), section, canvas title, and `sustituido_por` where a newer frame replaced an older one (Meses, the personal
list). When they were saved, each of the 30 frames built by `kit/build.mjs` was compared with its canvas artboard: same
height, no pixel different.

Do not edit a reference by hand. A reference changes only when the canvas changes and Eric approves it; then it is
rebuilt from `kit/` and saved again.

## kit/: what drew the frames

Template functions that return HTML strings (`src/`, `u/`) and the sample they are fed (`datos-sabado.mjs`, `u/r-datos.mjs`,
and the samples inside `src/mz-*.mjs`). Every guest and client in the sample is invented; the staff names are the real team.

    npm ci
    node build.mjs <module> [...]                              # writes out/<frame>.html; cierre.json maps frame -> module
    node u/build.mjs r-tel:ficha:beige r-tel:resumen:beige     # the two phone sheets

A clean copy rebuilds all 32 references byte for byte. The live screens are ported from these functions and their styles,
not redrawn: that is what keeps the app faithful. `canvas.mjs`, `shoot.mjs`, `mide-h.mjs` and `audita-z.mjs` are the
scripts used while drawing; they expect the kit at /tmp/mock and the canvas project at /home/claude/pulso-canvas/project.
`NOTAS.md` is the working log of the mock-up rounds.

## comparar/: is a live screen the same as its frame?

    npm ci
    npm run prueba                                             # the self-test, run it before trusting a result
    node compara.mjs ../ref/<frame>.html <live page or url> <width> [diff.png]

`compara.mjs` compares three ways: every visible string; the place, size, type and paint of every element (1 px of
tolerance on place and size, none on the rest); and every pixel. Elements are paired by what they say, so wrappers the
app adds do not matter. `prueba.mjs` compares four frames with themselves (everything must match) and with copies
spoiled four ways (a changed word, a block moved 2 px, a colour one step off, type half a pixel smaller); each fault
must be caught. `comparar({ antes })` takes a hook that runs on the live page before it loads: the place to answer
`/api/*` with the sample and to set the clock to the sample day (19 Dec 2026, 13:40).
