---
title: Reinforcement learning deep dive: a learning agent in sixty lines, and what it teaches
group: research
summary: A small agent that learns to set a memory limit, written in plain Python and really run. One learning step by hand, a comparison with a well-chosen rule, five runs with different luck, what happens if a crash doesn't end the game, how to read a learning curve, the way from here to PPO, and seven interview questions.
order: 3.1
tags: reinforcement learning, q-learning, python, numpy, exploration, reward, random seeds, evaluation, baseline, ppo, gymnasium, stable-baselines3, kubernetes, memory limit, interview questions
links: reinforcement-learning-ppo, vera-paper, vera-mdp-reward, vera-methods-results, vera-interview, kubernetes-memory-internals, multi-agent-systems, era-kth, cuda-optimisation-practice, capacity-planning
---

*A deep dive that continues [[reinforcement-learning-ppo|reinforcement learning and PPO, explained simply]].*

At KTH, I used **Q-learning** in simulations and **PPO** in the research on memory for Kubernetes ([[vera-paper]]). This page builds a tiny version of such a problem, so small that you can read all of it. **It isn't VERA.** VERA sees 14 values, uses PPO and learned from recorded jobs. Here, the agent sees two values and learns from invented jobs. The code was run for this page in December 2026, and all results below come from it.

## 1. The game

A job uses 0.30 of its memory. At some moment, nobody knows when, its use climbs to 0.80 within ten steps. The limit starts at 1.0. In each step, the agent may lower the limit by 10%, keep it or raise it by 10%.

- **One point per step**, minus the unused memory. A limit just above the use brings nearly 1.
- **If the use exceeds the limit**, the job is killed: minus 1, and the game is over.

```mermaid
flowchart LR
  A[Sees: how full?<br/>is it rising?] --> B[Shrink, keep<br/>or grow]
  B --> C[Job goes on<br/>one step]
  C -->|points| A
  C -->|use above<br/>the limit| D[Killed:<br/>game over]
```

```python
import numpy as np

STEPS = [-0.10, 0.0, +0.10]              # shrink, keep, grow

def job(rng):                            # memory use of one job
    start = rng.integers(5, 40)          # when does it begin to grow?
    use = np.full(60, 0.30)
    use[start:start + 10] = np.linspace(0.30, 0.80, 10)
    use[start + 10:] = 0.80
    return use + rng.normal(0, 0.01, 60)

def see(use, limit, t):                  # what the agent sees
    full = min(int(use[t] / limit * 10), 9)
    rising = int(t > 0 and use[t] - use[t - 1] > 0.02)
    return full, rising

def play(choose, rng, learn=None, crash_ends=True):
    use, limit = job(rng), 1.0
    points = unused = crashes = 0
    for t in range(59):
        s = see(use, limit, t)
        a = choose(s)
        limit = min(max(limit * (1 + STEPS[a]), 0.05), 1.5)
        crash = use[t + 1] > limit
        reward = -1.0 if crash else 1.0 - (limit - use[t + 1])
        points += reward
        unused += max(limit - use[t + 1], 0)
        if crash:
            crashes += 1
            limit = 1.0                  # restart with the full limit
        end = t == 58 or (crash and crash_ends)
        if learn:
            learn(s, a, reward, see(use, limit, t + 1), end)
        if end:
            break
    return points, crashes, unused / (t + 1)
```

The most important design decision is `see`. The agent doesn't get the raw numbers. It gets "level 0 to 9, how full is the limit" and "rising: yes or no". So there are only 10 × 2 = **20 situations** and three moves in each. A table with 60 numbers is enough. That's the whole "brain".

## 2. One learning step, by hand

The table `Q` contains one estimate for each situation and move: *how many points will I still collect if I do this now?* After each step, the estimate is corrected a little:

```text
Estimate so far for "80% full, keep"              9.0
Points received for this step                     0.8
Best estimate for the next situation             10.0
Later points count 95%        0.95 × 10.0 =       9.5

What it was really worth      0.8 + 9.5   =      10.3
Surprise                      10.3 − 9.0  =       1.3
Learn a tenth of it           9.0 + 0.13  =       9.13
```

That's **Q-learning**. The word *surprise* is the heart of it. If everything goes as expected, nothing changes.

A detail with large consequences: if the job was killed, there is no "next situation". Then only the points of this step count. In the code it's the small expression `0 if end`.

```python
def train(seed, games=20000, gamma=0.95, crash_ends=True):
    rng = np.random.default_rng(seed)
    Q = np.zeros((10, 2, 3))             # 10 levels, rising?, 3 moves
    speed = [0.1]

    def learn(s, a, reward, s2, end):
        future = 0 if end else gamma * Q[s2].max()
        Q[s][a] += speed[0] * (reward + future - Q[s][a])

    for g in range(games):
        curious = max(0.05, 1 - g / (games / 2))
        speed[0] = max(0.1 * (1 - g / games), 0.005)
        def choose(s):
            if rng.random() < curious:
                return int(rng.integers(3))
            return int(Q[s].argmax())
        play(choose, rng, learn, crash_ends)
    return Q
```

At the start, the agent makes nearly only random moves (`curious`). It has to, because a move that was never tried has no honest estimate. Later, it uses what it knows more and more often. 20,000 jobs take a few seconds on a laptop.

## 3. Is it better than a simple rule?

This question must come *before* the enthusiasm. The opponent is a rule that everybody understands: "below 60% full: shrink. Above 80%, or if it's rising: grow. Otherwise: keep."

```python
def test(choose, n=2000):                # new jobs, no curiosity
    rng = np.random.default_rng(12345)
    points, crashed, unused = zip(*(play(choose, rng) for _ in range(n)))
    return (f"points {np.mean(points):5.1f}  "
            f"crashed {100 * np.mean(crashed):5.1f}%  "
            f"unused {np.mean(unused):.2f}")

def rule(low, high):
    return lambda s: 2 if s[0] >= high or s[1] else 0 if s[0] < low else 1

print("never change   ", test(lambda s: 1))
print("rule 70 to 80% ", test(rule(7, 8)))
print("rule 60 to 80% ", test(rule(6, 8)))
for seed in range(5):
    Q = train(seed)
    print("learned, seed", seed, test(lambda s: int(Q[s].argmax())))
```

```text
never change    points  34.3  crashed   0.0%  unused 0.42
rule 70 to 80%  points  35.8  crashed  35.1%  unused 0.21
rule 60 to 80%  points  41.5  crashed   0.1%  unused 0.30
learned, seed 0 points  44.3  crashed   1.2%  unused 0.24
learned, seed 1 points  44.3  crashed   1.2%  unused 0.24
learned, seed 2 points  43.8  crashed   2.9%  unused 0.25
learned, seed 3 points  43.3  crashed   0.4%  unused 0.26
learned, seed 4 points  43.3  crashed   0.4%  unused 0.26
```

How would you report this? There are two true sentences:

- *"The agent leaves up to 20% less memory unused than the best rule."* (0.24 instead of 0.30)
- *"The agent kills up to thirty times more jobs than the best rule."* (up to 2.9% instead of 0.1%)

If you say only the first, you're advertising. **The agent did nothing wrong.** It collected more points than the rule, exactly as asked. We told it that a crash costs one point and the rest of the game. For that price, some crashes are worth it.

So the price was raised to 10 and 40 points, with five runs each:

| A crash costs | Crashed, five runs | Unused memory |
|---|---|---|
| 1 | 0.4 to 2.9% | 0.24 to 0.26 |
| 10 | 0.2 to 3.4% | 0.23 to 0.34 |
| 40 | 0.1 to 1.5% | 0.31 to 0.34 |

At 40, the agent is nearly as careful as the rule, and wastes at least as much. In this small game, **the rule is just as good**, and you can explain it in one sentence. For this game, the rule is the better choice.

When is learning worth it, then? When there are too many situations for one rule: many kinds of jobs, more than two signals, different speeds. This is the claim that research has to prove each time, against a *good* opponent and not against a bad one. The comparison in our paper, with its limits, is in [[vera-methods-results]].

## 4. The same code, five different results

All five runs use the same code. Only the **random seed** is different, so the order of the jobs and the random moves. The crash rate still varies between 0.4% and 2.9%, by a factor of seven.

If I had made *one* run, I'd have reported one of these numbers as "the result". The documentation of Stable-Baselines3, a widely used library, therefore advises [several runs with different seeds](https://stable-baselines3.readthedocs.io/en/master/guide/rl_tips.html), and a separate environment for testing. Three habits follow:

1. **At least five seeds**, and report the range and not the best.
2. **Test with new jobs and without curiosity.** While it learns, the agent makes random moves on purpose and looks worse than it is.
3. **If you choose the best of many agents**, test it again on jobs that played no part in the choice. Otherwise, you've chosen the luckiest.

## 5. What if a crash doesn't end the game?

Now a tiny change: after a crash, the job starts again with the full limit, and the game continues (`crash_ends=False`). The crash still costs one point. The test is the same as before, with real consequences.

| Run | Crashed, game ends | Crashed, game continues |
|---|---|---|
| Seed 0 | 1.2% | 1.2% |
| Seed 1 | 1.2% | **36.4%** |
| Seed 2 | 2.9% | 2.9% |
| Seed 3 | 0.4% | 2.2% |
| Seed 4 | 0.4% | **64.0%** |

Two of five agents have become dangerous. They learned that a crash is a small fee, after which one collects points again. And **three of five look harmless**. Whoever made only one run had a 60% chance of not noticing the mistake.

[[vera-mdp-reward]] explains the same loophole for our research, and the remedy: the game must be as final as reality.

::: remember Reward, rule, runs, reality
Check the **reward** for its cheapest trick. Compare it with a good **rule**. Make several **runs**. Let the end of the game be like **reality**.
:::

## 6. The curve isn't going up. What now?

| What you see | First suspicion | Check |
|---|---|---|
| Nothing is learned from the start | Wrong sign or wrong size of the reward | Play by hand: does a good move give more points? |
| It always makes the same move | No curiosity, or one reward dominates | Count how often each move is chosen |
| Good, and then suddenly bad | Learning steps too large | Smaller steps, or decreasing as above |
| Good in training, bad in the test | It has learned the training jobs by heart | More varied jobs |
| Good in the test, bad in reality | The simulator is too friendly | What doesn't it model? |

The best tool is unspectacular: **play a few games by hand** and print every line. Most errors aren't in the learning. They are in the environment: a value from the *next* step in the picture, a limit in the wrong unit, a game that never ends.

Some errors look like bad luck. Try this one: let the learning step stay at 0.1 to the end instead of decreasing it. In the test for this page, one run in five then crashed 60% of its jobs, while another reached 0.1%. No message appears, and a single run would have shown you only one of the two.

## 7. From this table to PPO

| | This page | PPO, as in VERA |
|---|---|---|
| Situations | 20, in a table | Endless: a small neural network |
| Moves | Three | Any number between −1 and +1 |
| It learns | The value of each move | The behaviour itself, plus a judge |
| Protection against leaps | A small learning step | The clip at 20% |
| Written by | You, in an evening | A tested library |

A table can't handle 14 values: with ten levels each, it would have 10¹⁴ rows. A network sees that two situations are *similar* and doesn't need to visit both. The price is that it can also be wrong about situations it has never seen, and says so to nobody.

For real work, describe your problem as a *Gymnasium* environment (`reset` and `step`), check it with `check_env`, and use the PPO of a library. Keep a program like the one above beside it as a small test. If the library can't solve your small version, the error isn't in the size.

::: gap Interview the copy of me
- ✏️ What was the first agent in my thesis that worked, and what did it do wrong?
- ✏️ How long did one training run take, and on what hardware?
- Which bug in the environment cost me the most time?
:::

## Seven interview questions

**1. Explain Q-learning to a manager.**
The program keeps a table: in this situation, this move has brought so many points on average. After each attempt it corrects the entry a little. In the end, it chooses the move with the highest entry.

**2. Why must an agent make random moves?**
Because it can't know whether something untried would be better. It starts curious and becomes more settled. In real operation, the random moves are switched off.

**3. Your agent is better than the baseline. How do you convince me?**
With a baseline that was tuned as carefully as the agent, several runs with different seeds, a test on new data, and all important values: not only the gain, but also the failures.

**4. How did you prevent the agent from cheating?**
I look for the cheapest way to a high score before training. The most important measure was to end the game at a crash, so that no later points make up for it. Fixed limits outside the agent are the second.

**5. When would you advise against reinforcement learning?**
When a rule reaches almost the same, when there is no safe place to practise, or when each decision must be explained. The small example on this page is such a case.

**6. Why PPO for memory limits, and not Q-learning?**
The move is a continuous number and the situation consists of many values, so a table doesn't work. PPO handles both and limits how much one update can change the behaviour.

**7. How do you bring such an agent into production?**
First in shadow mode: it recommends and changes nothing, and we compare. Then with hard limits and only for harmless jobs, with a switch to turn it off. A person has to be able to see at any time what it would do and why it was stopped.

```flashcards
What does an entry in the Q table mean? | The points still expected if this move is made in this situation.
What drives learning in Q-learning? | The surprise: what it was worth minus what was expected.
Why does the agent begin with random moves? | An untried move has no honest estimate.
Why run several seeds? | The same code can give very different agents.
What happened when a crash didn't end the game? | Two of five agents learned to accept many crashes.
What must every learned agent be compared with? | A simple rule that was tuned just as carefully.
Why can't a table replace PPO's network? | With many values, the number of situations explodes.
First check when nothing is learned? | Play by hand and see whether good moves give more points.
```

## References

- Sutton, R. S., Barto, A. G. (2018). *Reinforcement Learning: An Introduction*, 2nd ed. MIT Press: [incompleteideas.net](http://incompleteideas.net/book/the-book-2nd.html)
- Stable-Baselines3, *Reinforcement Learning Tips and Tricks*: [stable-baselines3.readthedocs.io](https://stable-baselines3.readthedocs.io/en/master/guide/rl_tips.html)
- Colas, C., Sigaud, O., Oudeyer, P.-Y. (2018). *How Many Random Seeds?* [arXiv:1806.08295](https://arxiv.org/pdf/1806.08295)
- Henderson, P. et al. (2018). *Deep Reinforcement Learning that Matters.* [arXiv:1709.06560](https://arxiv.org/abs/1709.06560)
- Pramono, A., Ren, J., Peng, I. (2026), *VERA*: [arXiv:2609.19936](https://arxiv.org/abs/2609.19936)

*Checked in December 2026.*
