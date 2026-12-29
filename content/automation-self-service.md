---
title: Automation deep dive 2: what to automate, and how to keep it alive
group: cloud
summary: A calculation that decides what is worth automating, why twenty good steps make a bad chain, patching 120 servers with Ansible and the default setting that turns one hour into five, a self-service people use, and interview questions.
order: 10.2
tags: automation, ansible, playbook, idempotent, rolling update, serial, forks, check mode, self-service, platform engineering, toil, payback, error handling, orchestration, rpa, ai agents, interview questions, vrealize
links: terraform-iac, terraform-in-practice, vrealize-automation, sre-bridge, linux-security-patching, project-itsm-private-cloud, alerting-on-call, service-ownership-lifecycle, kubernetes-operations, rag-and-agents, private-cloud-day-two
---

*Part 2 of the [[terraform-iac|automation chapter]]. Previous: [[terraform-in-practice|Terraform in a real company]].*

I launched a self-service portal that cut provisioning time by **87%** ([[project-itsm-private-cloud]]). The question I'm asked about it is "how did you build it?". The better question is *what should you automate at all?* This page answers it with typical practice. The figures below are invented.

## 1. What is worth it?

Write down one ordinary month of a team, and calculate:

| Task | Times a month | Minutes each | Hours a month | To automate | Pays back after |
|---|---|---|---|---|---|
| New server | 80 | 60 | 80 | 200 h | **2.5 months** |
| Password reset | 200 | 5 | 17 | 60 h | **3.5 months** |
| Certificate renewal | 4 | 45 | 3 | 40 h | 13 months |
| Report for the yearly audit | – | – | 3 | 120 h | Over 3 years |

The table says: servers, passwords, stop. (Maintenance isn't included. Take a tenth of the building time each year, or more.)

But the table is blind in one eye. The **certificate** saves only three hours. If somebody forgets one, though, the finance system is down on a Monday. The right reason to automate it isn't time but **risk**. So ask two questions for each task: *how many hours?* and *what happens if a person makes a mistake or forgets it?*

And before either of them, a third: **can we simply stop doing it?** A step that disappears needs no code, no test and no maintenance.

## 2. The chain is weaker than its links

A workflow with 20 steps, each of which works 99 times out of 100:

```text
0.99²⁰  = 82%    every fifth run fails somewhere
0.999²⁰ = 98%    every fiftieth
```

This explains why automation that "worked in the test" is hated after a month. Three properties make the difference:

- **Repeatable.** Running it twice does no harm, because each step first looks whether it has already been done. The word for it is *idempotent*.
- **Knows where it stopped**, and continues from there, or cleans up behind itself.
- **Fails loudly**, and says to whom. The worst is a half-finished server that nobody knows about.

Compare these two lines:

```bash
echo "10.0.5.20 db01" >> /etc/hosts        # run five times: five lines
```

```yaml
- name: db01 is in the hosts file          # run five times: one line
  ansible.builtin.lineinfile:
    path: /etc/hosts
    regexp: '\sdb01$'
    line: "10.0.5.20 db01"
```

The first is an *action*. The second is a *state*. Good automation describes states.

## 3. Which tool for what?

| Task | Good tool | Why |
|---|---|---|
| Create networks, servers, databases | Terraform or OpenTofu, Bicep | Knows what it made, can remove it |
| Set up what is **inside** a server | **Ansible** | Needs only SSH or WinRM, no agent |
| Windows settings for everybody | Group policies, Intune | Already there |
| Things in Kubernetes | GitOps (Argo CD, Flux) | Compares all the time, not only when started |
| Steps with people, approvals, tickets | The service tool, an orchestrator | Waiting is its profession |
| An old program without an interface | A robot that clicks (RPA) | The last choice: every new screen breaks it |

The border between the first two is simple. **Terraform builds the house, Ansible furnishes the rooms.** You can do both with either, and you'll regret it.

## 4. Patching 120 servers, step by step

```yaml
- name: Monthly patching, application servers
  hosts: app_servers
  become: true
  serial: [1, 5, "25%"]                  # first one, then five, then a quarter at a time
  max_fail_percentage: 0                 # stop at the first failure
  pre_tasks:
    - name: Take the server out of the load balancer
      ansible.builtin.uri:
        url: "https://lb.example/api/pool/app/{{ inventory_hostname }}/drain"
        method: POST
      delegate_to: localhost
      become: false
  tasks:
    - name: Install updates
      ansible.builtin.dnf: { name: "*", state: latest, security: true }
      register: updates
    - name: Restart if something changed
      ansible.builtin.reboot: { reboot_timeout: 900 }
      when: updates is changed
  post_tasks:
    - name: The application really answers
      ansible.builtin.uri: { url: "http://localhost:8080/health", status_code: 200 }
      register: health
      until: health.status == 200
      retries: 20
      delay: 15
    - name: Back into the load balancer
      ansible.builtin.uri:
        url: "https://lb.example/api/pool/app/{{ inventory_hostname }}/enable"
        method: POST
      delegate_to: localhost
      become: false
```

The idea is in `serial`. The first server is the canary. If its health check fails, everything stops, and 119 servers are untouched. Without `serial`, Ansible would begin with *all* of them, and take the whole application out of the load balancer.

How long does it take, at 12 minutes per server?

```text
Batches: 1, 5, 30, 30, 30, 24  =  6 batches × 12 min  =  72 minutes
```

In reality it takes **five hours**. Why? By default, Ansible works on only [five servers at the same time](https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_strategies.html). A batch of 30 therefore needs six rounds:

```text
Rounds: 1 + 1 + 6 + 6 + 6 + 5  =  25 rounds × 12 min  =  300 minutes
```

The setting is called `forks`. With `ansible-playbook -f 30` you are back at 72 minutes. A maintenance window can fail because of a default value.

Before the first real run:

```bash
ansible-playbook patch.yml --check --limit app001      # says what it would do
ansible-playbook patch.yml --limit app001              # one server, really
```

`--check` is a [simulation](https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_checkmode.html). A step that depends on the result of an earlier one can't be judged by it, and modules that don't support it stay silent. So it finds spelling mistakes and wrong targets, and doesn't replace the test on one machine. And be careful with `--diff`: it shows the contents of files, passwords included.

## 5. Self-service that people really use

A portal is a product. It has customers who can leave, in this case for a shared password and a credit card.

**Fewer questions.** Each field that a person can't answer becomes a phone call. "Which VLAN?" is a question to yourself. "Test or production?" is a question to the user.

**An immediate answer**, even if it's "no". *"More than 16 processors needs an approval by X, usually within four hours"* is a good answer.

**The way back is included.** Everything gets an owner and an end date. Two weeks before the date, a message asks: *extend or delete?* No answer means switch off, and delete after a further 30 days.

**An easy road, not a fence.** The approved way must be the *fastest* way. If the secure server takes three days and the insecure one takes three minutes, no policy on earth will help.

What should you measure? Not the number of orders, but the time from wish to use, **including waiting**. And how many requests still arrive by e-mail. That second number is the honest one.

## 6. Keeping it alive

Automation dies in the same way everywhere: the person who built it leaves, a certificate expires, an interface changes, and people quietly go back to doing it by hand.

- It has an **owner** and a second person who has repaired it once.
- It lives in Git, with a page that says *what it does, for whom, and how you do it by hand* in an emergency.
- It reports success as well. "No good run for 26 hours" is an alert ([[alerting-on-call]]).
- It uses its own account with the **smallest** rights. An automation server with administrator rights everywhere is the most valuable target in the company. Protect it like a domain controller.
- Once a year: does anybody still need it?

::: tip Where AI agents fit
An AI model is good at the *beginning* of a chain (understanding a request in free text, proposing a class) and at the *end* (summarising). In the middle, where things are created and deleted, use fixed code with checks. Let the model **choose** from a list of tested actions and not invent commands. And keep a person at everything that can't be undone ([[rag-and-agents]]).
:::

What this means for a private cloud portal, week by week, is in [[private-cloud-day-two]].

## Six interview questions

**1. You join a team that does everything by hand. Where do you start?**
"I write down two weeks of work, with the times. Then I choose something that happens often, annoys everybody and is not dangerous. The first success must come within a month, because it pays for the trust that the second one needs."

**2. An engineer says: "you're automating my job away." What do you answer?**
"I take it seriously, because it's sometimes true. Then I ask which part of the day they'd like to lose. They know the special cases, so I want them to build it, and their name stands on it. And I must say honestly what comes afterwards, with training time and a real task."

**3. Your script has changed something wrong on 200 servers. What now?**
"Stop it. Find out which servers and what exactly, from the log. Tell people early. Then decide between repairing forwards and going back, test on *one*, and go in small groups. Afterwards I don't ask who, but why it was able to reach 200 at once."

**4. Terraform or Ansible?**
"Both, with a clear border. Terraform for things that are created and removed, Ansible for what's inside. If the company knows only one well, I'd rather begin with that one than with a perfect picture."

**5. How do you prove the benefit to management?**
"With the time from request to use, before and after, and what the business did with it. When I launched a self-service portal, provisioning time fell by 87%. I'd also show what it cost to maintain, because the finance director will ask."

**6. When do you *not* automate?**
"If it happens twice a year, if the process itself is wrong, or if nobody will own it. Automating a bad process gives you the same mistakes, only faster."

::: gap Interview the copy of me
- ✏️ How did I measure the 87%: from which moment to which moment, and over how many requests?
- ✏️ What did people order in the portal most, and what did nobody ever order?
- ✏️ Which automation of mine is still running today, and which one died? Why?
:::

::: remember Stop, simplify, automate
First ask whether the step can **stop**. Then **simplify** it. Only what remains deserves code.
:::

```flashcards
Which question comes before "what does automating save"? | Can we stop doing it?
20 steps at 99% each: how often does the whole chain work? | About 82%.
What does idempotent mean? | Running it again changes nothing if the state is already right.
Terraform and Ansible in one sentence? | Terraform builds the house, Ansible furnishes the rooms.
How many hosts does Ansible handle at once by default? | Five (forks).
What does serial [1, 5, "25%"] do? | First one server, then five, then a quarter at a time.
What does --check not tell you? | Results of steps that depend on earlier ones, or of modules without support for it.
Best measure of a self-service portal? | Time from wish to use, and how many requests still come by e-mail.
```

## References

- Ansible, *Controlling playbook execution: strategies and more*: [docs.ansible.com](https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_strategies.html)
- Ansible, *Validating tasks: check mode and diff mode*: [docs.ansible.com](https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_checkmode.html)
- Ansible, *Ansible playbooks*: [docs.ansible.com](https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_intro.html)
- Beyer, B. et al. (2016), *Site Reliability Engineering*, ch. 5, *Eliminating Toil*: [sre.google](https://sre.google/sre-book/eliminating-toil/)
