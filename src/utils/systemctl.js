import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/**
 * Run a systemctl command. Requires the bot process to have passwordless sudo
 * access for the specific commands (see README for sudoers configuration).
 *
 * @param {'start'|'stop'|'restart'|'status'} action
 * @param {string} service
 * @returns {Promise<{ stdout: string, stderr: string }>}
 */
export async function systemctl(action, service) {
  const allowed = ['start', 'stop', 'restart', 'status', 'is-active'];
  if (!allowed.includes(action)) throw new Error(`Disallowed action: ${action}`);

  // Basic sanity check on service name to prevent injection
  if (!/^[\w.-]+$/.test(service)) throw new Error(`Invalid service name: ${service}`);

  const { stdout, stderr } = await execAsync(`sudo systemctl ${action} ${service}`);
  return { stdout: stdout.trim(), stderr: stderr.trim() };
}

/**
 * Returns true if the service is currently active.
 */
export async function isServiceActive(service) {
  try {
    const { stdout } = await execAsync(`systemctl is-active ${service}`);
    return stdout.trim() === 'active';
  } catch {
    return false;
  }
}
