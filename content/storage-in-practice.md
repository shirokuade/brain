---
title: Storage basics in practice: measuring honestly, five workloads, and how disks really fail
group: infra
summary: A real measurement that shows when more load makes storage slower, why an average of 1 ms can hide 8 ms, a test plan that a vendor can't bend, how long SSDs last, disks that fail together, promising more than you have, one worked choice, and seven interview questions.
order: 14.1
tags: storage, fio, iops, latency, percentiles, queue depth, benchmark, ssd, endurance, dwpd, thin provisioning, raid, rebuild, correlated failures, acceptance test, sizing, interview questions
links: storage-fundamentals, netapp-ontap, netapp-operations, san-troubleshooting, san-fibre-channel, object-storage-s3, capacity-forecast-practice, tender-in-practice, project-nonerp-platform, project-itsm-private-cloud, sql-server-ha-performance, linux-database-tuning
---

*A deep dive that continues [[storage-fundamentals|storage fundamentals]].*

I built a platform with 2 PB of hybrid storage, later delivered all-flash storage for a service-management project, and oversaw an estate of about 3 PB of storage and 1 PB of backup ([[project-nonerp-platform]], [[project-itsm-private-cloud]]). This page is about the skill that remained useful through all generations: **asking storage the right questions, and not believing the first answer**. The measurement in section 1 is real and was made for this page. The other cases and numbers are invented unless a source is given.

## 1. A measurement: more pressure, less speed

The tool `fio` creates load. For this page, it read random blocks of 8 KB from the disk of a small cloud machine (December 2026). Only one thing was changed: **how many requests are waiting at the same time**, the queue depth.

```bash
fio --name=t --filename=/data/test.dat --size=2G --rw=randread \
    --bs=8k --direct=1 --ioengine=libaio --iodepth=16 \
    --runtime=15 --ramp_time=3 --time_based
```

| Waiting at once | IOPS | Average | 99% faster than | 99.9% faster than |
|---|---|---|---|---|
| 1 | 25,500 | 0.03 ms | 0.08 ms | 0.17 ms |
| 4 | 74,500 | 0.05 ms | 0.11 ms | 0.21 ms |
| 16 | 142,900 | 0.11 ms | 0.21 ms | 0.40 ms |
| **64** | **196,000** | 0.32 ms | 0.52 ms | 0.63 ms |
| 256 | 158,500 | **1.61 ms** | 3.82 ms | 7.05 ms |

Read it from top to bottom, and it tells the whole story of storage performance:

- **From 1 to 16**, more pressure is good. The system has several workers, and they were idle.
- **From 16 to 64**, there's a third more work, and everybody waits three times longer.
- **From 64 to 256**, *less* gets done, and the wait is five times longer. This is overload.

Little's law from the overview can be checked here: 196,000 × 0.00032 s = 63 requests under way. It fits.

**So which number goes into the brochure?** 196,000 IOPS. Which one does your database feel? If it issues one request after the other, it's the first row. **Never speak about IOPS without the latency at that moment.**

::: remember The knee
Every storage system has a knee. Before it, load costs nearly nothing. After it, everything waits. A good design works **at half the distance to the knee**, so that the loss of one controller doesn't push it over.
:::

## 2. The average is a polite lie

A hybrid system has fast flash in front of slow disks. A hit in the cache takes 0.2 ms and a miss takes 8 ms:

| Hits | Average | What a report says |
|---|---|---|
| 99% | 0.28 ms | Excellent |
| 95% | 0.59 ms | Very good |
| 90% | 0.98 ms | "Below 1 ms, target met" |
| 80% | 1.76 ms | "Slightly raised" |

With 90% hits, the target is met, and *every tenth* request takes 8 ms. A screen that needs 200 reads one after the other waits 20 × 8 = 160 ms for the misses alone.

Between "excellent" and "slightly raised" lies only this: the active data has outgrown the cache. Nobody has changed anything. This is why hybrid systems become slow *suddenly*, usually at the end of a month.

**Three numbers belong in every report:** the median, the 99th percentile, and the time of day at which the 99th percentile was worst.

## 3. A test the vendor can't bend

Before you accept a new system, it has to prove its promise. Six rules make the test honest:

1. **More data than cache.** If the test file fits into the cache, you're measuring memory. Use at least three times the size of the cache.
2. **Fill it first.** An empty SSD system is a sports car on a closed road. The industry's test standard from SNIA first [writes twice the entire capacity](https://www.snia.org/sites/default/files/2025-02/SNIA-SSS-PTS-2.0.2.pdf) and then measures until the values are *steady*, meaning that they stay within 20% over five rounds.
3. **Data like yours.** Test tools like to write zeros or repetitions, which a modern system removes instead of storing. In fio, `buffer_compress_percentage` sets how compressible the data is.
4. **Your mix.** For example 70% reading, blocks of 8 KB, plus the backup reading large blocks *at the same time*. The backup is what spoils the night in real life.
5. **Several hours**, not ten minutes. Housekeeping inside the system starts later.
6. **Break something.** Pull a disk, switch off a controller, and write down the latency *during* it.

Write the result as a sentence that belongs in the contract:

```text
60,000 IOPS, 8 KB, 70% reads, data reduction at most 2:1,
80% full, for 4 hours, while one controller is switched off:
99% of all requests in less than 1 ms.
```

A vendor who agrees to this sentence is serious. A vendor who wants to change it tells you where the weakness is, which is just as useful ([[tender-in-practice]]).

## 4. Do SSDs wear out?

Each cell can be written only a limited number of times. Manufacturers state this as **DWPD**, *drive writes per day*: how often a day you may write the entire drive during the warranty.

```text
12 drives of 7.68 TB                                 92 TB
The applications write 10 TB a day
Plus parity, about 25%                             12.5 TB a day
Writes per drive and day     12.5 ÷ 92           =  0.14 DWPD
Drives rated for 1 DWPD                             seven times enough
```

This isn't an exception. A [study of almost two million SSDs](https://www.usenix.org/conference/fast22/presentation/maneas) in NetApp systems found a median of [0.36 writes per day](https://blog.dshr.org/2022/03/storage-update-part-2.html), and 60% of the drives used less than 1% of their life each year. But 2% of them were written more than ten times a day.

So wear is no problem for nearly everyone, and a serious one for a few. **Find out whether you're one of them** before paying for more expensive drives: databases with large temporary areas, log systems and caches are the candidates.

## 5. Disks don't fail politely one by one

RAID calculations assume that failures are independent, like two dice. The same researchers examined [1.4 million SSDs](https://www.usenix.org/system/files/login/articles/login_summer20_02_maneas.pdf) in the field, and found something else: when several drives of a RAID group were replaced, **46% of the following replacements came within one day** of the previous one.

It's plausible. Drives in one group are often from the same batch, have the same age, the same firmware and the same work. And the rebuild puts them all under stress at the same moment.

Three more findings, and what they mean for you:

| Finding in the study | Consequence |
|---|---|
| Early firmware versions had replacement rates up to ten times higher | **Update the firmware of the drives**, and not only that of the system |
| Failure rates rose during the first 12 to 15 months, before they fell | "New" doesn't mean safe |
| About a third of replacements were precautionary, based on predictions | Let the system call home, and replace when it says so |

And from this follow three habits. Use **two parities** for large drives. Have a **spare** in the system, so that the rebuild starts at night without a person. And never put the backup on the same system, however many parities it has.

## 6. Promising more than you have

*Thin provisioning* means that a server is promised 1 TB and gets space only when it writes. It's sensible, since most people ask for too much. It's also a promise to several people that can't be kept if they all come on the same day.

```text
Usable space                300 TB
Promised                    500 TB       1.67 times more than there is
Really used                 210 TB       70%
Growth                        6 TB a month

Until 80% (240 TB)          30 ÷ 6  =  5 months
Until full                  90 ÷ 6  = 15 months
```

Fifteen months sound comfortable. But delivering new shelves takes three to six months, so the order has to go out **now or soon**. And one accident is enough: somebody copies a database of 80 TB "just for a week", and only 10 TB are left.

If a thin pool is really full, writing stops for *all* servers at once. It's one of the few storage faults that hits everyone in the same second. The rules are simple:

- Alarm at 70%, order at 75%, **stop new promises at 80%**.
- Watch the *speed* and not only the level: "10 TB in one day" is an alarm at any level.
- Let servers return deleted space (`fstrim` on Linux, UNMAP in VMware). Otherwise, the storage never learns that a file was deleted.
- Know beforehand **what you'd delete first** in an emergency. Old snapshots are usually the answer.

## 7. Five workloads, one worked choice

A company needs new storage. Whoever asks "how many TB?" buys the wrong thing. Ask per workload:

| Workload | Size | What matters | Choice |
|---|---|---|---|
| Database for finance | 8 TB | Latency when writing the log | Block, all-flash |
| 600 virtual machines | 90 TB | Many small, mixed requests | Block or NFS, all-flash |
| Shared folders | 120 TB | Permissions, snapshots | File, with a cheap tier for old files |
| Video from cameras | 400 TB | MB per second, price | Object or large disks |
| Backup | 300 TB | Speed of *restoring*, unchangeable copies | Object with locking, on another system |

Together, 918 TB. If everything were bought as all-flash "to keep it simple", 820 TB of it would be too good for its task. If everything were bought cheaply, the 8 TB that the company lives on would suffer.

**The common mistake is the opposite one**, however: five systems for five tasks, and three people who are supposed to know them all. Two or three is a good number. Here: one all-flash system for the first three rows, with old files moving automatically to object storage, and one object system for video. The backup is on a *different* one, in another building.

Then write down what you **didn't** choose, and why. In three years, somebody will ask.

## 8. "The storage is slow"

Before you look for a fault, collect three facts: *which* server, *since when*, *how slow in milliseconds*. Then divide the path:

```mermaid
flowchart LR
  A[Application] --> B[Server's<br/>queue]
  B --> C[Network<br/>or SAN]
  C --> D[Controller]
  D --> E[Drives]
```

Compare the latency **seen by the server** with the latency **reported by the storage**. If the server says 12 ms and the storage says 0.4, the time is lost in between: in the server's queue, in a cable or in a limit that somebody has set ([[san-troubleshooting]]). If both say 12, look inside the storage ([[netapp-operations]]). This single comparison ends most arguments between two teams within a quarter of an hour.

::: gap Interview the copy of me
- ✏️ How did we test the storage before accepting it, and did it keep its promise?
- ✏️ What changed for the users when hybrid storage was replaced with all-flash?
- When did we run short of space, and what did we delete first?
:::

## Seven interview questions

**1. A vendor promises one million IOPS. What do you ask?**
At what latency, with what block size, what share of reads, how full the system was, and with what data reduction. Then I ask for the same number with one controller switched off.

**2. Average latency is 0.9 ms, and users complain. Is that possible?**
Yes. In a hybrid system, every tenth request may take 8 ms, and the average still looks good. I'd look at the 99th percentile at the time of the complaint.

**3. RAID 5 or RAID 6?**
For large drives, two parities. A rebuild takes long, puts load on the remaining drives, and field data shows that failures come in groups. The one additional drive is cheap compared with a restore.

**4. How much do you overcommit with thin provisioning?**
It depends less on the factor than on the reaction time. If I can deliver new space in four months, I must see the end coming at least six months ahead. I'd set limits for the level and an alarm for the speed.

**5. How do you decide between block, file and object?**
By what the application does. If it changes small pieces of large files, block. If people share folders, file. If it writes complete objects and reads them over HTTP, object. I don't let the storage team's habits decide.

**6. Do you need special drives for write-heavy loads?**
Only if the calculation says so. I measure the data written per day, divide it by the capacity and compare it with the DWPD value. In most cases, normal drives last much longer than the system.

**7. The performance falls every night at 01:00. Where do you look?**
At what starts at 01:00: backup, virus scan, database maintenance, replication. Usually two of them overlap. Shifting one of them by two hours costs nothing.

```flashcards
What happens beyond the knee of a storage system? | More waiting requests, longer waits and even fewer IOPS.
Which value must accompany every IOPS number? | The latency at which it was reached.
Average with 90% hits at 0.2 ms and misses at 8 ms? | About 1 ms, though every tenth request takes 8.
Why fill an SSD system before a test? | An empty one is much faster than it will be in daily life.
What does DWPD mean? | How often a day the whole drive may be written during its warranty.
What did field data show about failures in a RAID group? | They come together: 46% of following replacements within a day.
Danger of a full thin pool? | Writing stops for all servers at once.
First comparison when storage is "slow"? | Latency seen by the server against latency reported by the storage.
```

## References

- Maneas, S. et al. (2020). *A Study of SSD Reliability in Large Scale Enterprise Storage Deployments.* USENIX ;login:: [usenix.org](https://www.usenix.org/system/files/login/articles/login_summer20_02_maneas.pdf)
- Maneas, S. et al. (2022). *Operational Characteristics of SSDs in Enterprise Storage Systems.* FAST '22: [usenix.org](https://www.usenix.org/conference/fast22/presentation/maneas), with a [summary by D. Rosenthal](https://blog.dshr.org/2022/03/storage-update-part-2.html)
- SNIA, *Solid State Storage Performance Test Specification 2.0.2*: [snia.org](https://www.snia.org/sites/default/files/2025-02/SNIA-SSS-PTS-2.0.2.pdf)
- fio, *Documentation*: [fio.readthedocs.io](https://fio.readthedocs.io/_/downloads/en/latest/pdf/)

*Checked in December 2026.*
