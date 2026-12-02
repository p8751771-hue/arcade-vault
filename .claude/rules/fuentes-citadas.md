---
paths:
  - "lib/history.ts"
  - "lib/magnet.ts"
  - "components/history/**"
  - "components/magnet/magnet-dialog.tsx"
  - "app/(site)/historia/**"
---

# Cited texts (Historia and the magnet dialog)

- Texts are Spanish **paraphrases**, never copies: no 8 consecutive words in common with the downloaded source text (check it with a script). Every Historia milestone cites ≥ 2 sources.
- Sources must be reachable by automated clients. Rejected for 403/404: Britannica, the MIT Press Reader and `worldvideogamehalloffame.org` (the Hall of Fame pages live at `museumofplay.org/games/<slug>/`). Smithsonian Magazine blocks `HEAD` but answers `GET`.
- APA 7: `formatApaCitation` / `formatApaReference` add the letter suffix (`2021a`, `s.f.-b`) when an author has several works in the same year; they take an optional `pool` (default: the Historia sources) that decides it. The magnet passes `SORTED_MAGNET_SOURCES`; in-text citations are sorted alphabetically. `SORTED_SOURCES` ignores a leading "The".
- Organization authors must not contain commas (the citation helper would cut them as "Surname, N.").
- `MILESTONES` `creators` are verified in the sources (empty in 1982).
- `public/historia/estilo-*.png`: 1280×900, Next dev indicator hidden, quantized to 256 colors (≤ 400 KB).
