/* vyahello.pro: page behaviour. No dependencies, no third-party requests. */
(function () {
    'use strict';

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var saveData = !!(navigator.connection && navigator.connection.saveData);

    /* ── The smoke: a drifting network of green pentagons behind the hero.
          A small rewrite of the particles.js 2.0 settings this page used
          (same shapes, density, link distance and speed, retina-aware).
          It stops drawing while the hero is off screen or the tab is
          hidden, and holds a still frame for reduced motion or Save-Data.
          A click on the hero adds a few particles, as before. ───────── */
    (function smoke() {
        var canvas = document.getElementById('smoke');
        var hero = document.querySelector('.hero');
        var ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
        if (!ctx || !hero) {
            return;
        }

        // Phones get a finer, calmer mesh: the desktop values span almost
        // half a ~390px screen and read as huge triangles
        var phone = Math.min(window.innerWidth, window.innerHeight) < 600;
        var cfg = {
            number: phone ? 16 : 30, // particles per 800 units of area, as in particles.js
            area: 800,
            size: phone ? 2 : 3,
            opacity: 0.5,
            linkDistance: phone ? 85 : 150,
            linkOpacity: phone ? 0.3 : 0.4,
            speed: phone ? 1.6 : 4,
            sides: 5,
            push: 4
        };
        var RGB = '0, 255, 65';
        var TURN = (Math.PI * 2) / cfg.sides;
        var LEVELS = 8; // link opacities are batched into a few strokes per frame
        var dpr = window.devicePixelRatio || 1; // density follows the device, as particles.js did
        var scale = Math.min(dpr, 2); // the backing store is capped to spare the battery
        var w = 0;
        var h = 0;
        var base = 0;
        var parts = [];
        var running = false;
        var onScreen = true;
        var frame = 0;
        var last = 0;

        function particle(x, y) {
            return {
                x: x == null ? Math.random() * w : x,
                y: y == null ? Math.random() * h : y,
                r: Math.random() * cfg.size,
                vx: Math.random() - 0.5,
                vy: Math.random() - 0.5
            };
        }

        function resize() {
            var rect = hero.getBoundingClientRect();
            var nw = Math.round(rect.width);
            var nh = Math.round(rect.height);
            if (!nw || !nh || (nw === w && nh === h)) {
                return;
            }
            if (w && h) {
                parts.forEach(function (p) {
                    p.x *= nw / w;
                    p.y *= nh / h;
                });
            }
            w = nw;
            h = nh;
            canvas.width = Math.round(w * scale);
            canvas.height = Math.round(h * scale);
            ctx.setTransform(scale, 0, 0, scale, 0, 0);
            // particles.js counted on the device-pixel canvas
            base = Math.max(4, Math.round(((w * dpr) * (h * dpr) / 1000) * (cfg.number / cfg.area)));
            while (parts.length < base) {
                parts.push(particle());
            }
            if (parts.length > base) {
                parts.length = base;
            }
            if (!running) {
                draw();
            }
        }

        function move(k) {
            var ms = (cfg.speed / 2) * k;
            for (var i = 0; i < parts.length; i++) {
                var p = parts[i];
                p.x += p.vx * ms;
                p.y += p.vy * ms;
                // leave at one edge, come back in at a random point on the opposite one
                if (p.x - p.r > w) {
                    p.x = -p.r;
                    p.y = Math.random() * h;
                } else if (p.x + p.r < 0) {
                    p.x = w + p.r;
                    p.y = Math.random() * h;
                }
                if (p.y - p.r > h) {
                    p.y = -p.r;
                    p.x = Math.random() * w;
                } else if (p.y + p.r < 0) {
                    p.y = h + p.r;
                    p.x = Math.random() * w;
                }
            }
        }

        // particles.js "polygon" shape, walked side by side from the same start point
        function pentagon(p) {
            var x = p.x - p.r / (cfg.sides / 3.5);
            var y = p.y - p.r / (2.66 / 3.5);
            var side = (p.r * 2.66) / (cfg.sides / 3);
            var a = 0;
            ctx.moveTo(x, y);
            for (var i = 0; i < cfg.sides; i++) {
                x += side * Math.cos(a);
                y += side * Math.sin(a);
                ctx.lineTo(x, y);
                a += TURN;
            }
        }

        function draw() {
            var D = cfg.linkDistance;
            var buckets = [];
            for (var b = 0; b < LEVELS; b++) {
                buckets.push([]);
            }
            for (var i = 0; i < parts.length; i++) {
                for (var j = i + 1; j < parts.length; j++) {
                    var dx = parts[i].x - parts[j].x;
                    var dy = parts[i].y - parts[j].y;
                    if (dx > D || dx < -D || dy > D || dy < -D) {
                        continue;
                    }
                    var d = Math.sqrt(dx * dx + dy * dy);
                    if (d < D) {
                        buckets[Math.min(LEVELS - 1, Math.floor((1 - d / D) * LEVELS))].push(i, j);
                    }
                }
            }
            ctx.clearRect(0, 0, w, h);
            ctx.lineWidth = 1;
            buckets.forEach(function (pairs, level) {
                if (!pairs.length) {
                    return;
                }
                ctx.strokeStyle = 'rgba(' + RGB + ',' + (cfg.linkOpacity * (level + 0.5) / LEVELS).toFixed(3) + ')';
                ctx.beginPath();
                for (var n = 0; n < pairs.length; n += 2) {
                    ctx.moveTo(parts[pairs[n]].x, parts[pairs[n]].y);
                    ctx.lineTo(parts[pairs[n + 1]].x, parts[pairs[n + 1]].y);
                }
                ctx.stroke();
            });
            ctx.fillStyle = 'rgba(' + RGB + ',' + cfg.opacity + ')';
            ctx.beginPath();
            parts.forEach(pentagon);
            ctx.fill();
        }

        function tick(now) {
            frame = 0;
            if (!running) {
                return;
            }
            // speed is per 60 Hz frame, as in particles.js, but steady on 120 Hz screens
            var k = last ? Math.min((now - last) / 16.667, 3) : 1;
            last = now;
            move(k);
            draw();
            frame = window.requestAnimationFrame(tick);
        }

        function still() {
            return reduceMotion.matches || saveData;
        }

        function update() {
            if (onScreen && !document.hidden && !still()) {
                if (!running) {
                    running = true;
                    last = 0;
                    frame = window.requestAnimationFrame(tick);
                }
            } else {
                running = false;
                if (frame) {
                    window.cancelAnimationFrame(frame);
                    frame = 0;
                }
                draw();
            }
        }

        hero.addEventListener('click', function (e) {
            if (e.target.closest('a, button')) {
                return;
            }
            var rect = hero.getBoundingClientRect();
            for (var i = 0; i < cfg.push; i++) {
                parts.push(particle(e.clientX - rect.left, e.clientY - rect.top));
            }
            if (parts.length > base * 2) {
                parts.splice(0, parts.length - base * 2);
            }
            if (!running) {
                draw();
            }
        });

        if ('ResizeObserver' in window) {
            new ResizeObserver(resize).observe(hero);
        } else {
            window.addEventListener('resize', resize);
        }
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
                onScreen = entries[0].isIntersecting;
                update();
            }).observe(hero);
        }
        document.addEventListener('visibilitychange', update);
        if (reduceMotion.addEventListener) {
            reduceMotion.addEventListener('change', update);
        }
        resize();
        update();
    })();

    /* ── Cards rise into place as they scroll in. The hidden state only
          exists in CSS while this script runs and motion is allowed. ── */
    (function reveal() {
        var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
        function show(el) {
            el.classList.add('is-in');
        }
        if (!('IntersectionObserver' in window) || reduceMotion.matches) {
            items.forEach(show);
            return;
        }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    show(entry.target);
                    io.unobserve(entry.target);
                }
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
        items.forEach(function (el) {
            io.observe(el);
        });
        window.addEventListener('beforeprint', function () {
            items.forEach(show);
        });
    })();

    /* ── Copy the email address; the button only appears where the
          clipboard can be written ─────────────────────────────────── */
    (function copyEmail() {
        var btn = document.querySelector('.copy-email');
        var status = document.getElementById('copy-status');
        if (!btn || !navigator.clipboard || !window.isSecureContext) {
            return;
        }
        var label = btn.querySelector('span');
        var original = label.textContent;
        var email = btn.getAttribute('data-email');
        var timer = 0;
        btn.hidden = false;
        btn.addEventListener('click', function () {
            navigator.clipboard.writeText(email).then(function () {
                label.textContent = 'Copied!';
                btn.classList.add('is-copied');
                status.textContent = 'Email address copied to the clipboard.';
                window.clearTimeout(timer);
                timer = window.setTimeout(function () {
                    label.textContent = original;
                    btn.classList.remove('is-copied');
                    status.textContent = '';
                }, 2000);
            }, function () {
                window.location.href = 'mailto:' + email;
            });
        });
    })();

    /* ── Keep the footer year current ── */
    var year = document.getElementById('footer-year');
    if (year) {
        year.textContent = String(new Date().getFullYear());
    }

    /* ── Back to top: appears after scrolling past the hero ── */
    (function toTop() {
        var btn = document.getElementById('to-top');
        if (!btn) {
            return;
        }
        var queued = false;
        function toggle() {
            queued = false;
            btn.classList.toggle('is-visible', window.scrollY > window.innerHeight * 0.8);
        }
        window.addEventListener('scroll', function () {
            if (!queued) {
                queued = true;
                window.requestAnimationFrame(toggle);
            }
        }, { passive: true });
        toggle();
        btn.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
            var title = document.querySelector('.site-title');
            if (title) {
                title.focus({ preventScroll: true });
            }
        });
    })();
})();
