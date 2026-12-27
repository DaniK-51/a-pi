// Chord's `applying` (a reload of a page host's plugins as its client makes one) for tests that run in a page: its
// package entry (`@danik-51/chord/surfaces`) brings the plugin builder, which only Node has. By the package's link,
// which a copy of A-Pi Roam has too (`copied.ts`, the mutation check's), where the repository's packages are not.

import type { applying as published } from "@danik-51/chord/surfaces";
import { applying as linked } from "../../../node_modules/@danik-51/chord/src/surfaces/reloads.ts";

// SAFETY: one file by two paths, which TypeScript takes for two.
export const applying = linked as unknown as typeof published;
