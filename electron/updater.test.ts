import { describe, expect, it, vi } from 'vitest';
import { checkDue, updateMode } from './updater';

vi.mock('electron', () => ({ Notification: class {}, powerMonitor: { on: () => {} }, shell: {} }));
vi.mock('electron-updater', () => ({ autoUpdater: {} }));


const H = 60 * 60 * 1000;

describe('checkDue', () => {
  it('checks at once when it never has', () => {
    expect(checkDue(1000, 0, 'tick')).toBe(true);
  });
  it('a tick checks after 6 h of clock time, sleep included', () => {
    expect(checkDue(5 * H, 1, 'tick')).toBe(false);
    expect(checkDue(6 * H + 1, 1, 'tick')).toBe(true);
  });
  it('a failed check is tried again after 15 min, whatever woke it', () => {
    expect(checkDue(10 * 60 * 1000, 1, 'tick', true)).toBe(false);
    expect(checkDue(15 * 60 * 1000 + 1, 1, 'tick', true)).toBe(true);
    expect(checkDue(15 * 60 * 1000 + 1, 1, 'wake', true)).toBe(true);
  });
  it('a wake checks after an hour, not on every lid open', () => {
    expect(checkDue(30 * 60 * 1000, 1, 'wake')).toBe(false);
    expect(checkDue(H + 1, 1, 'wake')).toBe(true);
  });
});

describe('updateMode', () => {
  it('installs on Windows, notifies on macOS', () => {
    expect(updateMode('win32')).toBe('install');
    expect(updateMode('darwin')).toBe('notify');
  });
});
