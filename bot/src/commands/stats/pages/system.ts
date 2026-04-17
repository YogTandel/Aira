import os from 'os';
import process from 'process';
import si from 'systeminformation';

function mb(bytes: number) {
  return (bytes / 1024 / 1024).toFixed(0);
}

function gb(bytes: number) {
  return (bytes / 1024 / 1024 / 1024).toFixed(1);
}

function uptimeFormat(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${h}h ${m}m`;
}

export async function getSystemPage() {
  const [cpu, mem, disk, net] = await Promise.all([
    si.currentLoad(),
    si.mem(),
    si.fsSize(),
    si.networkStats(),
  ]);

  const processMem = process.memoryUsage();

  const totalDisk = disk[0]?.size || 0;
  const usedDisk = disk[0]?.used || 0;

  return [
    `**- System Resources**`,
    `> **RAM**: \`${mb(mem.used)}/${mb(mem.total)} MB\` \`(${((mem.used / mem.total) * 100).toFixed(1)}%)\``,
    `> **CPU**: \`${cpu.currentLoad.toFixed(1)}% used\``,
    `> **Cores**: \`${cpu.cpus.length}\``,
    `> **Disk**: \`${gb(usedDisk)}/${gb(totalDisk)} GB\``,
    `> **Network**: \`${(net[0]?.rx_sec / 1024 / 1024).toFixed(1)} MB/s ↓ | ${(net[0]?.tx_sec / 1024 / 1024).toFixed(1)} MB/s ↑\``,

    ``,
    `**- Bot Process**`,
    `> **Heap Used**: \`${mb(processMem.heapUsed)} MB\``,
    `> **RSS Memory**: \`${mb(processMem.rss)} MB\``,
    `> **Uptime**: \`${uptimeFormat(process.uptime())}\``,
    `> **Node**: \`${process.version}\``,
    `> **Platform**: \`${os.platform()} ${os.release()}\``,
  ].join('\n');
}
