// Lets Node import the game's browser modules for content checks: "three" resolves to the vendored copy.
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const THREE_URL = pathToFileURL(path.resolve(path.dirname(new URL(import.meta.url).pathname), '../public/vendor/three.module.min.js')).href;
export async function resolve(spec, ctx, next) { if (spec === 'three') return { url: THREE_URL, shortCircuit: true }; return next(spec, ctx); }
