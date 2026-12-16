(function () {
  function isVisible(el) {
    if (!el || el.disabled) return false;
    var style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return false;
    return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
  }

  function setVal(el, val) {
    if (!el || val == null || val === "") return false;
    var tag = (el.tagName || "").toLowerCase();
    var str = String(val);
    el.focus();

    if (tag === "select") {
      var opts = el.options || [];
      var target = str.trim().toLowerCase();
      for (var i = 0; i < opts.length; i++) {
        var oVal = (opts[i].value || "").trim().toLowerCase();
        var oTxt = (opts[i].textContent || "").trim().toLowerCase();
        if (oVal === target || oTxt === target || oTxt.indexOf(target) !== -1) {
          el.value = opts[i].value;
          el.dispatchEvent(new Event("change", { bubbles: true }));
          return true;
        }
      }
      return false;
    }

    var proto = tag === "textarea"
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
    var desc = Object.getOwnPropertyDescriptor(proto, "value");
    if (desc && desc.set) {
      desc.set.call(el, str);
    } else {
      el.value = str;
    }
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new Event("blur", { bubbles: true }));
    return true;
  }

  function getLabelText(el) {
    var parts = [];
    if (el.id) {
      var lbl = document.querySelector('label[for="' + el.id.replace(/"/g, '\\"') + '"]');
      if (lbl) parts.push(lbl.textContent);
    }
    var parentLbl = el.closest("label");
    if (parentLbl) parts.push(parentLbl.textContent);
    var td = el.closest("td,div,section");
    if (td && td.previousElementSibling) {
      parts.push(td.previousElementSibling.textContent);
    }
    parts.push(el.getAttribute("placeholder") || "");
    parts.push(el.getAttribute("aria-label") || "");
    parts.push(el.name || "");
    parts.push(el.id || "");
    return parts.join(" ").toLowerCase();
  }

  function findByKeywords(keywords) {
    var inputs = document.querySelectorAll("input:not([type=hidden]):not([type=submit]):not([type=button]), textarea, select");
    for (var i = 0; i < inputs.length; i++) {
      var el = inputs[i];
      if (!isVisible(el)) continue;
      var txt = getLabelText(el);
      var matched = true;
      for (var k = 0; k < keywords.length; k++) {
        if (txt.indexOf(keywords[k].toLowerCase()) === -1) {
          matched = false;
          break;
        }
      }
      if (matched) return el;
    }
    return null;
  }

  function cssSelector(el) {
    if (!el || el.nodeType !== 1) return "";
    if (el.id) return "#" + CSS.escape(el.id);
    if (el.name) {
      var byName = el.tagName.toLowerCase() + '[name="' + el.name.replace(/"/g, '\\"') + '"]';
      if (document.querySelectorAll(byName).length === 1) return byName;
    }
    var path = [];
    var cur = el;
    while (cur && cur.nodeType === 1 && cur !== document.body) {
      var sel = cur.tagName.toLowerCase();
      var sibs = cur.parentNode ? cur.parentNode.children : [];
      var idx = 1;
      for (var i = 0; i < sibs.length; i++) {
        if (sibs[i] === cur) break;
        if (sibs[i].tagName === cur.tagName) idx++;
      }
      if (sibs.length > 1) sel += ":nth-of-type(" + idx + ")";
      path.unshift(sel);
      cur = cur.parentNode;
    }
    return path.join(" > ");
  }

  window.__bdrisHelper = {
    setVal: setVal,
    findByKeywords: findByKeywords,
    cssSelector: cssSelector
  };
})();
