import os from 'os';

import si from 'systeminformation';

export type SystemInfo = {
  distro: string;
  cpuCores: number;
  cpuUsage: string;
  arch: string;
  memUsedGb: string;
  memAvailableGb: string;
  memTotalGb: string;
  memUsage: string;
  diskUsedGb: string;
  diskTotalGb: string;
  diskUsage: string;
};

function toGb(bytes: number) {
  return (bytes / 1024 ** 3).toFixed(2);
}

export async function getSystemInfo(): Promise<SystemInfo> {
  const [osInfo, cpu, load, mem, disks] = await Promise.all([
    si.osInfo(),
    si.cpu(),
    si.currentLoad(),
    si.mem(),
    si.fsSize(),
  ]);

  const disk = disks.find((d) => d.mount === '/' || d.mount === 'C:') ?? disks[0];
  const diskUsed = disk?.used ?? 0;
  const diskTotal = disk?.size ?? 0;

  // Match `free -h`: use active app memory, not raw `mem.used` (includes cache).
  const memUsedBytes = mem.active > 0 ? mem.active : mem.total - mem.available;
  const memUsagePct = mem.total ? (memUsedBytes / mem.total) * 100 : 0;

  return {
    distro: osInfo.distro || `${osInfo.platform} ${osInfo.release}`.trim(),
    cpuCores: cpu.physicalCores || cpu.cores || os.cpus().length,
    cpuUsage: load.currentLoad.toFixed(1),
    arch: osInfo.arch || os.arch(),
    memUsedGb: toGb(memUsedBytes),
    memAvailableGb: toGb(mem.available),
    memTotalGb: toGb(mem.total),
    memUsage: memUsagePct.toFixed(1),
    diskUsedGb: toGb(diskUsed),
    diskTotalGb: toGb(diskTotal),
    diskUsage: diskTotal ? ((diskUsed / diskTotal) * 100).toFixed(1) : '0.0',
  };
}
