// Node 24's `node --test scripts/` resolves a directory argument as a module
// (scripts/index.js) instead of globbing it. This entry point makes that literal
// command run every test file in this directory.
import './check-no-notify.test.mjs';
import './upstream-sync.test.mjs';
import './build-sim.test.mjs';
// Plan 022, unit ER0: the two Evolution Readiness tests (was: the three imports above only).
import './er-incarnations.test.mjs';
import './er-retained.test.mjs';
// Plan 022, unit ER5: the chrome's files and the sheet maker (was: the five imports above only).
import './er-chrome.test.mjs';
import './er-sheets.test.mjs';
// Plan 022, unit ER6: the redrawn art and what the bundle holds (was: the seven imports above only).
import './er-art.test.mjs';
import './er-bundle.test.mjs';
