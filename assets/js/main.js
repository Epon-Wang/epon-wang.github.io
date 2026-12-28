/*
 * Behaviour for epon-wang.github.io. Plain JavaScript, no dependencies.
 * Loaded from <head> so the theme is applied before the first paint.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");

  /* ---------- Theme: light (the default) or dark; the button switches between the two ---------- */

  var theme = "light";
  try {
    if (localStorage.getItem("theme") === "dark") theme = "dark";
  } catch (e) {
    /* storage unavailable: stay with the default */
  }

  function applyTheme() {
    root.setAttribute("data-theme", theme);
  }

  function toggleTheme() {
    theme = theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("theme", theme);
    } catch (e) {
      /* not remembered for the next visit */
    }
    root.classList.add("transition");
    setTimeout(function () {
      root.classList.remove("transition");
    }, 500);
    applyTheme();
  }

  applyTheme();

  /* ---------- Everything below needs the page content ---------- */

  document.addEventListener("DOMContentLoaded", function () {
    var themeToggle = document.getElementById("theme-toggle");
    if (themeToggle) themeToggle.addEventListener("click", toggleTheme);

    var year = document.getElementById("year");
    if (year) year.textContent = new Date().getFullYear();

    initNavMenu();
    initScrollWidgets();
    initZoom();
    document.querySelectorAll(".about > p").forEach(keepLastWordsTogether);
    loadList("news-list", "news list", renderNews, hideNews);
    loadList("publication-list", "publication list", renderPaper);
  });

  /* Hamburger menu on phones. */
  function initNavMenu() {
    var button = document.querySelector(".nav-toggle");
    var menu = document.getElementById("nav-menu");
    if (!button || !menu) return;
    button.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      button.setAttribute("aria-expanded", String(open));
    });
    /* "Publications" jumps to a section of the same page, so nothing reloads: close the phone menu ourselves. */
    menu.addEventListener("click", function (event) {
      if (!event.target.closest("a")) return;
      menu.classList.remove("open");
      button.setAttribute("aria-expanded", "false");
    });
  }

  /* Reading-progress line under the navbar and the back-to-top button. */
  function initScrollWidgets() {
    var progress = document.getElementById("progress");
    var toTop = document.getElementById("back-to-top");

    function update() {
      var scrolled = window.scrollY;
      if (progress) {
        progress.max = Math.max(root.scrollHeight - window.innerHeight, 1);
        progress.value = scrolled;
      }
      if (toTop) toTop.classList.toggle("show", scrolled >= 1);
    }

    if (toTop) {
      toTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("load", update);
    update();
  }

  /* Click an image marked data-zoomable to enlarge it; click, scroll or press Esc to close. */
  function initZoom() {
    var overlay = document.createElement("div");
    overlay.className = "zoom-overlay";
    var active = null;
    var openedAt = 0;

    function open(img) {
      var rect = img.getBoundingClientRect();
      var viewW = root.clientWidth;
      var viewH = root.clientHeight;
      var scale = Math.min(
        Math.min(Math.max(rect.width, img.naturalWidth), viewW) / rect.width,
        Math.min(Math.max(rect.height, img.naturalHeight), viewH) / rect.height
      );
      var dx = (viewW - rect.width) / 2 - rect.left;
      var dy = (viewH - rect.height) / 2 - rect.top;

      active = img;
      openedAt = window.scrollY;
      document.body.appendChild(overlay);
      overlay.offsetWidth; // flush styles so the fade-in animates
      overlay.classList.add("show");
      img.classList.add("zoomed");
      img.style.transform = "translate(" + dx + "px, " + dy + "px) scale(" + scale + ")";
    }

    function close() {
      if (!active) return;
      var img = active;
      active = null;
      overlay.classList.remove("show");
      img.style.transform = "";
      setTimeout(function () {
        if (active === img) return; // reopened in the meantime
        img.classList.remove("zoomed");
        if (!active) overlay.remove();
      }, 300);
    }

    document.addEventListener("click", function (event) {
      if (active) {
        close();
      } else if (event.target.matches && event.target.matches("img[data-zoomable]")) {
        open(event.target);
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") close();
    });
    window.addEventListener(
      "scroll",
      function () {
        if (active && Math.abs(window.scrollY - openedAt) > 40) close();
      },
      { passive: true }
    );
    window.addEventListener("resize", close);
  }

  /* ---------- Lists built from the files in data/: news.json and publications.json ---------- */

  function element(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function externalLink(url, className, text) {
    var link = element("a", className, text);
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener";
    return link;
  }

  /*
   * Ties the last two words of a paragraph together (with a no-break space), so its last line never holds a single
   * word. Browsers that know "text-wrap: pretty" take care of this themselves and are left alone.
   */
  var wrapsPrettily = !!(window.CSS && CSS.supports && CSS.supports("text-wrap", "pretty"));

  function keepLastWordsTogether(node) {
    var last = node.lastChild;
    if (wrapsPrettily || !last || last.nodeType !== Node.TEXT_NODE) return;
    last.nodeValue = last.nodeValue.replace(/\s+(\S+)\s*$/, "\u00a0$1");
  }

  /* One author: a link when "url" is given, bold when "me" is true, "mark" (* or †) raised after the name. */
  function renderAuthor(author) {
    var node = author.url ? externalLink(author.url, "", author.name) : document.createTextNode(author.name || "");
    if (author.me) {
      var strong = element("strong");
      strong.appendChild(node);
      node = strong;
    }
    if (author.mark) {
      if (node.nodeType === Node.TEXT_NODE) {
        var wrapper = document.createDocumentFragment();
        wrapper.appendChild(node);
        wrapper.appendChild(element("sup", "", author.mark));
        return wrapper;
      }
      node.appendChild(element("sup", "", author.mark));
    }
    return node;
  }

  /* One entry of data/publications.json -> one <li>. */
  function renderPaper(paper) {
    var item = element("li");
    var preview = item.appendChild(element("div", "preview"));
    var info = item.appendChild(element("div", "info"));
    var title = paper.title || "";

    if (paper.image) {
      var img = preview.appendChild(element("img"));
      img.src = paper.image;
      img.alt = title.split(":")[0] + " preview";
      img.setAttribute("data-zoomable", "");
    }

    info.appendChild(element("div", "title", title));

    /* "A", "A and B", or "A, B, and C". */
    var authors = paper.authors || [];
    var authorLine = info.appendChild(element("div", "author"));
    authors.forEach(function (author, i) {
      if (i > 0) {
        var last = i === authors.length - 1;
        var separator = authors.length === 2 ? " and " : last ? ", and " : ", ";
        authorLine.appendChild(document.createTextNode(separator));
      }
      authorLine.appendChild(renderAuthor(author));
    });

    info.appendChild(element("div", "periodical")).appendChild(element("em", "", paper.venue));

    /* Always the same three buttons; one without a link is greyed out. */
    var links = info.appendChild(element("div", "links"));
    [
      ["arXiv", paper.arxiv],
      ["Website", paper.website],
      ["Code", paper.code],
    ].forEach(function (entry) {
      if (entry[1]) {
        links.appendChild(externalLink(entry[1], "btn", entry[0]));
      } else {
        var disabled = links.appendChild(element("span", "btn disabled", entry[0]));
        disabled.title = "Not available yet";
      }
    });

    return item;
  }

  /* Adds text to a node, turning every [words](address) in it into a link. Everything else is shown as written. */
  function appendTextWithLinks(parent, text) {
    var pattern = /\[([^\]]+)\]\(([^)\s]+)\)/g;
    var end = 0;
    var match;
    while ((match = pattern.exec(text))) {
      var url = match[2];
      /* Web and mail addresses and paths within the site become links; anything else stays as text. */
      if (/^[a-z][a-z0-9+.-]*:/i.test(url) && !/^(https?|mailto):/i.test(url)) continue;
      parent.appendChild(document.createTextNode(text.slice(end, match.index)));
      parent.appendChild(externalLink(url, "", match[1]));
      end = pattern.lastIndex;
    }
    parent.appendChild(document.createTextNode(text.slice(end)));
  }

  /* One entry of data/news.json -> one <li>: the date, then the text. */
  function renderNews(entry) {
    var item = element("li");
    item.appendChild(element("span", "date", entry.date));
    var text = item.appendChild(element("span", "text"));
    appendTextWithLinks(text, entry.text || "");
    keepLastWordsTogether(text);
    return item;
  }

  /* With no news in the file, the heading goes too. */
  function hideNews(list) {
    list.hidden = true;
    var heading = document.getElementById("news");
    if (heading) heading.hidden = true;
  }

  /*
   * Fills the list that has this id from the JSON file named in its data-src attribute, one renderItem() per
   * entry. "what" names the list in the message shown on the page when the file cannot be read.
   */
  function loadList(listId, what, renderItem, whenEmpty) {
    var list = document.getElementById(listId);
    if (!list) return;
    var source = list.getAttribute("data-src");

    /* "no-cache" makes the browser check for a newer file, so an edit shows up on the next visit. */
    fetch(source, { cache: "no-cache" })
      .then(function (response) {
        if (!response.ok) throw new Error("the server answered " + response.status);
        return response.json();
      })
      .then(function (entries) {
        if (!Array.isArray(entries)) throw new Error("the file must be a list: [ { ... }, { ... } ]");
        /* Build every entry before showing any, so a broken entry does not leave half a list. */
        var items = entries.map(renderItem);
        items.forEach(function (item) {
          list.appendChild(item);
        });
        if (!items.length && whenEmpty) whenEmpty(list);
      })
      .catch(function (error) {
        /* Say what went wrong on the page, so a typo in the file is noticed. */
        var message =
          location.protocol === "file:"
            ? "The " +
              what +
              " is read from " +
              source +
              ", which browsers only allow when the page is served over http. " +
              'Run "python3 -m http.server 8000" in the site folder and open http://localhost:8000.'
            : "The " + what + " could not be read from " + source + ": " + error.message;
        list.insertAdjacentElement("afterend", element("p", "load-error", message));
      })
      .then(showAddressedSection);
  }

  /*
   * A visit to an address ending in #publications (the 404 page links to it): the browser jumps to the section
   * before the lists have arrived, and they then push it down the page. So jump again once a list is in place.
   * Only on a fresh visit; after a reload or "back" the browser puts the page where the reader left it.
   */
  function showAddressedSection() {
    var visit = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    if (!location.hash || !visit || visit.type !== "navigate") return;
    var section = document.getElementById(location.hash.slice(1));
    if (section) section.scrollIntoView();
  }
})();
