---
title: Tents & Trees
summary: The Tents & Trees logic puzzle in the browser, with endlessly generated boards, built end to end by directing AI coding agents.
status: live
year: 2026
stack: [JavaScript, HTML, CSS]
links:
  site: https://o-kangal.github.io/tentsAndTrees/
  repo: https://github.com/o-kangal/tentsAndTrees
image:
  src: ../../../assets/projects/tents-and-trees.png
  alt: 'A 10×10 Tents & Trees board, partly solved, with trees, tents and the number of tents per row and column.'
logo: ../../../assets/projects/tents-and-trees-logo.svg
order: 5
---

Every board is generated at runtime and is always solvable, in ten sizes from 6×6 to 15×15 and three difficulty levels. The checker pairs every tree with its own tent through maximum bipartite matching.

The puzzle was the excuse; the point was practice in breaking work into agent-sized tasks, keeping modules coherent and verifying what comes back. Plain ES modules with no dependencies, in English and Turkish.
