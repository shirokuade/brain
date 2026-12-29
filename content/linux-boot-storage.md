---
title: Linux deep dive 1: boot, systemd, storage and SAN multipath
group: infra
summary: What happens between the power button and the login, how a unit file works, how to grow a disk while people use it, how two paths become one disk, and how to rescue a server that does not start.
order: 10.1
tags: linux, rhel, boot, uefi, grub2, initramfs, dracut, systemd, unit file, target, journalctl, lvm, pv, vg, lv, lvextend, xfs, ext4, multipath, dm-multipath, wwid, fstab, rescue mode, rd.break
links: linux-rhel, linux-security-patching, linux-database-tuning, linux-performance, san-fibre-channel, storage-fundamentals, netapp-ontap
---

*Part 1 of the [[linux-rhel|Linux chapter]]. Next: [[linux-security-patching|security and patching]].*

I administered production Red Hat servers and commissioned the RHEL servers behind a service-management project ([[linux-rhel]]). Two moments make every Linux administrator nervous: a restart, and a change to storage. Both become calm if you know the order of events.



## 1. From the power button to the login

```mermaid
flowchart LR
  F[Firmware<br/>finds a disk] --> G[GRUB<br/>loads a kernel]
  G --> K[Kernel<br/>starts]
  K --> I[Initramfs<br/>finds the real disk]
  I --> S[systemd<br/>starts services]
  S --> L[Login]
```

The least known part is the **initramfs**: a small file system in memory with only the drivers needed to reach the real disk. The kernel cannot read a disk behind Fibre Channel and LVM without them. After a change of storage drivers or multipath settings, it must be rebuilt with `dracut -f`. If you forget, the server runs well for months, and fails at the next restart.

::: remember Which stage did I reach?
**Firmware, GRUB, kernel, initramfs, systemd.** The last message on the screen tells you the stage, and the stage tells you where to look. A server that shows a service name has working disks.
:::

## 2. systemd: describe a service

```ini
# /etc/systemd/system/report-api.service
[Unit]
Description=Report API
Wants=network-online.target
After=network-online.target
RequiresMountsFor=/app/data

[Service]
User=reportapi
ExecStart=/opt/report-api/bin/server --port 8080
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Three lines cause most mistakes:

- **`After` is an order and not a requirement.** It says "if both start, me second". `Wants` or `Requires` makes the other one start.
- **`RequiresMountsFor`** prevents a well-known accident. Without it, the program starts before its disk is mounted, and writes into the empty directory on the system disk. Later the mount hides these files, and people say that data has disappeared.
- **`Restart=on-failure`** repairs the symptom. Monitor the number of restarts, or a program that dies every hour looks healthy.

```bash
systemctl daemon-reload && systemctl enable --now report-api
systemctl --failed
journalctl -u report-api -b -1        # what did it say BEFORE the last restart?
```

The option `-b -1` needs a persistent journal. Create `/var/log/journal`, because otherwise the log of a crash disappears with the crash. Also send logs to a central system ([[splunk-observability]]).

## 3. Grow a disk while people work

LVM places a flexible layer between disks and file systems: **physical volumes** form a **volume group**, from which **logical volumes** are cut.

The storage team has enlarged the disk of `/app/data` by 200 GB. Now the news must travel upwards through every layer:

```bash
multipath -ll mpatha                              # note all paths, e.g. sdc sdd sde sdf
for d in sdc sdd sde sdf; do
  echo 1 > /sys/block/$d/device/rescan            # 1. every path learns the size
done
multipathd resize map mpatha                      # 2. the combined disk
pvresize /dev/mapper/mpatha                       # 3. LVM
lvextend -r -L +200G /dev/vg_app/lv_data          # 4. volume, and with -r the file system
df -h /app/data
```

The usual mistake is to rescan only one path. Then step 2 refuses, because the paths report different sizes.

**What you cannot undo:** XFS, the standard on RHEL, grows and does not shrink. So extend in moderate steps. Fifty GB that you add next month cost one command. A terabyte given away needs a migration to come back.

**Snapshots** of a logical volume are practical before a change. They need space for every changed block. When it is full, the snapshot is invalid. Treat them as something for one night. They are not a backup.

## 4. Two paths, one disk

A disk in a storage network is reached over two cards and two switches. Linux sees four disks, and they are the same one. If you mounted two of them, you would destroy the data. **Multipath** recognises the common identity number (**WWID**) and creates one device.

```bash
mpathconf --enable --with_multipathd y
multipath -ll
```

Read the output with one question: *how many paths should there be, and how many are active?* A system with 2 of 4 paths works well, and nobody notices that the next fault stops it. So the **number** of active paths belongs in monitoring, and not only "disk reachable".

Use the settings from your storage vendor, and test before going live: switch off one path under load and watch for errors ([[san-fibre-channel]]).

## 5. The server does not start

| What you see | Probable cause | Way back |
|---|---|---|
| Emergency shell, "dependency failed for /data" | A line in `/etc/fstab` for a missing disk | Correct the line. For unimportant disks add `nofail` |
| "Cannot find root device" | The initramfs lacks a driver | Choose the previous kernel in GRUB, then `dracut -f` |
| Stops at one service | It waits for network or storage | Start with `systemd.unit=rescue.target`, repair |
| Kernel panic after an update | New kernel | Previous kernel, and make it the default |
| Nobody knows the root password | | Start with `rd.break`, change it, and create `/.autorelabel` |

The last row shows that a person with access to the console is an administrator. Protect the console of the virtualisation platform as well as the server.

**Two habits before every restart:**

```bash
mount -a && systemctl daemon-reload      # is fstab correct? Better now than at 02:00
systemctl --failed ; uptime              # was everything well before? How long since the last start?
```

A server which has not been restarted for 900 days is no reason for pride. It carries 900 days of changes which have never been tested together. I would restart it in a planned window with somebody from the application team, *before* patching, so that old and new problems do not mix.

```flashcards
What is in the initramfs? | The drivers needed to reach the real root disk.
What does After= in a unit file guarantee? | Only the order, not that the other unit starts.
What does RequiresMountsFor prevent? | A program writing into the empty directory before its disk is mounted.
How do you read the log from before the last restart? | journalctl -b -1, with a persistent journal.
Order for growing a multipath disk online? | Rescan all paths, resize the map, pvresize, lvextend -r.
Can XFS shrink? | No.
What should monitoring count for multipath? | The number of active paths against the expected number.
```

## References

- Red Hat, *RHEL 9: Managing multipathed volumes*: [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/configuring_device_mapper_multipath/managing-multipathed-volumes_configuring-device-mapper-multipath)
- Red Hat, *RHEL 9: Configuring and managing logical volumes*: [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/configuring_and_managing_logical_volumes/index)
- Red Hat, *RHEL 9: Managing file systems*: [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/managing_file_systems/index)
- freedesktop.org, *systemd.unit*: [freedesktop.org](https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html)
