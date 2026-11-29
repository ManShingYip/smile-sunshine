/* ========================================================
   icons.js — Lucide icon helpers (zero-emoji policy)
   Requires lucide UMD loaded first.
   ======================================================== */

(function () {
    'use strict';

    var DEFAULT_CLASS = 'icon';

    /**
     * Build an icon placeholder. Lucide replaces <i data-lucide> with an <svg>.
     * @param {string} name  Lucide icon name, e.g. "shopping-bag"
     * @param {string} [cls] Extra classes
     * @returns {string} HTML string
     */
    function icon(name, cls) {
        var classes = DEFAULT_CLASS + (cls ? ' ' + cls : '');
        return '<i data-lucide="' + name + '" class="' + classes + '"></i>';
    }

    /**
     * Render any pending <i data-lucide> in the document.
     * Safe to call when lucide failed to load (CDN blocked) — it just no-ops.
     */
    function refreshIcons(root) {
        if (!window.lucide || typeof window.lucide.createIcons !== 'function') {
            return;
        }
        try {
            window.lucide.createIcons({
                nameAttr: 'data-lucide',
                attrs: { 'stroke-width': 1.75 },
                root: root || document.body
            });
        } catch (error) {
            // 舊版 lucide 不支援 root 參數，退回全文件渲染
            try {
                window.lucide.createIcons();
            } catch (ignored) {
                /* 靜默失敗：沒有圖示總好過整頁爆掉 */
            }
        }
    }

    window.icon = icon;
    window.refreshIcons = refreshIcons;

    // 動態插入的 HTML（購物車、訂單列表、評價）會自動補上圖示
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
            refreshIcons();
        });
    } else {
        refreshIcons();
    }

    if (window.MutationObserver) {
        var pending = null;
        var observer = new MutationObserver(function (mutations) {
            var hasNewIcon = mutations.some(function (m) {
                return Array.prototype.some.call(m.addedNodes, function (node) {
                    if (node.nodeType !== 1) return false;
                    return (
                        (node.matches && node.matches('[data-lucide]')) ||
                        (node.querySelector && node.querySelector('[data-lucide]'))
                    );
                });
            });
            if (!hasNewIcon || pending) return;
            // 合併同一輪 DOM 變更，避免重複渲染
            pending = window.setTimeout(function () {
                pending = null;
                refreshIcons();
            }, 16);
        });

        observer.observe(document.body, { childList: true, subtree: true });
    }
})();
