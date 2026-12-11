    (function () {
        // ---- Interactive task data viewer ----
        var TASKS = [
            { key: 'loc',     name: 'Self-Localization',  cls: 'tc-loc',     def: 'Determine your own position within the scene — for example, whether you are at a corner, along a side, or near the center of the space.' },
            { key: 'dir',     name: 'Relative Direction', cls: 'tc-dir',     def: 'Given your viewpoint at one moment, infer the direction toward a location you occupied at a different moment in the video.' },
            { key: 'shape',   name: 'Route Shape',        cls: 'tc-shape',   def: 'Identify the geometric shape traced by your movement trajectory (e.g., straight, single-turn, zigzag), separating true translation from head rotation.' },
            { key: 'revplan', name: 'Reverse Route Plan', cls: 'tc-revplan', def: 'From your viewpoint at the end of the trajectory, plan the sequence of moves that returns you to the starting point.' },
            { key: 'mem',     name: 'Spatial Memory',     cls: 'tc-mem',     def: 'Track objects and how they change over time, including when they leave and re-enter the field of view, maintaining a persistent world state.' },
            { key: 'aff',     name: 'Spatial Affordance', cls: 'tc-aff',     def: 'Judge whether a physical action is feasible from your current pose and position — for example, whether you can reach an object without moving.' }
        ];
        var tabsEl = document.getElementById('viewerTabs');
        var bodyEl = document.getElementById('viewerBody');
        var defEl = document.getElementById('viewerDef');
        if (tabsEl && bodyEl && window.SAW_EXAMPLES) {
            var data = window.SAW_EXAMPLES;
            var activeTask = TASKS[0].key;
            var activeIdx = 0;

            function esc(s) {
                return String(s).replace(/[&<>"]/g, function (c) {
                    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
                });
            }

            function renderTabs() {
                tabsEl.innerHTML = '';
                TASKS.forEach(function (t) {
                    var b = document.createElement('button');
                    b.className = 'viewer-tab ' + t.cls + (t.key === activeTask ? ' active' : '');
                    b.textContent = t.name;
                    b.setAttribute('aria-pressed', String(t.key === activeTask));
                    b.addEventListener('click', function () {
                        activeTask = t.key; activeIdx = 0;
                        renderTabs(); renderBody();
                        tabsEl.querySelector('.viewer-tab.active').focus({ preventScroll: true });
                    });
                    tabsEl.appendChild(b);
                });
            }

            var LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

            function renderBody() {
                var list = data[activeTask] || [];
                var task = TASKS.filter(function (t) { return t.key === activeTask; })[0];
                if (!list.length) {
                    bodyEl.innerHTML = '<p class="section-sub">No examples available for this task yet.</p>';
                    return;
                }
                if (activeIdx >= list.length) activeIdx = 0;
                var ex = list[activeIdx];

                if (defEl) {
                    defEl.className = 'viewer-def ' + task.cls;
                    defEl.innerHTML = '<span class="vdef-label">' + esc(task.name) + '</span>' + esc(task.def);
                }

                var opts = ex.options.map(function (o, i) {
                    var correct = i === ex.answer;
                    return '<li class="opt' + (correct ? ' correct' : '') + '">' +
                        '<span class="opt-letter">' + LETTERS[i] + '</span>' +
                        '<span class="opt-text">' + esc(o) + '</span>' +
                        (correct ? '<span class="opt-tag ok"><i class="fas fa-check"></i> Answer</span>' : '') +
                    '</li>';
                }).join('');

                var models = ex.models || [];
                var ncorrect = models.filter(function (m) { return m.choice === ex.answer; }).length;
                var mrows = models.map(function (m) {
                    var right = m.choice === ex.answer;
                    var hasNote = !!(m.note && m.note.length);
                    return '<div class="mitem">' +
                        '<button class="mrow ' + (right ? 'right' : 'wrong') + (hasNote ? ' has-note' : '') + '"' + (hasNote ? ' aria-expanded="false"' : ' disabled') + '>' +
                            '<span class="mname">' + esc(m.name) + '</span>' +
                            '<span class="mpick">picked <b>' + (LETTERS[m.choice] || '?') + '</b></span>' +
                            '<span class="mverdict">' + (right ? '<i class="fas fa-check"></i>' : '<i class="fas fa-times"></i>') + '</span>' +
                            (hasNote ? '<span class="mchev"><i class="fas fa-chevron-down"></i></span>' : '<span class="mchev"></span>') +
                        '</button>' +
                        (hasNote ? '<div class="mreason" hidden>' + esc(m.note) + '</div>' : '') +
                    '</div>';
                }).join('');
                var modelBlock = models.length ?
                    '<div class="model-preds">' +
                        '<div class="mp-head">Model predictions <span class="mp-score">' + ncorrect + ' / ' + models.length + ' correct</span></div>' +
                        mrows +
                    '</div>' : '';

                var nav = list.length > 1 ?
                    '<div class="viewer-nav">' +
                        '<button class="vnav" id="vPrev" aria-label="Previous"><i class="fas fa-chevron-left"></i></button>' +
                        '<span class="vcount">Example ' + (activeIdx + 1) + ' / ' + list.length + '</span>' +
                        '<button class="vnav" id="vNext" aria-label="Next"><i class="fas fa-chevron-right"></i></button>' +
                    '</div>' : '';

                bodyEl.innerHTML =
                    '<div class="viewer-video">' +
                        '<video controls muted loop playsinline preload="metadata" src="' + esc(ex.video) + '"></video>' +
                        nav +
                    '</div>' +
                    '<div class="viewer-qa">' +
                        '<span class="task-chip ' + task.cls + '">' + esc(task.name) + '</span>' +
                        '<p class="qa-question">' + esc(ex.question) + '</p>' +
                        '<ul class="qa-options">' + opts + '</ul>' +
                        modelBlock +
                    '</div>';

                var p = document.getElementById('vPrev'), n = document.getElementById('vNext');
                if (p) p.addEventListener('click', function () { activeIdx = (activeIdx - 1 + list.length) % list.length; renderBody(); document.getElementById('vPrev').focus({ preventScroll: true }); });
                if (n) n.addEventListener('click', function () { activeIdx = (activeIdx + 1) % list.length; renderBody(); document.getElementById('vNext').focus({ preventScroll: true }); });

                Array.prototype.slice.call(bodyEl.querySelectorAll('.mrow.has-note')).forEach(function (btn) {
                    btn.addEventListener('click', function () {
                        var r = btn.parentNode.querySelector('.mreason');
                        if (!r) return;
                        if (r.hasAttribute('hidden')) { r.removeAttribute('hidden'); btn.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
                        else { r.setAttribute('hidden', ''); btn.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }
                    });
                });
            }

            renderTabs();
            renderBody();
        }

        // ---- Active section highlight ----
        var navAnchors = Array.prototype.slice.call(document.querySelectorAll('.toc-links a[href^="#"]'));
        var sections = navAnchors
            .map(function (a) { return document.querySelector(a.getAttribute('href')); })
            .filter(Boolean);
        if ('IntersectionObserver' in window && sections.length) {
            var observer = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        var id = entry.target.id;
                        navAnchors.forEach(function (a) {
                            a.classList.toggle('active', a.getAttribute('href') === '#' + id);
                        });
                    }
                });
            }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
            sections.forEach(function (s) { observer.observe(s); });
        }

        // ---- Copy citation and download command ----
        [['copyBib', 'bibText', 'citation'], ['copyDownload', 'downloadCommand', 'command']].forEach(function (item) {
            var copyBtn = document.getElementById(item[0]);
            var copyText = document.getElementById(item[1]);
            if (!copyBtn || !copyText) return;
            copyBtn.addEventListener('click', function () {
                var txt = copyText.textContent;
                Promise.resolve().then(function () { return navigator.clipboard.writeText(txt); }).then(function () {
                    copyBtn.textContent = 'Copied!';
                    setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1800);
                }).catch(function () { copyBtn.textContent = 'Select ' + item[2] + ' to copy'; var range = document.createRange(); range.selectNodeContents(copyText); var selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range); });
            });
        });

        // ---- Sortable leaderboard (sorts within each group) ----
        var table = document.querySelector('table.lb');
        if (table) {
            var tbody = table.querySelector('tbody');
            var headers = Array.prototype.slice.call(table.querySelectorAll('thead th'));
            var sortCol = 1, sortDir = -1; // default: Overall, descending

            // Build group structure once from initial DOM order.
            var groups = [];
            var current = null;
            Array.prototype.slice.call(tbody.children).forEach(function (row) {
                if (row.classList.contains('group')) {
                    current = { header: row, rows: [] };
                    groups.push(current);
                } else if (current) {
                    current.rows.push(row);
                }
            });

            function valOf(row, col) {
                var cell = row.children[col];
                var t = cell ? cell.textContent.trim() : '';
                if (col === 0) return t.toLowerCase();
                var n = parseFloat(t);
                return isNaN(n) ? -Infinity : n;
            }

            function render() {
                groups.forEach(function (g) {
                    var sorted = g.rows.slice().sort(function (a, b) {
                        var va = valOf(a, sortCol), vb = valOf(b, sortCol);
                        if (typeof va === 'string') return sortDir * va.localeCompare(vb);
                        return sortDir * (va - vb);
                    });
                    tbody.appendChild(g.header);
                    sorted.forEach(function (r) { tbody.appendChild(r); });
                });
                headers.forEach(function (h) {
                    var col = parseInt(h.getAttribute('data-col'), 10);
                    var arrow = h.querySelector('.arrow');
                    if (col === sortCol) {
                        h.classList.add('sorted');
                        h.setAttribute('aria-sort', sortDir === -1 ? 'descending' : 'ascending');
                        arrow.textContent = sortDir === -1 ? '▼' : '▲';
                    } else {
                        h.classList.remove('sorted');
                        h.removeAttribute('aria-sort');
                        arrow.textContent = '';
                    }
                });
            }

            headers.forEach(function (h) {
                var arrow = document.createElement('span');
                arrow.className = 'arrow';
                h.appendChild(arrow);
                h.tabIndex = 0;
                h.setAttribute('scope', 'col');
                h.addEventListener('keydown', function (event) {
                    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); h.click(); }
                });
                h.addEventListener('click', function () {
                    var col = parseInt(h.getAttribute('data-col'), 10);
                    if (col === sortCol) {
                        sortDir = -sortDir;
                    } else {
                        sortCol = col;
                        sortDir = col === 0 ? 1 : -1;
                    }
                    render();
                });
            });

            render();
        }

        // ---- Figure zoom ----
        if (window.mediumZoom) {
            window.mediumZoom('figure.fig img[data-zoomable]', { background: 'rgba(15,23,34,0.88)', margin: 24 });
        }
    })();

// Alternate-page presentation controls. Scores come directly from the HTML table.
(function () {
    'use strict';
    var root = document.documentElement;
    var themeButton = document.getElementById('themeToggle');
    function setTheme(dark) {
        root.dataset.theme = dark ? 'dark' : 'light';
        themeButton.setAttribute('aria-pressed', String(dark));
        themeButton.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
        themeButton.title = dark ? 'Switch to light theme' : 'Switch to dark theme';
        document.querySelector('meta[name="theme-color"]').content = dark ? '#071426' : '#ffffff';
    }
    try { setTheme(localStorage.getItem('sawbench-v3-theme') !== 'light'); } catch (e) { setTheme(true); }
    themeButton.addEventListener('click', function () {
        var dark = root.dataset.theme !== 'dark';
        setTheme(dark);
        try { localStorage.setItem('sawbench-v3-theme', dark ? 'dark' : 'light'); } catch (e) { /* Storage is optional. */ }
    });

    var table = document.querySelector('table.lb');
    var allRows = Array.from(table.querySelectorAll('tbody tr'));
    var category;
    allRows.forEach(function (row) {
        if (row.classList.contains('group')) {
            category = row.classList.contains('baselines') ? 'baselines' : row.classList.contains('proprietary') ? 'proprietary' : 'opensource';
        }
        row.dataset.category = category;
    });
    var filters = Array.from(document.querySelectorAll('[data-filter]'));
    filters.forEach(function (button) {
        button.addEventListener('click', function () {
            var filter = button.dataset.filter;
            filters.forEach(function (other) { other.setAttribute('aria-pressed', String(other === button)); });
            allRows.forEach(function (row) {
                var isGroup = row.classList.contains('group');
                var isNew = row.cells[0].textContent.includes('†');
                row.hidden = filter !== 'all' && !(filter === 'new' ? (isGroup ? row.dataset.category === 'opensource' : isNew) : row.dataset.category === filter);
            });
            var count = allRows.filter(function (row) { return !row.hidden && !row.classList.contains('group'); }).length;
            document.getElementById('resultCount').textContent = count + ' entries';
        });
    });

    var selectedModels = [
        ['Human Level', 'Human'],
        ['Gemini 3 Flash', 'Gemini 3 Flash'],
        ['Qwen4-35B-A3B (Thinking: high)', 'Qwen4-35B-A3B (Thinking: high)'],
        ['Chance Level (Random)', 'Chance (random)']
    ];
    var comparisonRows = selectedModels.map(function (model) {
        return { label: model[1], row: allRows.find(function (row) { return !row.classList.contains('group') && row.cells[0].textContent.trim().replace(/\s*†$/, '') === model[0]; }) };
    });
    var metric = document.getElementById('comparisonMetric');
    function renderComparison() {
        var chart = document.getElementById('comparisonBars');
        chart.replaceChildren();
        comparisonRows.forEach(function (entry) {
            if (!entry.row) return;
            var score = Number(entry.row.cells[Number(metric.value)].textContent);
            var row = document.createElement('div'); row.className = 'chart-row';
            var label = document.createElement('div'); label.className = 'chart-label';
            var name = document.createElement('span'); name.textContent = entry.label;
            var value = document.createElement('strong'); value.textContent = score.toFixed(2) + '%';
            label.append(name, value);
            var track = document.createElement('div'); track.className = 'chart-track'; track.setAttribute('aria-hidden', 'true');
            var bar = document.createElement('div'); bar.className = 'chart-bar'; bar.style.width = score + '%';
            track.append(bar); row.append(label, track); chart.append(row);
        });
        chart.parentElement.setAttribute('aria-label', metric.selectedOptions[0].textContent + ' accuracy comparison');
    }
    metric.addEventListener('change', renderComparison);
    renderComparison();
})();

// The hero uses the same real examples as the detailed task explorer.
(function () {
    'use strict';
    var tasks = [
        ['loc', 'Self-Localization'], ['dir', 'Relative Direction'],
        ['shape', 'Route Shape'], ['revplan', 'Reverse Route Plan'],
        ['mem', 'Spatial Memory'], ['aff', 'Spatial Affordance']
    ];
    var posters = ['lecture-hall', 'direction', 'route', 'reverse', 'memory', 'affordance'];
    var current = 0;
    var video = document.getElementById('demoVideo');
    function renderExample() {
        var task = tasks[current];
        var example = window.SAW_EXAMPLES[task[0]][0];
        var model = example.models[0];
        video.pause();
        video.poster = './static/img/index3/' + posters[current] + '.jpg';
        video.src = example.video;
        video.load();
        document.getElementById('demoLabel').textContent = task[1].toUpperCase();
        document.getElementById('demoCount').textContent = String(current + 1).padStart(2, '0') + ' / 06';
        document.getElementById('demoQuestion').textContent = example.question;
        document.getElementById('demoPrediction').textContent = example.options[model.choice];
        document.getElementById('demoPrediction').classList.toggle('is-correct', model.choice === example.answer);
        document.getElementById('demoModel').textContent = model.name;
        document.getElementById('demoAnswer').textContent = example.options[example.answer];
        document.querySelector('.demo-answer-grid').classList.toggle('long-answer', example.options[example.answer].length > 45 || example.options[model.choice].length > 45);
        document.getElementById('demoVerdict').textContent = model.choice === example.answer ? 'Model answer matches.' : 'Model answer does not match.';
    }
    document.getElementById('demoPrev').addEventListener('click', function () {
        current = (current - 1 + tasks.length) % tasks.length;
        renderExample();
    });
    document.getElementById('demoNext').addEventListener('click', function () {
        current = (current + 1) % tasks.length;
        renderExample();
    });
    renderExample();

    // Pause all media when the page is hidden. Examples resume only on request.
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) document.querySelectorAll('video').forEach(function (item) { item.pause(); });
    });
    var nav = document.querySelector('.topbar');
    var hero = document.getElementById('top');
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
            nav.classList.toggle('solid', !entries[0].isIntersecting);
            if (!entries[0].isIntersecting) video.pause();
        }, { rootMargin: '-62px 0px 0px 0px' }).observe(hero);
    }
})();

// A single compressed montage provides motion without loading six background videos.
(function () {
    var background = document.getElementById('heroBackground');
    var button = document.getElementById('backgroundToggle');
    if (!background || !button) return;
    var motion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var enabled = !(motion && motion.matches);
    var inView = true;
    function updateButton() {
        var playing = !background.paused;
        button.textContent = playing ? 'Pause background' : 'Play background';
        button.setAttribute('aria-label', playing ? 'Pause background video' : 'Play background video');
        button.setAttribute('aria-pressed', String(playing));
    }
    function syncPlayback() {
        if (enabled && inView && !document.hidden) {
            if (!background.getAttribute('src')) background.src = background.dataset.src;
            background.muted = true;
            var playback = background.play();
            if (playback) playback.catch(updateButton);
        } else background.pause();
        updateButton();
    }
    background.addEventListener('play', updateButton);
    background.addEventListener('pause', updateButton);
    button.addEventListener('click', function () {
        enabled = background.paused;
        syncPlayback();
    });
    if (motion) motion.addEventListener('change', function () {
        enabled = !motion.matches;
        syncPlayback();
    });
    document.addEventListener('visibilitychange', syncPlayback);
    if ('IntersectionObserver' in window) {
        inView = false;
        new IntersectionObserver(function (entries) {
            inView = entries[0].isIntersecting;
            syncPlayback();
        }).observe(document.getElementById('top'));
    }
    syncPlayback();
})();
