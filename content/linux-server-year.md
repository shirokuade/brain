---
title: Linux deep dive 4: 150 Red Hat servers through one year
group: infra
summary: Which release to stand on, who may log in and what sudo really allows, certificates that now live for 200 days, Secure Boot keys, timers instead of cron, evidence for the vendor, four faults solved step by step, and seven interview questions.
order: 10.4
tags: linux, rhel, red hat, life cycle, eus, active directory, sssd, sudo, certificates, tls, secure boot, systemd timer, journald, kdump, sos report, troubleshooting, chrony, interview questions
links: linux-rhel, linux-boot-storage, linux-security-patching, linux-database-tuning, linux-performance, windows-server-year, ad-operations-security, automation-self-service, splunk-in-practice, problem-change-practice, sre-failing-safely
---

*Part 4 of the [[linux-rhel|Linux chapter]]. Previous: [[linux-database-tuning|tuning for databases]].*

I administered and patched production Red Hat servers. This page describes a typical year with an **invented** estate of 150 servers, as a companion to [[windows-server-year|the Windows year]]. Patching has its own page ([[linux-security-patching]]), and so does storage ([[linux-boot-storage]]). Here is the rest of the work. Dates come from Red Hat's publications as of December 2026.

| Release | Servers | This year's question |
|---|---|---|
| RHEL 7 | 5 | Who owns the risk, and when does it end? |
| RHEL 8 | 45 | What moves first? Maintenance ends in May 2029 |
| RHEL 9 | 80 | Which minor release do we stand on? |
| RHEL 10 | 20 | New systems start here |

## 1. January: decide where to stand

A new minor release appears about every six months. Most servers simply follow. Some can't, because a vendor has certified its product for *9.6* and not for "the newest 9".

For these, there is a lock:

```bash
subscription-manager release --set=9.6     # stay on 9.6
subscription-manager release --show
subscription-manager release --unset       # move with the others again
```

The lock has a trap. An old minor release [doesn't receive all security fixes](https://access.redhat.com/solutions/238533), unless you have **extended support** for it and its repositories are switched on. Without this, the server says "no updates available", and it's true, and it's unsafe. For 9.6, extended support [ends in May 2027](https://access.redhat.com/support/policy/updates/errata_legacy), and for 9.8 in May 2028. In 2026 Red Hat began to replace these offers with a new one, *Extended Life Cycle, Premium*, so check what your contract contains.

**So keep a list of locks** with the server, the reason, the owner and an end date. A lock without an end date is a decision that nobody will ever look at again.

**One date for 2027:** full support for RHEL 9 ends in May. After that come mostly security and urgent fixes, and hardly any new hardware support. Nothing breaks. But new projects should start on RHEL 10 from now on, if the vendor of the application agrees.

## 2. February: who may log in?

An auditor asks: *"Who can become root on the payment server?"* With local accounts, the answer takes a week. With a central directory, it's one command.

RHEL can join Active Directory directly:

```bash
realm discover example.com
realm join example.com
realm permit -g linux-admins@example.com   # nobody else may log in
id anna@example.com                        # which groups does Linux see?
```

Two conditions cause most failures: the server must use the **directory's DNS**, and its **clock** must be right, since Kerberos accepts only a small difference.

After joining, the server has its own password in the directory. The service *SSSD* [renews it by default after 30 days](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html-single/integrating_rhel_systems_directly_with_windows_active_directory/integrating_rhel_systems_directly_with_windows_active_directory). This explains a strange fault: after you return to an old snapshot, nobody can log in. The snapshot remembers a password that is no longer valid. The way back is to join again, for which you need one **local emergency account**, kept in a safe and tested twice a year.

### What sudo really allows

```text
# /etc/sudoers.d/report-team   (always edit with: visudo -f <file>)
%report-team@example.com ALL=(root) /usr/bin/systemctl restart report-api
```

It looks narrow, and it is. Compare it with rules that only *look* narrow:

| Rule allows | What it gives in reality |
|---|---|
| `vi /etc/hosts` | A shell as root: editors can start programs |
| `less /var/log/messages` | The same: `!sh` inside `less` |
| `/opt/scripts/clean.sh` | Everything, if the team may edit the script |
| `cp` | Everything: copy your own file over a system file |

The question is never "is this command harmless?" It is "**what can this command start, or overwrite?**" For editing there's `sudoedit`, which lets you change a copy as yourself. For reading logs, membership in the group `systemd-journal` is enough, without sudo.

Test the result from the view of the user: `sudo -l -U anna@example.com`.

## 3. March: certificates get shorter

Since **15 March 2026**, public TLS certificates may be valid for at most **200 days**. [The next steps](https://www.digicert.com/faq/tls-ssl-certificate-validity) are 100 days in March 2027 and 47 days in March 2029.

For 60 public certificates, this means:

```text
398 days   →    55 renewals a year     about one a week
200 days   →   110
100 days   →   219
 47 days   →   466                     more than one a day
```

Fifty-five renewals can be done by a careful person with a calendar. Four hundred and sixty-six can't. The preparation is the same as with the machines nobody owns: first a list of all certificates, then a protocol such as **ACME** that renews them automatically, and then an alarm for everything that didn't work.

```bash
# warns if the certificate ends within 21 days
echo | openssl s_client -connect shop.example.com:443 \
    -servername shop.example.com 2>/dev/null |
  openssl x509 -noout -enddate -checkend $((21*86400))
```

Ask the **network port** and not the file. A very common fault is that the new file is on the disk, but the web server still holds the old one in memory. Renewal is only finished after the service has reloaded.

Certificates from your own internal authority aren't bound by these limits. That's convenient, and it's the reason why the oldest forgotten certificate is usually an internal one.

## 4. May: keys below the operating system

*Secure Boot* lets the firmware check who signed the first program that starts. On Linux, this is a small program called *shim*, signed by Microsoft. Its signing key from 2011 expired in June 2026.

[Red Hat's answer](https://www.redhat.com/en/blog/expiration-secure-boot-signing-certificates-2026) is calmer than the headlines. Servers that start today will continue to start. The risk lies in the future: a later shim that is signed *only* with the 2023 key won't start on a machine whose firmware doesn't know this key.

```bash
mokutil --sb-state                   # is Secure Boot on?
mokutil --db | grep -i "2023"        # does the firmware know the new key?
fwupdmgr get-updates                 # does the vendor offer an update?
```

Three warnings from Red Hat's guidance:

- **Keep the 2011 key.** Don't remove it. Drivers on network and storage cards are often signed with it.
- **Disks that unlock themselves with the TPM chip** may ask for a password afterwards, because the measured state has changed. Prepare the recovery key first.
- **Some HP and Fujitsu machines** need a firmware update before they accept the new key. Don't force it.

## 5. The quiet jobs

Every server has jobs that run at night: exports, cleaning, copies. In `cron`, these have a talent for failing silently. A systemd **timer** is better in three ways:

```ini
# /etc/systemd/system/export.timer
[Timer]
OnCalendar=*-*-* 02:30
Persistent=true
RandomizedDelaySec=10min

[Install]
WantedBy=timers.target
```

- `Persistent=true` **catches up** if the server was off at 02:30.
- `RandomizedDelaySec` spreads the start, so that 150 servers don't all call the same database in the same second.
- If the last run is still going on, [no second one is started](https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html). With cron, two exports would run over each other.

The output goes to the journal. `systemctl list-timers` shows the last and the next run, and a failed job appears in `systemctl --failed`, where your monitoring sees it.

The timer starts a service with the same name, `export.service`. Test the time with `systemd-analyze calendar "*-*-* 02:30"` and the job itself with `systemctl start export.service`.

**A job that doesn't run makes no noise.** So don't only monitor errors. Monitor the **age of the result**: "the export file is older than 26 hours". This finds a failed job, a deleted timer and a server that is off.

## 6. Evidence, before you need it

A server crashes at night and restarts by itself. In the morning, everything is fine, and nobody knows why it happened. Three preparations change this:

**A journal that survives.** Without the directory `/var/log/journal`, the journal is only in memory. With it, by default, it uses [up to 10% of the file system, and at most 4 GB](https://manpages.debian.org/trixie/journald.conf%285%29).

**A crash dump.** *kdump* reserves a little memory for a second, small kernel. If the first one crashes, the second writes down what was in memory. Check it with `kdumpctl status`. Since RHEL 9.6, [`kdumpctl test`](https://access.redhat.com/solutions/6038) tries it out. It **really crashes the server**, so do it before the server goes into production, and never on a Tuesday afternoon.

**A report for the vendor.** Red Hat's support will ask for it first:

```bash
sos report --batch --case-id 01234567
sos report --clean          # hides names, addresses, host names
```

The result is in `/var/tmp`. Read the word "clean" with care: it replaces what it recognises. Dumps and reports can contain customer data, so treat them like a copy of the server.

::: remember Stand, enter, renew, prove
Know which release you **stand** on. Know who may **enter**. Let machines **renew** certificates. Prepare the **proof** before the crash.
:::

## 7. Four faults (invented, but typical)

### Logging in takes 30 seconds, and then everything is fast

A constant delay that is a round number is almost always **something waiting for an answer**. Measure where it stops with `ssh -vvv server`. If it's after the login name was accepted, look at names:

```bash
time getent hosts 10.20.30.40      # the reverse name lookup
time id anna@example.com           # the directory
cat /etc/resolv.conf               # is the first DNS server still alive?
```

In this case, the first of three DNS servers had been switched off a week before. Every question waited for it, before the second was asked. *Lesson: when you remove a DNS server, search the settings of all servers first.*

### The script works by hand and fails at night

Run by hand, the script has your user, your `PATH`, your directory and your environment variables. Run by a timer, it has almost none of these. Do the same as the timer:

```bash
systemctl start export.service
journalctl -u export.service -n 50
systemd-run --pty -p User=export /opt/export/run.sh    # as that user
```

Here, the script called `sqlplus` without the full path. Write complete paths, and set variables in the service file.

### Nobody can log in on one server

Local accounts work and those from the directory don't. On the neighbouring server, everything is fine.

```bash
chronyc tracking                   # how far is the clock off?
sssctl domain-status example.com   # does it reach the directory?
journalctl -u sssd --since "1 hour ago"
```

The clock was eleven minutes off. The virtual machine had been paused for a long time and *chrony* couldn't reach its time servers because of a new firewall rule. Kerberos usually accepts five minutes. *Lesson: monitor the clock's difference. It's cheap, and it's the cause of faults that look like something completely different.*

### The disk fills up every Thursday

`/var` is full on Thursday morning and empty again on Friday. Look for what grows, not for what is large:

```bash
du -xh --max-depth=2 /var | sort -h | tail
find /var -xdev -newermt "yesterday" -size +100M -ls
lsof +L1                           # deleted, but still open
```

A weekly job wrote a 40 GB copy and deleted it on the next day. For two years there was enough space. Increasing the disk is the *workaround*. The *solution* is to write the copy to its own file system, so that the next surprise fills that one and not the system ([[problem-change-practice]]).

## 8. What to show at the end of the year

| Number | This year | Says |
|---|---|---|
| Servers on a release with full or maintenance support | 145 of 150 | Five RHEL 7 with an owner and an end date |
| Release locks without an end date | 0 | Was 14 in January |
| Public certificates renewed by a machine | 52 of 60 | Eight to go before March 2027 |
| Servers where the crash dump was tested | 118 of 150 | New servers get it in the template |
| Servers built from code | 70 of 150 | The rest are pets, with names |

The last line decides how the next year will feel. A server that can be rebuilt in twenty minutes doesn't need heroic repairs ([[automation-self-service]]).

::: gap Interview the copy of me
- ✏️ How many Red Hat servers did I look after, and which releases?
- ✏️ How did administrators log in: local accounts, Active Directory or something else?
- Which Linux fault took me the longest to find?
:::

## Seven interview questions

**1. A server is slow to log in to, but fine afterwards. Where do you look?**
At name resolution and the directory, because a fixed delay means a timeout. I'd use `ssh -vvv` to see where it waits, and then time `getent` and `id`. The usual cause is a dead DNS server at the top of the list.

**2. How do you give a team the right to restart its service, and nothing more?**
A sudo rule for a directory group, with the full path and the full command including the service's name. I avoid editors, `less` and scripts that the team can change itself, since each of them opens a root shell. I check with `sudo -l -U`.

**3. An application is certified only for RHEL 9.6. What do you do?**
I lock the release and make sure that extended support is part of our subscription, as security fixes would stop otherwise. The lock goes on a list with an owner and an end date. And I ask the vendor for its plan, because 9.6 ends.

**4. How do you prepare for certificates with 47 days?**
An inventory first, including those on load balancers and devices. Then automatic renewal with ACME, including the reload of the service. Then monitoring from outside that checks the certificate actually shown. I'd start with the simple web servers and end with the devices that can't do it.

**5. Why a systemd timer instead of cron?**
It catches up missed runs, doesn't start twice, writes to the journal and appears in monitoring when it fails. For a simple job on one server, cron is still fine. What matters more is monitoring the age of the result.

**6. A server restarted last night. How do you find out why?**
`last -x` shows if it was an orderly shutdown. Then I read the end of the previous journal with `journalctl -b -1 -e`. If it ends in the middle of normal work, it was power, hardware, the hypervisor or a kernel crash. So I check the management card, vCenter and `/var/crash`.

**7. Would you switch off SELinux if it blocks an application?**
No. I'd read the denial and correct the label, a boolean or a port. If I need time, I set only this one program to permissive, with a date for its return ([[linux-security-patching]]).

```flashcards
Danger of locking a RHEL minor release? | Without extended support it stops receiving all security fixes.
How often does SSSD renew the machine password by default? | After 30 days; an old snapshot can therefore lose its login.
Why is sudo for less dangerous? | You can start a shell as root from inside it.
Maximum life of public TLS certificates from March 2027? | 100 days; 47 from March 2029.
Should you remove Microsoft's 2011 Secure Boot key? | No. Add the 2023 key and keep the old one.
What does Persistent=true do in a timer? | It catches up a run that was missed while the server was off.
What does kdumpctl test do? | It really crashes the server to prove that the dump works.
A fixed 30-second delay at login suggests what? | A timeout, usually name resolution.
```

## References

- Red Hat, *RHEL legacy extended support*: [access.redhat.com](https://access.redhat.com/support/policy/updates/errata_legacy)
- Red Hat, *Tie a system to a specific update*: [access.redhat.com](https://access.redhat.com/solutions/238533)
- Red Hat, *Integrating RHEL systems directly with Active Directory*: [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html-single/integrating_rhel_systems_directly_with_windows_active_directory/integrating_rhel_systems_directly_with_windows_active_directory)
- Red Hat, *Secure Boot certificate changes in 2026*: [developers.redhat.com](https://developers.redhat.com/articles/2026/02/04/secure-boot-certificate-changes-2026-guidance-rhel-environments)
- Red Hat, *Generating an sos report*: [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/getting_the_most_from_your_support_experience/generating-an-sos-report-for-technical-support_getting-the-most-from-your-support-experience)
- CA/Browser Forum, *Ballot SC-081v3*: [cabforum.org](https://cabforum.org/2025/04/11/ballot-sc081v3-introduce-schedule-of-reducing-validity-and-data-reuse-periods/)
- systemd, *systemd.timer*: [freedesktop.org](https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html)

*Checked in December 2026.*
