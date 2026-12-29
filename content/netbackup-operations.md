---
title: NetBackup deep dive 2: daily operations, restores and catalog recovery
group: infra
summary: The morning routine with real commands, the status codes worth knowing by heart, restoring files, VMs and Oracle databases, rebuilding after the primary server is lost, hardening against ransomware, a restore-test programme, and interview answers.
order: 11.2
tags: netbackup, bpdbjobs, bperror, bpimagelist, nbstlutil, nbdevquery, status code, restore, bprestore, rman restore, catalog recovery, bprecover, dr package, passphrase, ransomware, worm, restore test, interview
links: netbackup-backup, netbackup-internals, oracle-rman-backup, dr-patterns-ransomware, dr-test-playbook, s3-operations-security, itil-incident-problem-change, sla-slo-kpi, rman-restore-drill
---

*Part 2 of the [[netbackup-backup|NetBackup chapter]]. Previous: [[netbackup-internals|how it works inside]].*

Typical practice, with commands from the product's reference guides. On UNIX and Linux most of them live in `/usr/openv/netbackup/bin/admincmd` and `/usr/openv/volmgr/bin`.

## 1. The morning routine

```bash
# what failed in the last 24 hours, one line per job
bperror -U -backstat -hoursago 24

# job counts: queued, active, failed
bpdbjobs -summary

# are copies to the second site falling behind?
nbstlutil stlilist -image_incomplete -U

# disk pools: state and free space
nbdevquery -listdp -stype PureDisk -U
nbdevquery -listdv -stype PureDisk -U

# did this client really get a full backup this week?
bpimagelist -client proddb1 -hoursago 168 -U
```

Read the result by **business service**, not by job. "98% success" sounds healthy, and it hides the case where the failing 2% is the same finance database five nights running. The useful daily report has one line per critical system: *last good backup, last good offsite copy, age against the RPO*.

## 2. Status codes worth knowing

| Code | Meaning | Where to look first |
|---|---|---|
| **0** | Success | |
| **1** | Partially successful: some files were skipped | Which files. An open database file skipped every night is a silent failure |
| **6** | The backup failed to back up the requested files | For Oracle, the **RMAN output**, not the NetBackup log |
| **13** | File read failed | Client disk, network drop, snapshot problems |
| **24** | Socket write failed | Network path, MTU, firewall idle timeout |
| **58** | Can't connect to client | Name resolution both ways, ports, client service |
| **59** | Access to the client was not allowed | The client doesn't list this server |
| **96** | Unable to allocate new media | Scratch tapes, volume pool |
| **129** | Disk storage unit is full | Expiry, SLP backlog, pool sizing |
| **156** | Snapshot error | VMware snapshot, VSS writer, datastore space |

::: tip Status 1 deserves attention
Teams learn to ignore it because it is yellow and not red. Review the skipped files once per client and exclude what doesn't matter. From then on, a 1 means something.
:::

## 3. Restores

**Files.** Look first, then restore beside the original instead of over it. `-C` is the client the backup came from, `-D` the client it goes to, and `-t 0` means a standard UNIX policy (Windows is 13).

```bash
# what versions exist?
bplist -C fileserver1 -t 0 -l -R -s 03/01/2026 -e 03/10/2026 /data/finance

# restore to an alternate path through a rename file
# (rename and log files must sit in the product's allowed directory)
cd /usr/openv/netbackup/logs/user_ops
echo "change /data/finance to /data/restore_test" > rename.txt
touch restore.log
bprestore -C fileserver1 -D fileserver1 -t 0 \
  -R $PWD/rename.txt -L $PWD/restore.log /data/finance
```

**A virtual machine.** Restore under a **new name with the network disconnected**, check it, and only then connect it. Two machines with the same name and address on one network turn a recovery into a second incident. For a single file or an urgent start, use single-file restore or instant recovery before moving a whole VM.

**Oracle.** The database drives the restore and NetBackup answers RMAN's requests.

```sql
RUN {
  ALLOCATE CHANNEL c1 DEVICE TYPE sbt_tape;
  ALLOCATE CHANNEL c2 DEVICE TYPE sbt_tape;
  SEND 'NB_ORA_SERV=nbuprimary, NB_ORA_CLIENT=proddb1';
  SET UNTIL TIME "TO_DATE('2026-03-10 10:41:00','YYYY-MM-DD HH24:MI:SS')";
  RESTORE DATABASE;
  RECOVER DATABASE;
}
```

To restore on a **different** host, the primary server must be told that this host may read the other client's images. That permission is refused by default. Set it up, and test it, before the disaster.

For an Oracle database, a restore is a craft of its own. [[rman-restore-drill]] practises one from the first command to the check at the end.

## 4. When the primary server itself is gone

This is the recovery everyone assumes someone else has practised. The outline, from the [troubleshooting guide](https://docs.cohesity.com/docs/netbackup/11.1/15179611-170206765-0/v95648223-170206765):

1. Install the **same NetBackup version**, with the same server name, and supply the **disaster recovery package and its passphrase** during installation.
2. Configure access to the storage that holds the catalog backup. Run **no client backups** before the catalog is back.
3. Run `bprecover -wizard` and give it the path of the disaster recovery file.
4. Recover the whole catalog, then **set the passphrase again**. It isn't restored with the catalog.
5. Protect media that hold images **newer** than the recovered catalog, so that nothing overwrites backups the catalog no longer knows about.
6. Restart services, renew host certificates, reapply configuration changed since the catalog backup.
7. Start restoring business systems, in the order the impact analysis sets.

Keep three things **outside** the backup system and outside the directory it depends on: the DR file, the passphrase, and the installation media with licence details. If the passphrase sits in a password vault that runs on a VM protected by NetBackup, you have built a circle.

## 5. Attackers go for the backups first

| Weak point | Control |
|---|---|
| Backup servers joined to the production domain | Separate identity, multi-factor login, no daily admin accounts |
| An administrator can expire images | Immutable (WORM) pool or Object Lock in compliance mode ([[s3-operations-security]]) |
| Someone shortens retention or disables a policy quietly | Alert on configuration changes; require a second approver |
| Management interface reachable from user networks | Isolated management network |
| Restoring the malware along with the data | Isolated clean room, scan before reconnecting |

Unusual deduplication numbers are an early warning. Encrypted files deduplicate badly, so a sudden drop in the ratio, or a jump in changed data for one server, deserves a call the same morning. The full recovery pattern is in [[dr-patterns-ransomware]].

## 6. A restore-test programme

| Frequency | Test | Evidence to keep |
|---|---|---|
| Weekly, automated | Random VM or file restore | Log, duration |
| Monthly | One tier-1 database to an isolated host, opened and queried | Time against RTO, the DBA's sign-off |
| Yearly | Catalog recovery on a blank server | Runbook corrections |
| Yearly | Several related systems together | Dependencies you had missed |

Measure **time to usable service**, not time to copied files. The gap between them contains redo apply, application start, interface checks and somebody from finance confirming the numbers ([[dr-test-playbook]]).

::: remember Backup success is a promise. Restore success is a fact.
Report restore tests to management, not backup percentages.
:::

## 7. Interview questions, with answers

**"Backups are 99% successful. Are we safe?"**
Not proven. I'd ask which systems are in the 1%, how many days in a row, whether partial successes are counted as good, when each critical system was last restored, and whether one stolen administrator account could delete everything.

**"The backup window is too short. What do you do?"**
Find the bottleneck before buying anything. If clients read slowly, more network won't help. After measuring, I'd move to changed-block or Accelerator backups, spread the fulls across the week, back up from a standby database or a storage replica, and only then size the network.

**"Tape, disk or cloud?"**
By restore need. Disk for the recent weeks, where nearly all restores happen. An immutable second copy at another site for disasters and attacks. Cloud or tape for long retention that is rarely read. Tape remains a cheap, genuinely offline copy.

**"The Oracle backup fails with status 6."**
Status 6 only says that something inside failed. I'd read the RMAN output for the first `ORA-` or `RMAN-` error, which is usually a full recovery area, a missing archived log, credentials, or a wrong policy name in the `SEND` string.

```flashcards
Command for all backup errors in the last day? | bperror -U -backstat -hoursago 24.
Status 1? | Partially successful: some files were skipped.
Where do you look after an Oracle status 6? | The RMAN output.
Status 129? | The disk storage unit is full.
Command that recovers the catalog? | bprecover -wizard.
Which secret isn't restored with the catalog? | The disaster recovery package passphrase.
Why restore a VM with its network disconnected? | To avoid two machines with the same identity on one network.
What might a sudden drop in the deduplication ratio mean? | Newly encrypted data, possibly ransomware.
```

## References

- Cohesity, *NetBackup Troubleshooting Guide: recovering the entire catalog*: [docs.cohesity.com](https://docs.cohesity.com/docs/netbackup/11.1/15179611-170206765-0/v95648223-170206765)
- Veritas, *NetBackup Commands Reference Guide: bprestore*: [veritas.com](https://www.veritas.com/support/en_US/doc/15263389-162556708-0/v14666184-162556708)
- Veritas, *NetBackup Status Codes Reference Guide*: [veritas.com](https://www.veritas.com/support/en_US/doc/44037985-147580998-0/v132525115-147580998)
- Oracle, *Backup and Recovery User's Guide 19c*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/index.html)
- CISA, *#StopRansomware Guide*: [cisa.gov](https://www.cisa.gov/stopransomware/ransomware-guide)
