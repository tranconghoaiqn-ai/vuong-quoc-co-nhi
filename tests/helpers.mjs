import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
export const APP = fileURLToPath(new URL("../app/", import.meta.url));
const require = createRequire(import.meta.url);
export const Chess = require(APP + "js/core/chess.js");
export const LANDS = require(APP + "js/core/levels.js");
export const BOTS = globalThis.BOTS;
export const ProfileIO = require(APP + "js/core/profile-io.js");
export const VoiceLines = require(APP + "js/core/voice-lines.js");
