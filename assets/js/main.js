/* vyahello.pro: small, dependency-free enhancements.
   The page is complete without this file: every section, the linter's
   default output and every link work with scripts off. */
(function () {
    'use strict';

    var root = document.documentElement;
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    /* ── Footer year ───────────────────────────────────────────────── */
    var year = String(new Date().getFullYear());
    document.querySelectorAll('[data-year]').forEach(function (el) {
        el.textContent = year;
    });

    /* ── Section parts rise once as they enter ─────────────────────── */
    (function reveal() {
        var items = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
        if (!items.length || reduceMotion.matches || !('IntersectionObserver' in window)) {
            return; // nothing is hidden unless .reveal-ready is set
        }
        // Anything already on screen stays put: no flash, no re-entry
        var vh = window.innerHeight;
        items.forEach(function (el) {
            var r = el.getBoundingClientRect();
            if (r.top < vh && r.bottom > 0) {
                el.classList.add('is-in');
            }
        });
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-in');
                    io.unobserve(entry.target);
                }
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
        items.forEach(function (el) {
            if (!el.classList.contains('is-in')) {
                io.observe(el);
            }
        });
        root.classList.add('reveal-ready');

        // Printing or jumping straight to the end must never leave parts hidden
        var showAll = function () {
            items.forEach(function (el) { el.classList.add('is-in'); });
        };
        window.addEventListener('beforeprint', showAll);
    })();

    /* ── Live linter: flake8-debug and flake8-cls-attr-order rules ─── */
    (function linter() {
        var input = document.getElementById('lint-input');
        var out = document.getElementById('lint-out');
        var status = document.getElementById('lint-status');
        if (!input || !out) {
            return;
        }

        // Blank out string literals and comments, keeping every column
        function mask(src) {
            var res = '';
            var i = 0;
            var n = src.length;
            var quote = null;
            var triple = false;
            while (i < n) {
                var c = src.charAt(i);
                if (quote) {
                    if (c === '\\') {
                        res += i + 1 < n ? '  ' : ' ';
                        i += 2;
                        continue;
                    }
                    var close = triple ? quote + quote + quote : quote;
                    if (src.substr(i, close.length) === close) {
                        res += close;
                        i += close.length;
                        quote = null;
                        continue;
                    }
                    res += ' ';
                    i += 1;
                    continue;
                }
                if (c === '#') {
                    res += new Array(n - i + 1).join(' ');
                    break;
                }
                if (c === '"' || c === "'") {
                    triple = src.substr(i, 3) === c + c + c;
                    quote = c;
                    var open = triple ? 3 : 1;
                    res += src.substr(i, open);
                    i += open;
                    continue;
                }
                res += c;
                i += 1;
            }
            return res;
        }

        // Codes and messages exactly as the plugins print them
        var CALLS = [
            { re: /(^|[^\w.])(print)\s*\(/g, code: 'DB100', msg: 'print() function usage is detected' },
            { re: /(^|[^\w.])(breakpoint)\s*\(/g, code: 'DB200', msg: 'breakpoint() function usage is detected' },
            { re: /(^|[^\w.])((?:[A-Za-z_]\w*\.)*breakpointhook)\s*\(/g, code: 'DB201', msg: 'breakpointhook() function usage is detected' },
            { re: /(^|[^\w.])((?:[A-Za-z_]\w*\.)*set_trace)\s*\(/g, code: 'DB300', msg: 'set_trace() function usage is detected' }
        ];
        var CLASS_RE = /(^|[^\w.])class\s+([A-Za-z_]\w*)/g;

        function lint(src) {
            var code = mask(src);
            var found = [];
            CALLS.forEach(function (rule) {
                rule.re.lastIndex = 0;
                var m;
                while ((m = rule.re.exec(code)) !== null) {
                    found.push({ col: m.index + m[1].length + 1, code: rule.code, msg: rule.msg });
                    rule.re.lastIndex = m.index + m[0].length;
                }
            });
            CLASS_RE.lastIndex = 0;
            var c;
            while ((c = CLASS_RE.exec(code)) !== null) {
                var name = src.substr(c.index + c[0].length - c[2].length, c[2].length);
                if (!/^[A-Z]/.test(name)) {
                    found.push({ col: c.index + c[1].length + 1, code: 'CL100', msg: '"' + name + '" class name should start with upper case letter' });
                }
            }
            found.sort(function (a, b) { return a.col - b.col || (a.code < b.code ? -1 : 1); });
            return found;
        }

        function span(cls, text) {
            var s = document.createElement('span');
            s.className = cls;
            s.textContent = text;
            return s;
        }

        function line(parts) {
            var frag = document.createDocumentFragment();
            parts.forEach(function (p) {
                frag.appendChild(typeof p === 'string' ? document.createTextNode(p) : p);
            });
            frag.appendChild(document.createTextNode('\n'));
            return frag;
        }

        var announce;
        function render() {
            var problems = lint(input.value);
            var codeEl = document.createElement('code');
            codeEl.appendChild(line([span('t-prompt', '$'), ' flake8 app.py']));
            problems.forEach(function (p) {
                codeEl.appendChild(line([span('t-path', 'app.py:1:' + p.col + ':'), ' ', span('t-code', p.code), ' ' + p.msg]));
            });
            codeEl.appendChild(line([span('t-prompt', '$'), ' echo $?']));
            codeEl.appendChild(problems.length ? span('t-code', '1') : span('t-pass', '0'));
            out.replaceChildren ? out.replaceChildren(codeEl) : (out.textContent = '', out.appendChild(codeEl));

            // Screen readers hear a summary once typing settles, not every keystroke
            clearTimeout(announce);
            announce = setTimeout(function () {
                if (!status) {
                    return;
                }
                status.textContent = problems.length
                    ? problems.length + (problems.length === 1 ? ' problem: ' : ' problems: ') +
                      problems.map(function (p) { return p.code + ', ' + p.msg; }).join('; ') + '.'
                    : 'No problems. Exit code 0.';
            }, 700);
        }

        input.addEventListener('input', render);
        document.querySelectorAll('.lint-try [data-code]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                input.value = btn.getAttribute('data-code');
                render();
            });
        });
        // Values restored by the browser (back button) are linted too
        render();
    })();

    /* ── Open-source tools: the preview follows the pointer or focus ─ */
    (function tools() {
        var list = document.querySelector('.tool-list');
        var panel = document.querySelector('.tool-previews');
        if (!list || !panel) {
            return;
        }
        var rows = Array.prototype.slice.call(list.querySelectorAll('.tool[data-preview]'));
        var previews = Array.prototype.slice.call(panel.querySelectorAll('.preview'));
        // Only where the preview sits beside the list and a pointer can hover;
        // on touch screens a tap is a navigation, not a choice of preview
        var follow = window.matchMedia('(hover: hover) and (min-width: 64em)');
        function activate(row) {
            if (!follow.matches || row.classList.contains('is-active')) {
                return;
            }
            rows.forEach(function (r) { r.classList.toggle('is-active', r === row); });
            var id = row.getAttribute('data-preview');
            previews.forEach(function (p) { p.classList.toggle('is-active', p.id === id); });
        }
        rows.forEach(function (row) {
            row.addEventListener('mouseenter', function () { activate(row); });
            row.addEventListener('focusin', function () { activate(row); });
        });
        panel.parentElement.classList.add('js-tools');
    })();

    /* ── Screen recording: plays only while on screen ──────────────── */
    (function recording() {
        var video = document.querySelector('.cax-video');
        var btn = document.querySelector('.video-toggle');
        if (!video || !btn || !('IntersectionObserver' in window)) {
            return;
        }
        var saveData = navigator.connection && navigator.connection.saveData;
        // Reduced motion or Save-Data: nothing starts on its own, the visitor decides
        var wanted = !reduceMotion.matches && !saveData;
        var visible = false;
        function sync() {
            if (wanted && visible) {
                var p = video.play();
                if (p && p.catch) {
                    p.catch(function () { wanted = false; label(); });
                }
            } else {
                video.pause();
            }
            label();
        }
        function label() {
            btn.textContent = wanted ? 'Pause' : 'Play';
            btn.setAttribute('aria-label', (wanted ? 'Pause' : 'Play') + ' the screen recording');
        }
        btn.hidden = false;
        btn.addEventListener('click', function () {
            wanted = !wanted;
            sync();
        });
        new IntersectionObserver(function (entries) {
            visible = entries[0].isIntersecting;
            sync();
        }, { threshold: 0.25 }).observe(video);
        label();
    })();

    /* ── Back to top: once the name has scrolled away, and only while the
          reader heads back up or has reached the end, so it never sits on
          text that is being read ───────────────────────────────────── */
    (function toTop() {
        var btn = document.getElementById('to-top');
        var hero = document.querySelector('.hero');
        if (!btn || !hero) {
            return;
        }
        var pastHero = !('IntersectionObserver' in window);
        var wanted = false;
        var lastY = window.scrollY;
        var queued = false;
        function render() {
            btn.classList.toggle('is-visible', pastHero && wanted);
        }
        function onScroll() {
            queued = false;
            var y = window.scrollY;
            var root = document.documentElement;
            if (y + window.innerHeight >= root.scrollHeight - 240) {
                wanted = true;
            } else if (y < lastY - 8) {
                wanted = true;
            } else if (y > lastY + 8) {
                wanted = false;
            } else {
                return;
            }
            lastY = y;
            render();
        }
        window.addEventListener('scroll', function () {
            if (!queued) {
                queued = true;
                window.requestAnimationFrame(onScroll);
            }
        }, { passive: true });
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
                pastHero = !entries[0].isIntersecting;
                render();
            }).observe(hero);
        }
        btn.addEventListener('click', function (e) {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
            var target = document.querySelector('.wordmark');
            if (target) {
                target.focus({ preventScroll: true });
            }
            if (history.replaceState) {
                history.replaceState(null, '', location.pathname + location.search);
            }
        });
    })();
})();
