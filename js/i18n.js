// ============================================
// i18n.js - Bilingual UI (English / 繁體中文)
// Dependencies: none. Load before the other page scripts.
//
// Design notes
// ------------
// English is the source of truth: the HTML already contains it. A language
// pack is a lookup table keyed by the *exact* trimmed English text, so adding
// a translation never means editing the markup of 25 pages.
//
// Only whole text nodes are replaced. A node whose text is "Cart" is swapped;
// a node like "Your cart has " (half of a sentence split by a <strong>) is
// left alone, because a partial match would produce broken bilingual text.
//
// The original text of every node is captured once, so switching back to
// English restores the file's exact wording, including the whitespace around
// inline icons.
// ============================================

(function (global) {
    'use strict';

    var STORAGE_KEY = 'ss_lang';
    var FALLBACK_LANG = 'en';
    var SUPPORTED = ['en', 'zh-HK'];

    // Per-language, per-page tables: dict['zh-HK']['index']['Cart'] = '購物車'
    var dict = {};

    var textEntries = [];      // { node, original }
    var attrEntries = [];      // { el, attr, original }
    var seenNodes = null;      // WeakSet: never re-capture (and never re-read) a node
    var seenAttrs = null;      // WeakMap: element -> { attr: true }
    var originalTitle = null;  // <title> is outside <body>, so it is handled apart
    var mounted = false;

    var TRANSLATABLE_ATTRS = ['placeholder', 'alt', 'title', 'aria-label'];
    var SKIP_TAGS = {
        SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CODE: 1, PRE: 1
    };

    // ---------- helpers ----------

    function normalize(text) {
        return (text || '').replace(/\s+/g, ' ').trim();
    }

    function splitWhitespace(text) {
        var match = /^(\s*)([\s\S]*?)(\s*)$/.exec(text || '');
        return { lead: match[1], body: match[2], tail: match[3] };
    }

    function pageKey() {
        var name = (global.location.pathname.split('/').pop() || 'index.html');
        return name.replace(/\.html$/i, '') || 'index';
    }

    function detectLang() {
        var stored = null;
        try {
            stored = global.localStorage.getItem(STORAGE_KEY);
        } catch (error) {
            stored = null;
        }
        if (stored && SUPPORTED.indexOf(stored) !== -1) {
            return stored;
        }
        var browser = (global.navigator.language || FALLBACK_LANG).toLowerCase();
        return browser.indexOf('zh') === 0 ? 'zh-HK' : FALLBACK_LANG;
    }

    // ---------- capture ----------

    function shouldSkip(node) {
        var parent = node.parentNode;
        if (!parent || !parent.tagName) {
            return true;
        }
        if (SKIP_TAGS[parent.tagName.toUpperCase()]) {
            return true;
        }
        if (parent.closest && parent.closest('[data-i18n-skip]')) {
            return true;
        }
        return false;
    }

    /**
     * Capture newly rendered nodes. Safe to call repeatedly: the grid is
     * rebuilt on every filter change, and those cards must be translatable
     * without re-reading the originals (which may already be Chinese).
     */
    function capture() {
        if (!global.document.body) {
            return;
        }
        if (!seenNodes) {
            seenNodes = new WeakSet();
            seenAttrs = new WeakMap();
        }
        if (originalTitle === null) {
            originalTitle = global.document.title;
        }

        var walker = global.document.createTreeWalker(
            global.document.body,
            global.NodeFilter.SHOW_TEXT,
            null,
            false
        );

        var node;
        while ((node = walker.nextNode())) {
            if (seenNodes.has(node)) {
                continue;
            }
            var raw = node.nodeValue;
            if (!raw || !normalize(raw) || shouldSkip(node)) {
                continue;
            }
            seenNodes.add(node);
            textEntries.push({ node: node, original: raw });
        }

        var selector = TRANSLATABLE_ATTRS.map(function (name) {
            return '[' + name + ']';
        }).join(',');

        Array.prototype.forEach.call(global.document.querySelectorAll(selector), function (el) {
            if (el.closest && el.closest('[data-i18n-skip]')) {
                return;
            }
            var done = seenAttrs.get(el) || {};
            TRANSLATABLE_ATTRS.forEach(function (name) {
                if (el.hasAttribute(name) && !done[name]) {
                    done[name] = true;
                    attrEntries.push({ el: el, attr: name, original: el.getAttribute(name) });
                }
            });
            seenAttrs.set(el, done);
        });
    }

    // ---------- apply ----------

    function translate(lang, text) {
        if (lang === FALLBACK_LANG) {
            return null;
        }
        var packs = dict[lang] || {};
        var key = normalize(text);

        // A page table wins over the shared chrome (navbar, footer), so a page
        // can override "Cart" with something more specific if it ever needs to.
        var pageTable = packs[pageKey()] || {};
        if (pageTable[key]) {
            return pageTable[key];
        }
        var commonTable = packs.common || {};
        if (commonTable[key]) {
            return commonTable[key];
        }

        // Labels glued to their value in one text node: "Total: HK$309.00",
        // "Order Number:ORD123", "Recipient: Alice | 9123 4567". Translate the
        // label that ends with a colon and leave the value untouched — the
        // value is data, and splitting it in every renderer would never end.
        var glued = /^([A-Za-z][A-Za-z \/&'’\-]{1,28}:)\s*(.+)$/.exec(key);
        if (glued) {
            var label = pageTable[glued[1]] || commonTable[glued[1]];
            if (label) {
                return label + ' ' + glued[2];
            }
        }

        return null;
    }

    function apply(lang) {
        if (!global.document.body) {
            return;
        }
        capture();

        var target = lang || detectLang();
        var translatedCount = 0;

        textEntries.forEach(function (entry) {
            if (!entry.node.parentNode) {
                return; // the card was re-rendered and this node is gone
            }
            var parts = splitWhitespace(entry.original);
            var value = translate(target, parts.body);
            var next = value
                ? parts.lead + value + parts.tail
                : entry.original;
            if (entry.node.nodeValue !== next) {
                entry.node.nodeValue = next;
            }
        });

        attrEntries.forEach(function (entry) {
            var value = translate(target, entry.original);
            entry.el.setAttribute(entry.attr, value || entry.original);
        });

        if (originalTitle) {
            global.document.title = translate(target, originalTitle) || originalTitle;
        }

        global.document.documentElement.lang = target === 'zh-HK' ? 'zh-Hant-HK' : 'en';
        global.document.documentElement.setAttribute('data-lang', target);
        updateToggle(target);

        try {
            global.localStorage.setItem(STORAGE_KEY, target);
        } catch (error) {
            /* private mode: the choice simply does not persist */
        }

        if (global.console && console.debug) {
            console.debug('[i18n] ' + target + ' applied to ' + translatedCount + ' text node(s)');
        }
        return translatedCount;
    }

    // ---------- language switcher ----------

    function toggleLabel(lang) {
        return lang === 'zh-HK' ? 'EN' : '中文';
    }

    function updateToggle(lang) {
        var button = global.document.querySelector('.lang-toggle');
        if (button) {
            button.textContent = toggleLabel(lang);
            button.setAttribute(
                'aria-label',
                lang === 'zh-HK' ? 'Switch to English' : '切換至中文'
            );
            button.setAttribute('title', lang === 'zh-HK' ? 'English' : '繁體中文');
        }
    }

    function setLang(lang) {
        if (SUPPORTED.indexOf(lang) === -1) {
            lang = FALLBACK_LANG;
        }
        apply(lang);
        var event;
        try {
            event = new CustomEvent('ss:languagechange', { detail: { lang: lang } });
        } catch (error) {
            event = global.document.createEvent('CustomEvent');
            event.initCustomEvent('ss:languagechange', true, true, { lang: lang });
        }
        global.document.dispatchEvent(event);
    }

    function mountToggle() {
        // The navbar is rebuilt by ui.js on some pages, so check the DOM rather
        // than a flag: a stale boolean would leave those pages without a toggle.
        if (global.document.querySelector('.lang-toggle')) {
            return;
        }

        var menu = global.document.querySelector('.navbar-menu');

        // Fall back to the navbar itself on pages with a custom header
        var host = menu || global.document.querySelector('.navbar-container');
        if (!host) {
            return;
        }

        var wrapper = global.document.createElement(menu ? 'li' : 'span');
        wrapper.className = 'lang-switch';

        var button = global.document.createElement('button');
        button.type = 'button';
        button.className = 'lang-toggle';
        button.addEventListener('click', function () {
            setLang(detectLang() === 'zh-HK' ? 'en' : 'zh-HK');
        });

        wrapper.appendChild(button);
        host.appendChild(wrapper);
    }

    // ---------- public API ----------

    var SS_I18N = {
        /** Register one page's table for a language. */
        register: function (lang, page, table) {
            if (!dict[lang]) {
                dict[lang] = {};
            }
            dict[lang][page] = dict[lang][page] || {};
            Object.keys(table || {}).forEach(function (key) {
                dict[lang][page][key] = table[key];
            });
            return SS_I18N;
        },

        /** Current language code. */
        lang: detectLang,

        /** Switch language and re-render. */
        set: setLang,

        /** Switch between English and Chinese. */
        toggle: function () {
            setLang(detectLang() === 'zh-HK' ? 'en' : 'zh-HK');
        },

        /** Re-apply after injecting dynamic content. */
        apply: function () {
            return apply(detectLang());
        },

        /**
         * Re-mount the switcher and re-translate. Call after anything that
         * rebuilds a chunk of the DOM (ui.js regenerates the navbar).
         */
        refresh: function () {
            mountToggle();
            return apply(detectLang());
        },

        /** Look up a single string (for JS-generated markup). */
        t: function (text, fallback) {
            var value = translate(detectLang(), text);
            return value || fallback || text;
        },

        supported: SUPPORTED.slice()
    };

    global.SS_I18N = SS_I18N;

    /**
     * Re-translate whenever new nodes are inserted.
     *
     * Every renderer used to need its own SS_I18N.apply() call, and the ones
     * that forgot stayed English (orders tables, wishlist cards, sales admin
     * panels…). Watching childList only — never characterData — means the
     * writes apply() performs cannot feed the observer and loop.
     */
    function watchDom() {
        if (!global.MutationObserver || !global.document.body) {
            return;
        }

        var scheduled = false;
        var observer = new global.MutationObserver(function (mutations) {
            if (scheduled) {
                return;
            }
            for (var i = 0; i < mutations.length; i++) {
                if (mutations[i].addedNodes && mutations[i].addedNodes.length) {
                    scheduled = true;
                    global.setTimeout(function () {
                        scheduled = false;
                        apply(detectLang());
                    }, 40);
                    return;
                }
            }
        });

        observer.observe(global.document.body, { childList: true, subtree: true });
    }

    function boot() {
        mountToggle();
        apply(detectLang());
        watchDom();
    }

    if (global.document.readyState === 'loading') {
        global.document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }

})(window);
