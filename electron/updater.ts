// Update check (T27, T20): electron-updater against the GitHub releases in electron-builder.yml → publish.
// - macOS: builds are unsigned and Squirrel.Mac refuses an unsigned update, so this only checks and notifies;
//   clicking the notification opens the release page.
// - Windows: the NSIS updater installs unsigned builds too (it checks the signature only when `publisherName` is set,
//   and always checks latest.yml's sha512), so it downloads in the background, installs on quit, and the
//   notification offers "restart now". The download carries no Mark-of-the-Web, so SmartScreen doesn't step in.
// Packaged app only; never in dev, smoke or capture.
import { Notification, powerMonitor, shell } from 'electron';
import { autoUpdater } from 'electron-updater';
import type { Translate } from '../src/shared/i18n/dictionary';

const RELEASES = 'https://github.com/kwangyoulsagong/aquila-agents/releases';
const EVERY_MS = 6 * 60 * 60 * 1000;
/** A wake from sleep checks when the last check is at least this old (a lid opened every few minutes stays quiet). */
const ON_WAKE_MS = 60 * 60 * 1000;
/** How often the clock is looked at: cheap (no request unless a check is due). Also the retry after a failed check. */
const TICK_MS = 15 * 60 * 1000;
/** Right after a wake the network is often still coming up: wait before asking GitHub. */
const WAKE_DELAY_MS = 30 * 1000;

/**
 * Whether to check now. Measured on the wall clock, not by a 6 h timer: timers stop while the Mac sleeps, so an app
 * left open for days drifted hours behind a release. A wake checks sooner (after an hour), a tick after 6 h. A
 * failed check (offline, rate-limited) doesn't count as done: it is tried again on the next tick.
 */
export function checkDue(now: number, last: number, reason: 'tick' | 'wake', failed = false): boolean {
  if (!last) return true;
  if (failed) return now - last >= TICK_MS;
  return now - last >= (reason === 'wake' ? ON_WAKE_MS : EVERY_MS);
}

/** Release page of a version (`v` tag, as electron-builder publishes it). */
export const releaseUrl = (version: string): string => `${RELEASES}/tag/v${version}`;

/** `install` where the updater can install our (unsigned) builds itself, else `notify` (open the release page). */
export const updateMode = (os: NodeJS.Platform): 'install' | 'notify' =>
  os === 'win32' ? 'install' : 'notify';

/** Starts checking: now, after a wake from sleep, and every 6 h of clock time. `t` is read per notification. */
export function startUpdater(t: () => Translate): void {
  const install = updateMode(process.platform) === 'install';
  autoUpdater.autoDownload = install;
  autoUpdater.autoInstallOnAppQuit = install;
  autoUpdater.logger = null;
  const notified = new Set<string>();
  const notify = (key: string, title: string, body: string, onClick: () => void) => {
    if (notified.has(key) || !Notification.isSupported()) return;
    notified.add(key);
    const n = new Notification({ title, body });
    n.on('click', onClick);
    n.show();
  };
  if (install) {
    autoUpdater.on('update-downloaded', (info: { version: string }) => {
      const tr = t();
      notify(
        `ready:${info.version}`,
        tr('update.title', { version: info.version }),
        tr('update.ready'),
        () => {
          autoUpdater.quitAndInstall(true, true);
        },
      );
    });
  } else {
    autoUpdater.on('update-available', (info: { version: string }) => {
      const tr = t();
      notify(info.version, tr('update.title', { version: info.version }), tr('update.body'), () => {
        void shell.openExternal(releaseUrl(info.version));
      });
    });
  }
  // Offline, no release yet, rate-limited: try again next time, quietly.
  autoUpdater.on('error', () => {});
  let last = 0;
  let failed = false;
  const check = (reason: 'tick' | 'wake') => {
    if (!checkDue(Date.now(), last, reason, failed)) return;
    last = Date.now();
    failed = false;
    autoUpdater.checkForUpdates().catch(() => {
      failed = true;
    });
  };
  check('tick');
  setInterval(() => check('tick'), TICK_MS).unref();
  powerMonitor.on('resume', () => setTimeout(() => check('wake'), WAKE_DELAY_MS).unref());
}
