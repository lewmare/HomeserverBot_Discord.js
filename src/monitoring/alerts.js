import si from 'systeminformation';
import { status as mcStatus } from 'minecraft-server-util';
import Docker from 'dockerode';
import { baseEmbed, progressBar, COLORS } from '../utils/embeds.js';

const docker = new Docker({ socketPath: '/var/run/docker.sock' });

// ── Configurable thresholds ────────────────────────────────────────────────────
const CPU_THRESHOLD  = parseInt(process.env.CPU_THRESHOLD  ?? '90', 10);
const RAM_THRESHOLD  = parseInt(process.env.RAM_THRESHOLD  ?? '90', 10);
const DISK_THRESHOLD = parseInt(process.env.DISK_THRESHOLD ?? '90', 10);
const INTERVAL       = parseInt(process.env.MONITOR_INTERVAL ?? '300000', 10);

// ── Previous state for edge-detection ─────────────────────────────────────────
// We only alert on the TRANSITION from OK → ALERT to avoid spamming.
const state = {
  cpuAlert:    false,
  ramAlert:    false,
  diskAlert:   false,
  mcOffline:   false,
  dockerDown:  false,
};

/**
 * Send a rich embed to the configured alert channel.
 */
async function sendAlert(client, embed) {
  const channelId = process.env.ALERT_CHANNEL_ID;
  if (!channelId) {
    console.warn('⚠️  ALERT_CHANNEL_ID not set — skipping alert.');
    return;
  }
  try {
    const channel = await client.channels.fetch(channelId);
    if (channel?.isTextBased()) await channel.send({ embeds: [embed] });
  } catch (err) {
    console.error('Failed to send alert:', err.message);
  }
}

/**
 * Check hardware metrics.
 */
async function checkHardware(client) {
  const [load, mem, disk] = await Promise.all([
    si.currentLoad(),
    si.mem(),
    si.fsSize(),
  ]);

  const cpu  = load.currentLoad;
  const ram  = (mem.used / mem.total) * 100;
  const root = disk.find(d => d.mount === '/') ?? disk[0];
  const diskPct = root?.use ?? 0;

  // ── CPU ─────────────────────────────────────────────────────────────────
  if (cpu >= CPU_THRESHOLD && !state.cpuAlert) {
    state.cpuAlert = true;
    await sendAlert(client,
      baseEmbed(COLORS.error)
        .setTitle('🚨  HIGH CPU USAGE ALERT')
        .addFields({ name: 'Current Usage', value: progressBar(cpu) })
        .setDescription(`CPU usage has exceeded the **${CPU_THRESHOLD}%** threshold.`),
    );
  } else if (cpu < CPU_THRESHOLD) {
    state.cpuAlert = false;
  }

  // ── RAM ─────────────────────────────────────────────────────────────────
  if (ram >= RAM_THRESHOLD && !state.ramAlert) {
    state.ramAlert = true;
    await sendAlert(client,
      baseEmbed(COLORS.error)
        .setTitle('🚨  HIGH MEMORY USAGE ALERT')
        .addFields({ name: 'Current Usage', value: progressBar(ram) })
        .setDescription(`RAM usage has exceeded the **${RAM_THRESHOLD}%** threshold.`),
    );
  } else if (ram < RAM_THRESHOLD) {
    state.ramAlert = false;
  }

  // ── Disk ─────────────────────────────────────────────────────────────────
  if (diskPct >= DISK_THRESHOLD && !state.diskAlert) {
    state.diskAlert = true;
    await sendAlert(client,
      baseEmbed(COLORS.error)
        .setTitle('🚨  LOW DISK SPACE ALERT')
        .addFields({ name: 'Disk Usage ( / )', value: progressBar(diskPct) })
        .setDescription(`Disk usage has exceeded the **${DISK_THRESHOLD}%** threshold.`),
    );
  } else if (diskPct < DISK_THRESHOLD) {
    state.diskAlert = false;
  }
}

/**
 * Check Minecraft server reachability.
 */
async function checkMinecraft(client) {
  const host = process.env.MC_HOST ?? 'localhost';
  const port = parseInt(process.env.MC_PORT ?? '25565', 10);

  try {
    await mcStatus(host, port, { timeout: 5000 });
    if (state.mcOffline) {
      // Recovered — send a recovery notice
      state.mcOffline = false;
      await sendAlert(client,
        baseEmbed(COLORS.success)
          .setTitle('✅  Minecraft Server Back Online')
          .setDescription(`The Minecraft server at \`${host}:${port}\` is reachable again.`),
      );
    }
  } catch {
    if (!state.mcOffline) {
      state.mcOffline = true;
      await sendAlert(client,
        baseEmbed(COLORS.error)
          .setTitle('🚨  MINECRAFT SERVER OFFLINE')
          .setDescription(`Cannot reach the Minecraft server at \`${host}:${port}\`.`),
      );
    }
  }
}

/**
 * Check Docker daemon.
 */
async function checkDocker(client) {
  try {
    await docker.ping();
    if (state.dockerDown) {
      state.dockerDown = false;
      await sendAlert(client,
        baseEmbed(COLORS.success)
          .setTitle('✅  Docker Daemon Recovered')
          .setDescription('The Docker daemon is back online.'),
      );
    }
  } catch {
    if (!state.dockerDown) {
      state.dockerDown = true;
      await sendAlert(client,
        baseEmbed(COLORS.error)
          .setTitle('🚨  DOCKER DAEMON DOWN')
          .setDescription('Cannot reach the Docker daemon. Containers may be affected.'),
      );
    }
  }
}

/**
 * Run a full monitoring sweep.
 */
async function runChecks(client) {
  try {
    await Promise.allSettled([
      checkHardware(client),
      checkMinecraft(client),
      checkDocker(client),
    ]);
  } catch (err) {
    console.error('Monitoring sweep error:', err);
  }
}

/**
 * Start the monitoring loop. Called once after the client is ready.
 */
export function startMonitoring(client) {
  console.log(`📡  Monitoring started (interval: ${INTERVAL / 1000}s)`);
  console.log(`    Thresholds — CPU: ${CPU_THRESHOLD}%  RAM: ${RAM_THRESHOLD}%  Disk: ${DISK_THRESHOLD}%`);

  // Run immediately, then on a schedule
  runChecks(client);
  setInterval(() => runChecks(client), INTERVAL);
}
