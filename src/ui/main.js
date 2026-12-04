// UI entry point. Consumes src/core via a small event API.
import { CORE_VERSION } from '../core/index.js';

const hud = document.getElementById('hud');
if (hud) hud.textContent = `PulseMaze core v${CORE_VERSION} — scaffold ready`;
