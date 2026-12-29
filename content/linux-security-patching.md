---
title: Linux deep dive 2: SELinux, hardening, patching and major-version upgrades
group: infra
summary: SELinux explained with a denial solved step by step, a short baseline that matters, patching in rings with a real calculation of how long a fix takes, live patching and its limits, and upgrades to RHEL 10.
order: 10.2
tags: linux, rhel, selinux, enforcing, context, restorecon, semanage, audit2allow, firewalld, ssh hardening, sudo, cis benchmark, openscap, patching, dnf, satellite, ansible, kpatch, leapp, in-place upgrade, lifecycle, cve
links: linux-rhel, linux-boot-storage, linux-database-tuning, zero-trust-security, itil-incident-problem-change, nis2-dora-compliance, terraform-iac
---

*Part 2 of the [[linux-rhel|Linux chapter]]. Previous: [[linux-boot-storage|boot and storage]]. Next: [[linux-database-tuning|tuning for databases]].*

Most break-ins do not use brilliant new attacks. They use a known hole for which a fix existed. Patching is therefore a security service with a schedule and an owner, and in the EU often a legal duty ([[nis2-dora-compliance]]). My own work included patching production Windows and Red Hat servers. The methods below are typical practice.



## 1. SELinux: the second lock

Normal Linux permissions ask: *who are you?* SELinux also asks: *what kind of program are you, and what kind of file is this?* A web server process may read files of the type "web content". It may not read a password file, even if an attacker controls it and even if it runs as root.

### A denial, solved

A web server shows "403 Forbidden", and the permissions look right.

```bash
ausearch -m AVC -ts recent
#  denied { read } ... scontext=...:httpd_t  tcontext=...:user_home_t  name="index.html"
```

Read it as a sentence: *the web server (`httpd_t`) wanted to read a file of the type "home directory" (`user_home_t`)*. Somebody moved the file from a home directory with `mv`, and the label came with it.

```bash
restorecon -Rv /var/www/html                                   # 1. label for a known place

semanage fcontext -a -t httpd_sys_content_t "/srv/app(/.*)?"   #    label for a new place
restorecon -Rv /srv/app
setsebool -P httpd_can_network_connect on                      # 2. a prepared switch
semanage port -a -t http_port_t -p tcp 8181                    # 3. an unusual port
```

::: remember Label, switch, port, and only then a module
Four steps in this order. An own policy module (`audit2allow`) comes last, and only after reading what it allows. It writes a rule for *everything that was denied*, including what the attacker tried.
:::

To investigate without stopping the service, make **one** program permissive (`semanage permissive -a httpd_t`) and leave the rest of the server protected. Put the removal of this exception in the same change.

## 2. A baseline that matters

| Area | Rule |
|---|---|
| Login | Keys or central identity, no direct root, administrators through a jump server with a second factor |
| `sudo` | Personal accounts, logged. No shared password |
| Services | Everything that is not needed is off |
| Firewall | Closed by default, open what is used |
| Logs | Sent away at once, because an attacker deletes local ones |
| Encryption | One setting for the whole system: `update-crypto-policies --show` |

Measure against a published standard such as the **CIS Benchmarks**, with OpenSCAP. Two pieces of advice: do not aim for 100%, since some rules break applications, and document each exception with a reason and a date. And build the baseline into the *template*. Hardening 300 servers afterwards is a project. Hardening one template is an afternoon ([[terraform-iac]]).

## 3. Patching in rings

```mermaid
flowchart LR
  A[Fix published] --> T[Ring 0: test<br/>day 2]
  T --> P[Ring 1: less critical<br/>day 7]
  P --> C[Ring 2: critical<br/>day 14]
  C --> R[Report and exceptions<br/>day 15]
```

**The same set for all rings.** If ring 2 takes "the newest" from the internet on day 14, it receives packages that ring 0 never saw. Red Hat Satellite solves this with *content views*, a frozen collection that moves from ring to ring.

**An invented calculation.** 300 servers, 20 minutes each with checks. One after another, this takes **100 hours**. Ten at a time: **10 hours**, or two nights. The limit is not the tool. It is how many servers of one application may be away at the same time. So the real work is a list which says which servers belong together.

**Order by danger and not by score alone:**

1. Already used by attackers (CISA publishes a catalogue) and reachable from outside: days, not weeks.
2. Critical and reachable internally: the next ring.
3. The rest: the normal month.

```bash
dnf updateinfo list --security
dnf update --security -y
dnf needs-restarting -r        # restart needed?
dnf needs-restarting -s        # which services still use old files?
```

The last command is important. An updated library does not help a program that started before. The scanner reports "fixed" and the hole is still open in memory.

**What to report.** "98% patched" sounds good. Better: *"6 of 300 servers miss the critical fix from 3 December. 4 are planned for Saturday, 2 have an exception, approved by the owner until 31 January."*

## 4. Live patching, and its limits

`kpatch` repairs a running kernel. In 2025, Red Hat changed the rhythm: live patches now exist for **selected kernels, about one per quarter**, and each is supported for about **a year** instead of six months.

So live patching works only if your servers run one of these selected kernels. This is a planning decision, made at the previous restart. It covers important kernel holes, and not every fix, and not other packages. Red Hat advises against running longer than a year without a restart. Use it to *move* a restart to a good night, and not to avoid it.

## 5. The next major version

Dates for RHEL 7 to 10 are in the [[linux-rhel|chapter overview]]. **Leapp** upgrades a server in place, one major version at a time, and only from certain minor versions, for example 9.6 to 10.0 or 9.8 to 10.2.

```bash
leapp preupgrade         # changes nothing, writes a report
less /var/log/leapp/leapp-report.txt
leapp upgrade            # after solving all "inhibitors", then restart
```

**For RHEL 10, look at the hardware first.** It needs processors with the instruction level *x86-64-v3*, which arrived with Intel's Haswell generation in 2013. In a virtual environment, the *compatibility mode of the cluster* can hide these instructions, even on new hosts. Check it before planning ([[vsphere-design-operations]]).

| | Upgrade in place | Build new and move |
|---|---|---|
| Time per server | Short | Longer |
| Old problems | Come along | Stay behind |
| Way back | Snapshot or backup | The old server still exists |
| Good for | Many simple servers | Databases, old servers with a history |

If your servers are built from code, the right column becomes cheap. That is the strongest practical argument for infrastructure as code.

```flashcards
What does SELinux check in addition to the user? | The type of program and the type of file.
Most common cause of a denial? | A wrong label after moving a file.
Order of SELinux fixes? | Label, switch (boolean), port, and only last a module.
Why must all patch rings use the same frozen set? | Otherwise production gets packages which were never tested.
Why can a patched server still be vulnerable? | Running programs still use the old library until they restart.
How often does Red Hat now select a kernel for live patches? | About once per quarter, supported for about a year.
What should be checked first for RHEL 10? | Processor level x86-64-v3, including the cluster's compatibility mode.
```

## References

- Red Hat, *RHEL 9: Using SELinux*: [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/using_selinux/index)
- Red Hat, *Kernel live patch support cadence update*: [redhat.com](https://redhat.com/en/blog/kernel-live-patch-support-cadence-update)
- Red Hat, *Upgrading from RHEL 9 to RHEL 10*: [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/html-single/upgrading_from_rhel_9_to_rhel_10/index)
- Red Hat, *x86-64-v3 is required by RHEL 10*: [access.redhat.com](https://access.redhat.com/solutions/7066628)
- Center for Internet Security, *CIS Benchmarks*: [cisecurity.org](https://www.cisecurity.org/cis-benchmarks)
- CISA, *Known Exploited Vulnerabilities Catalog*: [cisa.gov](https://www.cisa.gov/known-exploited-vulnerabilities-catalog)
