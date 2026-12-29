---
title: Linux deep dive 1: boot, systemd, storage and SAN multipath
group: infra
summary: How a RHEL server comes up and how it sees storage. The boot chain from firmware to systemd targets, writing and debugging unit files, journald, LVM from disk to filesystem with a worked online extension, XFS vs ext4, multipath for SAN LUNs, and recovering an unbootable server.
order: 10.1
tags: linux, rhel, boot, uefi, grub2, initramfs, dracut, systemd, unit file, target, journalctl, lvm, pv, vg, lv, lvextend, xfs, ext4, multipath, dm-multipath, wwid, fstab, rescue mode, rd.break
links: linux-rhel, linux-security-patching, linux-database-tuning, linux-performance, san-fibre-channel, storage-fundamentals, netapp-ontap
---

*Part 1 of the [[linux-rhel|Linux chapter]]. Next: [[linux-security-patching|security and patching]].*

I administered production RHEL from 2014 and commissioned the RHEL servers behind the BMC ITSM platform ([[linux-rhel]]). Two areas cause most "the server won't come back" calls: **boot** and **storage**. This page covers both, using Red Hat's documentation.

## 1. The boot chain

```mermaid
flowchart LR
  F[UEFI / BIOS<br/>POST, boot device] --> G[GRUB2<br/>kernel + initramfs]
  G --> K[Kernel<br/>drivers, mount initramfs]
  K --> I["initramfs (dracut)<br/>find root: LVM, multipath, LUKS"]
  I --> S[systemd PID 1<br/>default.target]
  S --> M[multi-user.target<br/>services up]
```

- **GRUB2** config is generated, not hand-edited: change `/etc/default/grub` or use `grubby`, then regenerate.
- The **initramfs** must contain drivers for the root disk (HBA, multipath, LVM). After changing storage drivers or multipath config: `dracut -f`.
- **systemd** starts units in parallel according to dependencies and reaches the default **target** (`multi-user.target` for servers).

## 2. systemd in practice

A unit file for an in-house service:

```ini
# /etc/systemd/system/report-api.service
[Unit]
Description=Report API
After=network-online.target
Wants=network-online.target

[Service]
User=reportapi
ExecStart=/opt/report-api/bin/server --port 8080
Restart=on-failure
RestartSec=5
LimitNOFILE=65536

[Install]
WantedBy=multi-user.target
```

```bash
systemctl daemon-reload && systemctl enable --now report-api
systemctl status report-api           # state, last log lines
journalctl -u report-api --since "1 hour ago"
systemctl list-units --failed         # what failed at boot
systemd-analyze blame                 # slowest units at boot
```

Make the journal persistent (`/var/log/journal`) so logs survive a reboot, which is exactly when you need them. Ship them centrally too ([[splunk-observability]]).

## 3. LVM: from disk to filesystem

```mermaid
flowchart LR
  D1["/dev/mapper/mpatha"] --> PV1[PV]
  D2["/dev/mapper/mpathb"] --> PV2[PV]
  PV1 & PV2 --> VG[VG: vg_app]
  VG --> LV1[LV: lv_data] --> FS1[XFS /app/data]
  VG --> LV2[LV: lv_logs] --> FS2[XFS /app/logs]
```

**Worked example: grow `/app/data` online after the storage team grew the LUN** (typical practice):

```bash
# 1. rescan the device so Linux sees the new LUN size
echo 1 > /sys/block/sdc/device/rescan          # for each path, or: rescan-scsi-bus.sh -s
multipathd resize map mpatha                    # if multipath
# 2. grow the physical volume, then the logical volume and filesystem in one step
pvresize /dev/mapper/mpatha
lvextend -r -L +200G /dev/vg_app/lv_data        # -r resizes the filesystem too
df -h /app/data
```

Points to remember: **XFS can grow but cannot shrink**; ext4 can shrink only offline. LVM **snapshots** are useful before risky changes but slow writes while they exist and fill up; remove them soon. Use filesystem **UUIDs** or LVM paths in `/etc/fstab`, never `/dev/sdX` names, which can change between boots.

## 4. Multipath for SAN LUNs

A SAN LUN seen through two HBAs and two fabrics appears as several `/dev/sdX` devices. **dm-multipath** combines them into one device identified by its **WWID**, providing failover and load balancing ([[san-fibre-channel]]).

```bash
mpathconf --enable --with_multipathd y
multipath -ll        # each LUN with its paths and states (active ready / failed faulty)
```

Use the storage vendor's recommended settings (for NetApp ONTAP, the Host Utilities guidance; ALUA path priorities so I/O prefers optimised paths) ([[netapp-ontap]]). Always test by disabling one path or fabric before go-live: a "redundant" setup that was never tested often isn't.

## 5. Recovering an unbootable server

| Symptom | Likely cause | Recovery |
|---|---|---|
| Drops to emergency shell | Bad `/etc/fstab` entry (missing disk) | Fix fstab; add `nofail` for non-essential mounts |
| Kernel panic, can't find root | initramfs missing driver after update | Boot the previous kernel from GRUB; `dracut -f` |
| Forgotten root password | — | `rd.break` at GRUB, `mount -o remount,rw /sysroot`, `chroot`, reset, `touch /.autorelabel` (SELinux) |
| Boot stuck on a service | Unit waiting on network/storage | `systemd.unit=rescue.target`; fix or mask the unit |

::: remember Boot order: "Firmware Gets Kernel Into Systemd"
**F**irmware → **G**RUB → **K**ernel → **I**nitramfs → **S**ystemd. When it fails, ask which stage you reached.
:::

```flashcards
Command to rebuild the initramfs? | dracut -f.
Default target for servers? | multi-user.target.
List units that failed at boot? | systemctl list-units --failed.
Grow an LV and its filesystem in one command? | lvextend -r -L +SIZE /dev/vg/lv.
Can XFS shrink? | No, only grow.
What identifies a multipath device? | Its WWID.
Show multipath paths and states? | multipath -ll.
Why use UUIDs in fstab? | /dev/sdX names can change between boots.
Option so a missing non-essential disk doesn't stop boot? | nofail in fstab.
```

## References

- Red Hat, *RHEL 9: Configuring basic system settings* (systemd, journald): [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/configuring_basic_system_settings/index)
- Red Hat, *RHEL 9: Configuring and managing logical volumes*: [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/configuring_and_managing_logical_volumes/index)
- Red Hat, *RHEL 9: Configuring device mapper multipath*: [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/configuring_device_mapper_multipath/index)
- Red Hat, *RHEL 9: Managing file systems*: [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/managing_file_systems/index)
- freedesktop.org, *systemd.service* manual: [freedesktop.org](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html)
