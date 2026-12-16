// Unified inline dashed-underline expandable annotations (desktop & mobile).
// Turns pure Markdown footnotes:
//   1. `==annotated phrase==[^agent-1]` (or `==phrase==[^1]`)
//   2. `sentence.[^agent-2]` (id starting with tari-/agent-/note-/ann- or body prefixed with [tari/agent/note/author...])
// into dashed-underline inline triggers that expand clean hairline cards beneath their block.
(function () {
  var META_RE = /^\s*\[(tari|agent|ai|author|me|human|note)(?:\s*:\s*([^|\]]+))?(?:\s*\|\s*([^\]]+))?\]\s*/i;
  var ID_PREFIX_RE = /^(tari|agent|note|ann)(-|_|\d)/i;

  var ROLE_MAP = {
    tari: { key: "tari", label: "tari" },
    agent: { key: "agent", label: "AI" },
    ai: { key: "agent", label: "AI" },
    author: { key: "author", label: "作者" },
    me: { key: "author", label: "作者" },
    human: { key: "author", label: "作者" },
    note: { key: "note", label: "批注" }
  };

  var KIND_MAP = {
    note: { key: "note", label: "补充" },
    "fact-check": { key: "fact-check", label: "核查" },
    factcheck: { key: "fact-check", label: "核查" },
    verify: { key: "fact-check", label: "核查" },
    check: { key: "fact-check", label: "核查" },
    question: { key: "question", label: "追问" },
    q: { key: "question", label: "追问" },
    todo: { key: "todo", label: "待办" },
    wip: { key: "todo", label: "待办" },
    fixme: { key: "todo", label: "待办" },
    source: { key: "source", label: "来源" },
    ref: { key: "source", label: "来源" },
    citation: { key: "source", label: "来源" },
    warn: { key: "warn", label: "注意" },
    warning: { key: "warn", label: "注意" },
    caveat: { key: "warn", label: "注意" },
    counter: { key: "counter", label: "反方" },
    critique: { key: "counter", label: "反方" }
  };

  function getPreviousMark(sup) {
    var node = sup.previousSibling;
    while (node && node.nodeType === Node.TEXT_NODE && /^\s*$/.test(node.textContent)) {
      node = node.previousSibling;
    }
    if (node && node.nodeType === Node.ELEMENT_NODE && node.tagName === "MARK") {
      return node;
    }
    return null;
  }

  function findFirstTextNode(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var cur;
    while ((cur = walker.nextNode())) {
      if (cur.textContent && cur.textContent.trim().length > 0) {
        return cur;
      }
    }
    return null;
  }

  function parseAndStripMeta(clonedLi, rawId) {
    var isTariId = /^tari/i.test(rawId);
    var isAgentId = /^agent/i.test(rawId);
    var result = {
      role: isTariId ? "tari" : (isAgentId ? "agent" : "note"),
      roleLabel: isTariId ? "tari" : (isAgentId ? "AI" : "批注"),
      kind: "note",
      kindLabel: (isTariId || isAgentId) ? "批注" : "",
      date: "",
      hasPrefix: false
    };

    var firstText = findFirstTextNode(clonedLi);
    if (!firstText) {
      return result;
    }
    var m = firstText.textContent.match(META_RE);
    if (!m) {
      return result;
    }

    result.hasPrefix = true;
    var rawRole = (m[1] || "note").toLowerCase();
    var roleInfo = ROLE_MAP[rawRole] || ROLE_MAP.note;
    result.role = roleInfo.key;
    result.roleLabel = roleInfo.label;

    var rawKind = (m[2] || "").trim();
    if (rawKind) {
      var mapped = KIND_MAP[rawKind.toLowerCase()];
      if (mapped) {
        result.kind = mapped.key;
        result.kindLabel = mapped.label;
      } else {
        result.kind = "custom";
        result.kindLabel = rawKind;
      }
    } else {
      result.kind = "note";
      result.kindLabel = (result.role === "agent" || result.role === "tari") ? "批注" : "";
    }

    result.date = (m[3] || "").trim();
    firstText.textContent = firstText.textContent.slice(m[0].length);
    return result;
  }

  function getOrCreateStack(anchorEl, article) {
    var table = anchorEl.closest("table");
    if (table && article.contains(table)) {
      var tableHost = table.parentElement && table.parentElement.classList.contains("hx:overflow-x-auto")
        ? table.parentElement
        : table;
      if (tableHost.nextElementSibling && tableHost.nextElementSibling.classList.contains("gd-ann-stack")) {
        return tableHost.nextElementSibling;
      }
      var tStack = document.createElement("div");
      tStack.className = "gd-ann-stack";
      tableHost.insertAdjacentElement("afterend", tStack);
      return tStack;
    }

    var block = anchorEl.closest("p, h1, h2, h3, h4, h5, h6, li, blockquote");
    if (!block || !article.contains(block)) {
      block = anchorEl.parentElement;
    }

    if (block.tagName === "LI") {
      var existingLiStack = null;
      for (var i = 0; i < block.children.length; i++) {
        if (block.children[i].classList.contains("gd-ann-stack")) {
          existingLiStack = block.children[i];
          break;
        }
      }
      if (existingLiStack) {
        return existingLiStack;
      }
      var liStack = document.createElement("div");
      liStack.className = "gd-ann-stack";
      var nestedList = null;
      for (var j = 0; j < block.children.length; j++) {
        var tag = block.children[j].tagName;
        if (tag === "UL" || tag === "OL") {
          nestedList = block.children[j];
          break;
        }
      }
      if (nestedList) {
        block.insertBefore(liStack, nestedList);
      } else {
        block.appendChild(liStack);
      }
      return liStack;
    }

    if (block.nextElementSibling && block.nextElementSibling.classList.contains("gd-ann-stack")) {
      return block.nextElementSibling;
    }
    var stack = document.createElement("div");
    stack.className = "gd-ann-stack";
    block.insertAdjacentElement("afterend", stack);
    return stack;
  }

  function buildBodyFragment(sourceLi, rawId) {
    var clone = sourceLi.cloneNode(true);
    var backrefs = clone.querySelectorAll(".footnote-backref, a[role='doc-backlink']");
    backrefs.forEach(function (a) {
      var prev = a.previousSibling;
      if (prev && prev.nodeType === Node.TEXT_NODE) {
        prev.textContent = prev.textContent.replace(/[\s\u00a0]+$/, "");
      }
      a.remove();
    });

    var meta = parseAndStripMeta(clone, rawId);

    // Clean any empty leading paragraph caused by metadata-only first line
    while (
      clone.firstElementChild &&
      clone.firstElementChild.tagName === "P" &&
      clone.firstElementChild.textContent.trim() === "" &&
      clone.firstElementChild.children.length === 0
    ) {
      clone.firstElementChild.remove();
    }

    var body = document.createElement("div");
    body.className = "gd-ann-body";
    while (clone.firstChild) {
      body.appendChild(clone.firstChild);
    }
    return { meta: meta, body: body };
  }

  function initAnnotations() {
    var article = document.querySelector("[data-gd-article]");
    if (!article) {
      return;
    }
    var footnotesBox = article.querySelector(".footnotes");
    if (!footnotesBox) {
      return;
    }

    var refs = Array.prototype.slice.call(article.querySelectorAll("sup a.footnote-ref"));
    if (refs.length === 0) {
      return;
    }

    var items = [];
    var promotedLis = new Set();
    var counter = 0;

    refs.forEach(function (link) {
      var sup = link.parentElement;
      if (!sup || sup.tagName !== "SUP") {
        return;
      }
      var href = link.getAttribute("href") || "";
      if (href.charAt(0) !== "#") {
        return;
      }
      var targetId = decodeURIComponent(href.slice(1));
      var fnLi = document.getElementById(targetId);
      if (!fnLi || !footnotesBox.contains(fnLi)) {
        return;
      }

      var rawId = targetId.replace(/^fn:/i, "");
      var mark = getPreviousMark(sup);
      var firstText = findFirstTextNode(fnLi);
      var hasMetaPrefix = Boolean(firstText && META_RE.test(firstText.textContent));
      var hasIdPrefix = ID_PREFIX_RE.test(rawId);

      // Promote if attached to ==highlight==, or id starts with agent-/note-/ann-, or body starts with [agent/note/author...]
      if (!mark && !hasIdPrefix && !hasMetaPrefix) {
        return;
      }

      counter += 1;
      var parsed = buildBodyFragment(fnLi, rawId);
      var meta = parsed.meta;
      var panelId = "gd-ann-panel-" + counter;

      var trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "gd-ann-trigger gd-ann-role--" + meta.role + " gd-ann-kind--" + meta.kind;
      trigger.setAttribute("aria-expanded", "false");
      trigger.setAttribute("aria-controls", panelId);
      trigger.dataset.fnId = targetId;

      var quoteText = "";
      if (mark) {
        quoteText = (mark.textContent || "").replace(/\s+/g, " ").trim();
        while (mark.firstChild) {
          trigger.appendChild(mark.firstChild);
        }
        var dot = document.createElement("span");
        dot.className = "gd-ann-dot";
        dot.setAttribute("aria-hidden", "true");
        trigger.appendChild(dot);
        trigger.title = "点击展开" + meta.roleLabel + (meta.kindLabel ? " · " + meta.kindLabel : "");

        // Remove any whitespace node between mark and sup
        while (mark.nextSibling && mark.nextSibling !== sup) {
          var between = mark.nextSibling;
          if (between.nodeType === Node.TEXT_NODE && /^\s*$/.test(between.textContent)) {
            between.remove();
          } else {
            break;
          }
        }
        mark.replaceWith(trigger);
        sup.remove();
      } else {
        trigger.classList.add("gd-ann-trigger--chip");
        var chipText = meta.roleLabel + (meta.kindLabel && meta.kindLabel !== "批注" ? "·" + meta.kindLabel : "");
        trigger.textContent = chipText;
        trigger.title = "点击展开" + meta.roleLabel + "批注";
        sup.replaceWith(trigger);
      }

      // Build collapsible inline card
      var panel = document.createElement("aside");
      panel.id = panelId;
      panel.className = "gd-ann-panel gd-ann-role--" + meta.role + " gd-ann-kind--" + meta.kind;
      panel.setAttribute("role", "note");
      panel.setAttribute("aria-hidden", "true");
      panel.setAttribute("inert", "");
      panel.dataset.open = "false";

      var inner = document.createElement("div");
      inner.className = "gd-ann-panel-inner";

      var card = document.createElement("div");
      card.className = "gd-ann-card";

      var header = document.createElement("div");
      header.className = "gd-ann-head";

      var headLeft = document.createElement("div");
      headLeft.className = "gd-ann-head-left";

      var badge = document.createElement("span");
      badge.className = "gd-ann-badge";
      badge.textContent = meta.kindLabel ? meta.roleLabel + " · " + meta.kindLabel : meta.roleLabel;
      headLeft.appendChild(badge);

      if (quoteText) {
        var quoteEl = document.createElement("span");
        quoteEl.className = "gd-ann-quote";
        quoteEl.textContent = "“" + quoteText + "”";
        headLeft.appendChild(quoteEl);
      }

      var headRight = document.createElement("div");
      headRight.className = "gd-ann-head-right";

      if (meta.date) {
        var dateEl = document.createElement("time");
        dateEl.className = "gd-ann-date";
        dateEl.textContent = meta.date;
        headRight.appendChild(dateEl);
      }

      var closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "gd-ann-close";
      closeBtn.setAttribute("aria-label", "收起批注");
      closeBtn.innerHTML = "&times;";
      headRight.appendChild(closeBtn);

      header.appendChild(headLeft);
      header.appendChild(headRight);
      card.appendChild(header);
      card.appendChild(parsed.body);
      inner.appendChild(card);
      panel.appendChild(inner);

      var stack = getOrCreateStack(trigger, article);
      stack.appendChild(panel);

      var entry = {
        id: targetId,
        rawId: rawId,
        trigger: trigger,
        panel: panel,
        open: false,
        setOpen: function (next) {
          this.open = Boolean(next);
          this.trigger.setAttribute("aria-expanded", this.open ? "true" : "false");
          this.trigger.classList.toggle("is-open", this.open);
          this.panel.dataset.open = this.open ? "true" : "false";
          this.panel.setAttribute("aria-hidden", this.open ? "false" : "true");
          if (this.open) {
            this.panel.removeAttribute("inert");
          } else {
            this.panel.setAttribute("inert", "");
          }
          syncToolbar();
        }
      };

      trigger.addEventListener("click", function () {
        entry.setOpen(!entry.open);
      });

      closeBtn.addEventListener("click", function () {
        entry.setOpen(false);
        trigger.focus();
      });

      panel.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && entry.open) {
          entry.setOpen(false);
          trigger.focus();
        }
      });

      trigger.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && entry.open) {
          entry.setOpen(false);
        }
      });

      items.push(entry);
      promotedLis.add(fnLi);
    });

    if (items.length === 0) {
      return;
    }

    // Hide promoted footnote rows; hide entire footnotes section if none remain,
    // otherwise renumber remaining standard footnotes sequentially (1, 2, ...).
    promotedLis.forEach(function (li) {
      li.hidden = true;
      li.dataset.gdPromoted = "1";
    });
    var remaining = Array.prototype.slice.call(
      footnotesBox.querySelectorAll("ol > li:not([data-gd-promoted='1'])")
    );
    if (remaining.length === 0) {
      footnotesBox.hidden = true;
    } else {
      remaining.forEach(function (li, idx) {
        var num = String(idx + 1);
        li.setAttribute("value", num);
        if (li.id) {
          var escaped = CSS.escape ? CSS.escape(li.id) : li.id;
          var backLinks = article.querySelectorAll("sup a.footnote-ref[href='#" + escaped + "']");
          backLinks.forEach(function (a) {
            a.textContent = num;
          });
        }
      });
    }

    // Wire up page-level "N 条批注 · 展开全部" toggle
    var toolbar = article.querySelector("[data-gd-ann-toolbar]");
    var toggleAllBtn = article.querySelector("[data-gd-ann-toggle-all]");

    function syncToolbar() {
      if (!toggleAllBtn) {
        return;
      }
      var allOpen = items.every(function (it) {
        return it.open;
      });
      toggleAllBtn.setAttribute("aria-pressed", allOpen ? "true" : "false");
      toggleAllBtn.textContent = items.length + " 条批注 · " + (allOpen ? "收起全部" : "展开全部");
    }

    if (toolbar && toggleAllBtn) {
      toolbar.hidden = false;
      syncToolbar();
      toggleAllBtn.addEventListener("click", function () {
        var allOpen = items.every(function (it) {
          return it.open;
        });
        items.forEach(function (it) {
          it.setOpen(!allOpen);
        });
      });
    }

    // Deep-link hash support (#fn:agent-1 or #ann:agent-1)
    function openFromHash() {
      var h = decodeURIComponent((window.location.hash || "").slice(1));
      if (!h) {
        return;
      }
      var match = items.find(function (it) {
        return it.id === h || "ann:" + it.rawId === h;
      });
      if (match) {
        match.setOpen(true);
        match.trigger.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }

    openFromHash();
    window.addEventListener("hashchange", openFromHash);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAnnotations);
  } else {
    initAnnotations();
  }
})();
