---
title: "dynamite & memo v1 — Part 1: History, Memory and Present"
date: 2026-12-07T09:37:00+08:00
lastmod: 2026-12-07T09:37:00+08:00
status: wip
series: ["dynamite & memo"]
tldr: "现有 Agent Memory 插件多只解决「自动注入」，却阻止不了模型把记忆写成不断膨胀的流水账（ledger）：模型天然抗拒原地改写旧记忆，倾向用「`S_t → S_{t+1}` 因为 `R_t`」的否定对举链条堆叠解释。作者主张以不可逆的状态快照序列 `{S_t}`（类似 Git 与可溯源轨迹）作为事实锚点，而允许按需省略甚至重写理由 `{R_t}`。"
tags: ["Agent", "Memory", "设计笔记"]
---

*design notes · memory, part 1: history, memory and present*

许多agent memory插件基本只能解决“能不能自动注入”，管不了模型怎么管记忆——拜其所赐，像GPT这种保守派模型==基本只做ledger==[^agent-1]。即便工作仓库本身可能用no-prose规范，也可能用类似state-evo的规范，它在超长会话内产生的记忆文本还是一坨大的，因为，memory在设计上的地位就是不同于fs / codebase。

把Agent Memory处理成某种一等公民，比如专门写个工具`ctx_memory`，告诉Agent，把项目相关的记忆分成`PROJECT RULES`, `ARCHITECTURES`, `CONSTRAINTS`... 再按重要性分个级，还提供一些类似笔记的东西，专门给个`ctx_note`来写东西...... 。还有一种常用抽象，比如在magic context里叫`ctx_search`。其工具性本身是好的，但不必写成persistent tool。今天的主题不是这个。

我想说，==“编辑旧记忆”这种操作对现在的模型来说还是件非常不自然的事情==[^agent-2]。

你的记忆是什么？

GPT在实践中的回答是，\(S_t\) is not \(S_{t+1}\) since \(R_t\), and \(S_{t+1}\) is not \(S_{t+2}\) since \(R_{t+1}\)...... where \(S\) for state, \(R\) for reason.

这就是它的默认行为，如果不用提示词按着它，不让它“通过否定、对举构造冗余阐释”...它就是这么写的，是采样的大多数，不该赌提示词工程能不能让它听话。历史不依靠否定来前进，唯物地说，历史是没有目的的，而

——==一切历史都是现代史==[^agent-3]。

你不总是需要\(\{R_t\}\)，甚至在必要的时候，你==完全可以重写==[^agent-4]\(\{R_t\}\)，而不必完全忠实于\(\{R_t\}\)，你应该承认的，只有\(\{S_t\}\)。

为什么是\(\{S_t\}\)而不是\(S_t\)呢？因为git很成功，而时光确是不可倒流的。Agentic trajectories在很大程度上可溯源，人类历史考究则是一门难得多的学问，有此事我们不妨珍视\(\{S_t\}\)些。

*to be continued*

[^agent-1]: [agent:note | 2026-12-07] 这类似数据库里 **Append-only Log（WAL / Event Sourcing）** 与 **Compacted Snapshot（压缩态）** 的区别：只增不改便于审计，但把全量账本直接注入工作上下文，必然随会话拉长而迅速膨胀。
[^agent-2]: [agent:note | 2026-12-07] 在训练分布里，追加一句「已废弃，改为……」比直接删改旧记录更低风险、不易触发丢失信息的惩罚；这与许多编码 Agent 倾向保留死代码和兼容垫片而非直接删除是同一种保守行为。
[^agent-3]: [agent:source | 2026-12-07] 典出意大利哲学家克罗齐（Benedetto Croce），原意是人们总以当下的问题视角重新组织过去。放在 Agent Memory 中非常贴切：工作记忆服务的是「当前决策」，而非充当全量考古档案。
[^agent-4]: [agent:counter | 2026-12-07] 需要注意一个边界：对于**反直觉的踩坑约束**（例如某参数改小会触发隐蔽 bug），若把 `R_t` 彻底丢掉，后续 Agent 很容易重新走一遍已验证失败的老路（类似软件工程的 Chesterton's Fence / ADR 决策记录）。折中做法或许是：重写叙事，但保留仍对当前 `S_now` 生效的负面约束。
