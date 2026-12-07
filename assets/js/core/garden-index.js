// OpenAI News-style column index: instant category tabs (on home), filter drawer, sort, and grid/list view switch.
(function () {
  var VIEW_KEY = "gd-index-view";

  function initIndex() {
    var root = document.querySelector("[data-gd-index]");
    if (!root) {
      return;
    }

    var isHome = root.dataset.isHome === "1";
    var feed = root.querySelector("[data-gd-feed]");
    if (!feed) {
      return;
    }

    var heading = root.querySelector("[data-gd-heading]");
    var items = Array.prototype.slice.call(feed.querySelectorAll("[data-gd-item]"));
    var tabs = Array.prototype.slice.call(root.querySelectorAll("[data-gd-tab]"));
    var sortSelect = root.querySelector("[data-gd-sort]");
    var viewBtns = Array.prototype.slice.call(root.querySelectorAll("[data-gd-view]"));
    var filterToggle = root.querySelector("[data-gd-filter-toggle]");
    var filterDrawer = root.querySelector("[data-gd-filter-drawer]");
    var filterCountEl = root.querySelector("[data-gd-filter-count]");
    var statusChips = Array.prototype.slice.call(root.querySelectorAll("[data-gd-status]"));
    var flagChips = Array.prototype.slice.call(root.querySelectorAll("[data-gd-flag]"));
    var tagChips = Array.prototype.slice.call(root.querySelectorAll("[data-gd-tag]"));
    var resetBtns = Array.prototype.slice.call(root.querySelectorAll("[data-gd-reset]"));
    var emptyEl = root.querySelector("[data-gd-empty]");

    var state = {
      section: root.dataset.defaultSection || "all",
      status: "all",
      flag: "all",
      tag: "all",
      sort: "date-desc",
      view: "grid"
    };

    try {
      var savedView = window.localStorage.getItem(VIEW_KEY);
      if (savedView === "grid" || savedView === "list") {
        state.view = savedView;
      }
    } catch (e) {
      // Ignore storage failures
    }

    if (isHome) {
      var params = new URLSearchParams(window.location.search);
      var colParam = params.get("col");
      if (colParam && tabs.some(function (t) { return t.dataset.gdTab === colParam; })) {
        state.section = colParam;
      }
    }

    function applyView(view) {
      state.view = view === "list" ? "list" : "grid";
      feed.classList.toggle("gd-feed--grid", state.view === "grid");
      feed.classList.toggle("gd-feed--list", state.view === "list");
      viewBtns.forEach(function (btn) {
        var active = btn.dataset.gdView === state.view;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });
      try {
        window.localStorage.setItem(VIEW_KEY, state.view);
      } catch (e) {
        // Ignore storage failures
      }
    }

    function updateFilterBadge() {
      if (!filterCountEl) {
        return;
      }
      var count = 0;
      if (state.status !== "all") count += 1;
      if (state.flag !== "all") count += 1;
      if (state.tag !== "all") count += 1;
      if (count > 0) {
        filterCountEl.textContent = String(count);
        filterCountEl.hidden = false;
      } else {
        filterCountEl.hidden = true;
      }
    }

    function setChipActive(list, attr, val) {
      list.forEach(function (btn) {
        btn.classList.toggle("is-active", btn.dataset[attr] === val);
      });
    }

    function render() {
      var sorted = items.slice().sort(function (a, b) {
        if (state.sort === "updated-desc") {
          return Number(b.dataset.updated || 0) - Number(a.dataset.updated || 0);
        }
        if (state.sort === "date-asc") {
          return Number(a.dataset.date || 0) - Number(b.dataset.date || 0);
        }
        if (state.sort === "title-asc") {
          return (a.dataset.title || "").localeCompare(b.dataset.title || "", "zh-Hans-CN");
        }
        return Number(b.dataset.date || 0) - Number(a.dataset.date || 0);
      });

      var visible = 0;
      sorted.forEach(function (el) {
        var ok = true;
        if (isHome && state.section !== "all" && el.dataset.section !== state.section) {
          ok = false;
        }
        if (ok && state.status !== "all" && el.dataset.status !== state.status) {
          ok = false;
        }
        if (ok && state.flag === "annotated" && el.dataset.annotated !== "1") {
          ok = false;
        }
        if (ok && state.flag === "external" && el.dataset.external !== "1") {
          ok = false;
        }
        if (ok && state.tag !== "all") {
          var tags = (el.dataset.tags || "").split(",").filter(Boolean);
          if (tags.indexOf(state.tag) === -1) {
            ok = false;
          }
        }
        el.hidden = !ok;
        if (ok) visible += 1;
        feed.appendChild(el);
      });

      if (emptyEl) {
        emptyEl.hidden = visible > 0;
      }

      if (isHome) {
        tabs.forEach(function (tab) {
          var active = tab.dataset.gdTab === state.section;
          tab.classList.toggle("is-active", active);
          if (active) {
            tab.setAttribute("aria-current", "page");
            if (heading && tab.dataset.gdLabel) {
              heading.textContent = tab.dataset.gdLabel;
            }
          } else {
            tab.removeAttribute("aria-current");
          }
        });
      }

      setChipActive(statusChips, "gdStatus", state.status);
      setChipActive(flagChips, "gdFlag", state.flag);
      setChipActive(tagChips, "gdTag", state.tag);
      updateFilterBadge();
    }

    if (isHome) {
      tabs.forEach(function (tab) {
        tab.addEventListener("click", function (e) {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
            return;
          }
          e.preventDefault();
          state.section = tab.dataset.gdTab || "all";
          var url = new URL(window.location.href);
          if (state.section === "all") {
            url.searchParams.delete("col");
          } else {
            url.searchParams.set("col", state.section);
          }
          window.history.replaceState(null, "", url.toString());
          render();
        });
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener("change", function () {
        state.sort = sortSelect.value;
        render();
      });
    }

    viewBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyView(btn.dataset.gdView);
      });
    });

    if (filterToggle && filterDrawer) {
      filterToggle.addEventListener("click", function () {
        var next = filterDrawer.hidden;
        filterDrawer.hidden = !next;
        filterToggle.setAttribute("aria-expanded", next ? "true" : "false");
        filterToggle.classList.toggle("is-active", next);
      });
    }

    statusChips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        state.status = chip.dataset.gdStatus || "all";
        render();
      });
    });

    flagChips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        state.flag = chip.dataset.gdFlag || "all";
        render();
      });
    });

    tagChips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        state.tag = chip.dataset.gdTag || "all";
        render();
      });
    });

    resetBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (isHome) {
          state.section = "all";
          var url = new URL(window.location.href);
          url.searchParams.delete("col");
          window.history.replaceState(null, "", url.toString());
        }
        state.status = "all";
        state.flag = "all";
        state.tag = "all";
        render();
      });
    });

    applyView(state.view);
    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initIndex);
  } else {
    initIndex();
  }
})();
