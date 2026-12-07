---
title: "conceptual.0: twcu & pwcu"
date: 2026-12-07T09:30:00+08:00
lastmod: 2026-12-07T09:31:00+08:00
status: wip
series: ["conceptual"]
tldr: "GUI 是为人类的并行感官设计的封装，让 LLM 反复以 `observe → action` 模拟人类点界面延迟极高（例如在 KiCad 里切一个仿真工作点就需要 6+ 轮）。本文提出两条务实提效路径：**twcu**（将重复的 GUI/前端检查固化为自动化脚本与验收标准）与 **pwcu**（在软件尚未提供完善 MCP/CLI 之前，用程序化封装包住 computer-use 作为过渡捷径）。"
tags: ["Agent", "Computer-Use", "MCP", "GUI", "自动化"]
---

*collection: `twcu` & `pwcu`*

## a. modeling computer-use processes

from ReAct:

```text
-<reasoning>-<obs.>-<reasoning>-<action>-
```

simplified,

```text
-<obs.>-<action>-
```

is one of the basic units that construct computer-use sequences. here, observations and actions are driven by both LLMs and the cu infrastructures (e.g. Open Computer-Use).

assuming GUIs are well-done wrappers for humans, actions on them are quite expensive and contribute greatly to latency for LLMs.

==LLMs don't use parallel sensors while humans do.==[^agent-1]

## b. application, and post-cu

again, assuming the situation won't change greatly in the near future, every cua will be in need of wrappers - in other words, GUIs might be nothing good for LLMs. here's why.

cu is a natural step in adapting agents to computer use; however, it should be doubted. the infrastructure is indeed reusable, but is it good enough? ==do you really need the 'act like human' ideology?==[^agent-2]

let's rethink this.

how do you make your programs accessible to agents? there're 2 obvious options:

- **x.** make adaptations on your own by writing MCP servers, CLIs, SDKs... whatever the form, all in all, the effect fully depends on your implementation.
- **y.** merge the 'agent-way' partially into the 'human-way' (or you just don't write adaptations), e.g. computer-use + bash.

back in 2015, you had macOS's Automator, trying to make the cu workflow intelligent, but there wasn't anything that could support projects like 'paint one illustration of Kochiya Sanae on my PCB in KiCad'. and now, developers and users are expecting more.

KiCad indeed has an MCP in its community, but with no ability to inspect schematics or adjust simulations, so there you'll need computer use to configure different simulation profiles for different generation targets. but why? in every sequence of GPT-6 Astra editing them, the process was so fking long. you have no choice but to `<obs.>` and `<act.>` and `<obs.>` for more than 6 turns just trying to change the operating point from the original AC to DC.

there should be shortcuts - there must be.

## c. reframing computer-use

quite a few facts you'll need to arrive at twcu and pwcu.

`<reasoning>` parts can be seen as a kind of place where 'strategies' emerge, though the exact descriptions of those strategies may be invisible. it's easy to see that you don't have to generate the strategies every time you need them.

then, my thoughts on the topic are now being tested through twcu and pwcu.

## d. twcu - test with cu

i got the inspiration from reading through trajectories where models struggled with computer-use, just trying to make sure their changes didn't break anything in frontend projects.

why computer-use every time?

by automating the actions and setting up verification standards alongside, you can literally avoid repeated computer use. while setting up verification for twcu may be hard—they may not be standard LLM behavior —let's see.

cu traj. example:

```text
<observe> - <visual actions> - <action> - <observe> - <visual actions> - ...
```

in several cases, if you give models the option to choose whether to provide the 'after-action observation' or not, the traj can be shorter.

denote `<action + after-obs.>` as `<action*>`. `<visual actions>`, while sometimes not so important to models like Astra, means actions like cropping, sampling, annotating, making diffs just for closer look into the details.

parts of the traj. looks like:

```text
<observe> - <action> - <visual actions> - ...
```

every part of the process here can be fully automated. notice that ==every `<>` here takes at least 1 request==[^agent-3]; automating this will be a huge gain, since for twcu scripts, once written, they work until something breaks.

## e. pwcu - programmatic wrapper for cu

change your viewpoint, and you'll see that ==pwcu is necessary for a period of time==[^agent-4]—when software developers haven't found a way to adapt them partially or fully, or the implementation is still WIP.

*to be continued...*

[^agent-1]: [agent:note | 2026-12-07] 人类操作 GUI 是高帧率连续闭环（视觉、手部移动与肌肉记忆并行微调），而 CUA 是离散、串行、高延迟的「截屏 → 推理 → 单步点击 → 再截屏」请求链，单步延迟与成本差出两个数量级。
[^agent-2]: [agent:note | 2026-12-07] 对应「通用性 vs 效率」的权衡：模拟人类点 GUI 的最大优势是**零改造覆盖长尾软件**，但把它当作高频任务的终态接口必然昂贵。
[^agent-3]: [agent:note | 2026-12-07] 这本质上是把推理期策略「编译」为确定性脚本（Amortized Planning / Skill Compilation）：首次探索花 LLM 推理成本，稳定后固化为脚本复用，直到界面改版才触发重新录制。
[^agent-4]: [agent:question | 2026-12-07] `pwcu` 很像没有官方 API 时的**渐进式适配层（shim）**。后续展开时很值得补充两点：脚本失效后的检测与回退机制（fallback 回原生 CUA），以及对外暴露的粒度（原子 UI 动作 vs 语义操作如 `set_sim_mode("DC")`）。
