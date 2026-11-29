/**
 * App version shown in the shell Menu. Read from package.json at build time,
 * which the Release version workflow bumps after every merge to main, so
 * there is no second copy to keep in sync. Never edit the version by hand in
 * a pull request; add a changelog.d note instead (changelog.d/README.md).
 */
import { version } from '../package.json';

export const APP_VERSION: string = version;
