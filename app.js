/**
 * Mini Service Desk — қызмет көрсетуге өтінімдер жүйесі (қазақша нұсқа).
 * ТЗ бойынша: үш рөл, өтінімнің өмірлік циклі, өзгерістер тарихы, email-хабарламалар,
 * формаларды тексеру, міндетті түсініктеме, іздеу мен сүзгілер, бетті жаңартпай мәртебе ауыстыру.
 * Деректер браузердің localStorage-інде сақталады (болмаса — жадта).
 */
$(function () {
    'use strict';

    var DB_KEY = 'sd-kz-v1';
    var USER_KEY = 'sd-kz-user';
    var PASSWORD = '123456';
    var MAX_PHOTO = 5 * 1024 * 1024;
    var PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

    /* ===================== Анықтамалықтар ===================== */

    var STATUSES = {
        new:         ['Жаңа',           'status-new',         'bi-inbox'],
        assigned:    ['Тағайындалды',   'status-assigned',    'bi-person-check'],
        in_progress: ['Орындалуда',     'status-in_progress', 'bi-gear-wide-connected'],
        done:        ['Орындалды',      'status-done',        'bi-check2-circle'],
        rejected:    ['Қабылданбады',   'status-rejected',    'bi-x-octagon']
    };
    var CATEGORIES = {
        'IT': 'bi-pc-display',
        'Сантехника': 'bi-droplet',
        'Электрика': 'bi-lightning-charge',
        'Жылыту және желдету': 'bi-thermometer-half',
        'Жиһаз': 'bi-lamp',
        'Басқа': 'bi-three-dots'
    };
    var ROLES = { user: 'Өтініш беруші', dispatcher: 'Диспетчер', worker: 'Орындаушы' };
    var HOME = { user: 'my', dispatcher: 'dispatcher', worker: 'worker' };
    var ACTION_ICONS = { in_progress: 'bi-play-fill', done: 'bi-check2', rejected: 'bi-x-lg' };

    /* ===================== Деректер қоймасы ===================== */

    function ago(hours) { return new Date(Date.now() - hours * 3600 * 1000).toISOString(); }

    function seedData() {
        var users = [
            { id: 1, name: 'Әбдірахманов Нұрлан Серікұлы', email: 'user@example.com',       role: 'user' },
            { id: 2, name: 'Жұмабаева Айгерім Қанатқызы',  email: 'user2@example.com',      role: 'user' },
            { id: 3, name: 'Тоқтаров Дәурен Асқарұлы',     email: 'dispatcher@example.com', role: 'dispatcher' },
            { id: 4, name: 'Сәрсенбаев Бауыржан Ержанұлы', email: 'worker@example.com',     role: 'worker' },
            { id: 5, name: 'Ахметов Ерлан Маратұлы',       email: 'worker2@example.com',    role: 'worker' }
        ];
        var tickets = [
            { id: 1, title: '214-кабинеттегі принтер қосылмайды', description: 'HP LaserJet принтері қосылмайды, қуат индикаторы жанбайды. Розетканы тексердік — жұмыс істейді.', category: 'IT', status: 'new', author_id: 1, worker_id: null, photo: null, created_at: ago(1) },
            { id: 2, title: '2-қабаттағы асүйде кран ағып тұр', description: 'Араластырғыштың астынан су үнемі тамып тұр, раковинаның астына су жиналды.', category: 'Сантехника', status: 'assigned', author_id: 2, worker_id: 5, photo: null, created_at: ago(24) },
            { id: 3, title: 'Мәжіліс залында жарық жыпылықтайды', description: 'Төбедегі екі шам жыпылықтайды, жұмыс істеу мүмкін емес.', category: 'Электрика', status: 'in_progress', author_id: 1, worker_id: 4, photo: null, created_at: ago(48) },
            { id: 4, title: 'Ортақ папкаға кіру мүмкін емес', description: 'Құпиясөзді ауыстырғаннан кейін \\\\server\\docs желілік папкасы ашылмайды.', category: 'IT', status: 'done', author_id: 1, worker_id: 4, photo: null, created_at: ago(72) },
            { id: 5, title: 'Жаңа кресло сатып алу', description: 'Жаңа кеңсе креслосын сатып алуды сұраймын, ескісі ыңғайсыз.', category: 'Жиһаз', status: 'rejected', author_id: 2, worker_id: null, photo: null, created_at: ago(96) }
        ];
        var h = [
            [1, 1, null, 'new', 'Өтінім құрылды', 1],
            [2, 2, null, 'new', 'Өтінім құрылды', 24],
            [2, 3, 'new', 'assigned', 'Орындаушы тағайындалды: Ахметов Ерлан Маратұлы', 20],
            [3, 1, null, 'new', 'Өтінім құрылды', 48],
            [3, 3, 'new', 'assigned', 'Орындаушы тағайындалды: Сәрсенбаев Бауыржан Ержанұлы', 47],
            [3, 4, 'assigned', 'in_progress', 'Жаңа шамдарға тапсырыс бердім, ертең таңертең ауыстырамын.', 40],
            [4, 1, null, 'new', 'Өтінім құрылды', 72],
            [4, 3, 'new', 'assigned', 'Орындаушы тағайындалды: Сәрсенбаев Бауыржан Ержанұлы', 71],
            [4, 4, 'assigned', 'in_progress', null, 70],
            [4, 4, 'in_progress', 'done', 'Windows тіркелгі деректері менеджерінде деректерді жаңарттым, папкаға кіру қалпына келді.', 68],
            [5, 2, null, 'new', 'Өтінім құрылды', 96],
            [5, 3, 'new', 'rejected', 'Жиһаз сатып алу қызмет көрсету аясына кірмейді. Басшының атына қызметтік хат жазыңыз.', 95]
        ];
        var history = h.map(function (r, i) {
            return { id: i + 1, ticket_id: r[0], user_id: r[1], old_status: r[2], new_status: r[3], comment: r[4], created_at: ago(r[5]) };
        });
        return { users: users, tickets: tickets, history: history, mails: [], next: { ticket: 6, history: history.length + 1, mail: 1 } };
    }

    var memoryUser = null;   // localStorage жоқ болса, кірген пайдаланушы осында сақталады
    var db = load();

    function load() {
        try {
            var raw = localStorage.getItem(DB_KEY);
            if (raw) {
                var data = JSON.parse(raw);
                if (data && data.users && data.tickets) return data;
            }
        } catch (e) { /* қойма жоқ не бүлінген — жаңадан бастаймыз */ }
        var fresh = seedData();
        save(fresh);
        return fresh;
    }

    function save(data) {
        try {
            localStorage.setItem(DB_KEY, JSON.stringify(data || db));
            return true;
        } catch (e) {
            return false;
        }
    }

    function resetDemo() { db = seedData(); save(); }

    function findUser(id) {
        for (var i = 0; i < db.users.length; i++) if (db.users[i].id === id) return db.users[i];
        return null;
    }
    function findTicket(id) {
        for (var i = 0; i < db.tickets.length; i++) if (db.tickets[i].id === id) return db.tickets[i];
        return null;
    }
    function currentUser() {
        var id = memoryUser;
        try { var s = localStorage.getItem(USER_KEY); if (s) id = parseInt(s, 10); } catch (e) {}
        return id ? findUser(id) : null;
    }
    function setCurrentUser(u) {
        memoryUser = u ? u.id : null;
        try {
            if (u) localStorage.setItem(USER_KEY, String(u.id));
            else localStorage.removeItem(USER_KEY);
        } catch (e) {}
    }

    /* ===================== Бизнес-логика ===================== */

    function isFinal(s) { return s === 'done' || s === 'rejected'; }
    function requiresComment(s) { return s === 'done' || s === 'rejected'; }

    // Қол жеткізу құқығы: өтініш беруші — тек өзінікі, орындаушы — тек өзіне тағайындалғаны
    function canView(user, t) {
        if (user.role === 'dispatcher') return true;
        if (user.role === 'user') return t.author_id === user.id;
        if (user.role === 'worker') return t.worker_id === user.id;
        return false;
    }

    function allowedActions(user, t) {
        var s = t.status, hasWorker = !!t.worker_id;
        if (user.role === 'worker' && t.worker_id === user.id) {
            if (s === 'assigned') return [['in_progress', 'Жұмысқа алу'], ['rejected', 'Қабылдамау']];
            if (s === 'in_progress') return [['done', 'Аяқтау'], ['rejected', 'Қабылдамау']];
            return [];
        }
        if (user.role === 'dispatcher') {
            if (isFinal(s)) return [];
            var a = [];
            if (hasWorker && s !== 'in_progress') a.push(['in_progress', 'Жұмысқа беру']);
            if (hasWorker) a.push(['done', 'Орындалды деп белгілеу']);
            a.push(['rejected', 'Қабылдамау']);
            return a;
        }
        return [];
    }

    function addHistory(ticketId, userId, oldStatus, newStatus, comment) {
        db.history.push({ id: db.next.history++, ticket_id: ticketId, user_id: userId, old_status: oldStatus, new_status: newStatus, comment: comment, created_at: new Date().toISOString() });
    }

    function sendMail(to, subject, body) {
        db.mails.push({ id: db.next.mail++, to_id: to.id, to_name: to.name, to_email: to.email, subject: subject, body: body, created_at: new Date().toISOString() });
    }

    // ТЗ 5-тармақ: орындаушы тағайындалғанда — орындаушыға хат
    function notifyWorkerAssigned(t, worker) {
        sendMail(worker, '№' + t.id + ' жаңа өтінім',
            'Сәлеметсіз бе, ' + worker.name + '!\n\n' +
            'Сізге жаңа №' + t.id + ' өтінім тағайындалды: ' + t.title + '\n\n' +
            'Санат: ' + t.category + '\n' +
            'Сипаттама: ' + t.description + '\n\n-- Mini Service Desk');
    }

    // ТЗ 5-тармақ: мәртебе өзгергенде — өтініш берушіге хат
    function notifyAuthorStatus(t, newStatus, comment) {
        var author = findUser(t.author_id);
        sendMail(author, '№' + t.id + ' өтінімнің мәртебесі өзгерді',
            'Сәлеметсіз бе, ' + author.name + '!\n\n' +
            'Сіздің №' + t.id + ' өтініміңіздің мәртебесі «' + STATUSES[newStatus][0] + '» болып өзгерді. ' +
            'Түсініктеме: ' + (comment ? comment : '—') + '\n\n' +
            'Өтінім тақырыбы: ' + t.title + '\n\n-- Mini Service Desk');
    }

    function createTicket(user, title, category, description, photo) {
        var t = { id: db.next.ticket++, title: title, description: description, category: category, status: 'new', author_id: user.id, worker_id: null, photo: photo || null, created_at: new Date().toISOString() };
        db.tickets.push(t);
        addHistory(t.id, user.id, null, 'new', 'Өтінім құрылды');
        return t;
    }

    function assignWorker(user, t, workerId) {
        if (user.role !== 'dispatcher') return 'Қол жеткізу тыйым салынған.';
        if (isFinal(t.status)) return 'Өтінім жабылған, тағайындау мүмкін емес.';
        var w = findUser(workerId);
        if (!w || w.role !== 'worker') return 'Тізімнен орындаушыны таңдаңыз.';
        var old = t.status;
        t.worker_id = w.id;
        t.status = 'assigned';
        addHistory(t.id, user.id, old, 'assigned', 'Орындаушы тағайындалды: ' + w.name);
        notifyWorkerAssigned(t, w);
        return null;
    }

    function changeStatus(user, t, newStatus, comment) {
        var ok = allowedActions(user, t).some(function (a) { return a[0] === newStatus; });
        if (!ok) return 'Бұл әрекет өтінімнің қазіргі мәртебесі үшін қолжетімсіз.';
        if (requiresComment(newStatus) && !comment) return 'Бұл мәртебе үшін түсініктеме міндетті.';
        var old = t.status;
        t.status = newStatus;
        addHistory(t.id, user.id, old, newStatus, comment || null);
        notifyAuthorStatus(t, newStatus, comment);
        return null;
    }

    /* ===================== Шығару көмекшілері ===================== */

    // XSS-тен қорғау: пайдаланушы мәтіні әрқашан экрандалады
    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function nl2br(s) { return esc(s).replace(/\n/g, '<br>'); }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function fmtDay(iso) { var d = new Date(iso); return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear(); }
    function fmtTime(iso) { var d = new Date(iso); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
    function fmtDate(iso) { return fmtDay(iso) + ' ' + fmtTime(iso); }

    function statusPill(s) {
        var st = STATUSES[s];
        return st ? '<span class="status-pill ' + st[1] + '"><span class="dot"></span>' + esc(st[0]) + '</span>' : '';
    }
    function initials(name) {
        return String(name || '').trim().split(/\s+/).slice(0, 2).map(function (p) { return p.charAt(0); }).join('').toUpperCase();
    }
    function avatar(name, extra) {
        var h = 0, s = String(name || '');
        for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
        return '<span class="avatar avatar-c' + (h % 6) + ' ' + (extra || '') + '" title="' + esc(name) + '">' + esc(initials(name)) + '</span>';
    }
    function catIcon(c) { return CATEGORIES[c] || 'bi-tag'; }
    function countByStatus(list) {
        var c = { new: 0, assigned: 0, in_progress: 0, done: 0, rejected: 0 };
        list.forEach(function (t) { if (c[t.status] !== undefined) c[t.status]++; });
        return c;
    }
    function brand(extra) {
        return '<span class="brand-logo"><i class="bi bi-lightning-charge-fill"></i></span><span class="brand-text">Service<br>Desk.</span>';
    }

    /* ===================== Тау пейзажы (SVG, фотосыз) ===================== */

    var PALETTES = [
        ['#0f1e1a', '#2e4a3f', '#c9a45a', '#f3d48a', ['#4d6b5c', '#35513f', '#243b2e', '#172a20', '#0c1712']],
        ['#0b1716', '#1f3d3b', '#7fa79c', '#cfe6dc', ['#4e7470', '#375a55', '#26443f', '#18302c', '#0c1a18']],
        ['#120f0c', '#3a2a1c', '#b9773c', '#f0b56a', ['#5a4a3a', '#3e3427', '#2a251c', '#1a1712', '#0e0d0a']],
        ['#060b09', '#10211a', '#2f4d3c', '#9fc7a3', ['#2c4637', '#22392c', '#192c22', '#112018', '#08120d']],
        ['#1a201e', '#4a5753', '#a7b1aa', '#eef2ea', ['#6c7a73', '#56645d', '#3e4a44', '#28322d', '#141a17']]
    ];
    var sceneSeq = 0;

    function rng(seed) {
        return function () {
            seed |= 0; seed = seed + 0x6D2B79F5 | 0;
            var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    function hashStr(s) { var h = 7; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }

    // o: { palette, seed, peak (орталық шың), terraces, frame (жартас жиектер), birds, sun }
    function scene(o) {
        o = o || {};
        var p = PALETTES[(o.palette || 0) % PALETTES.length], r = rng(o.seed || 1), id = 'sc' + (++sceneSeq);
        var W = 1600, H = 900, layers = '';
        var cfg = [[470, 170, 9], [560, 150, 12], [640, 120, 15], [730, 95, 18], [820, 70, 22]];
        cfg.forEach(function (c, li) {
            var pts = [], lit = [], n = c[2] * 4, prev = 0;
            for (var i = 0; i <= n; i++) {
                var x = -60 + i * (W + 120) / n;
                // үлкен толқын + ұсақ жартас кедір-бұдыры
                var big = Math.sin(i / n * Math.PI * (c[2] / 3) + li * 1.7 + (o.seed || 1)) * 0.5 + 0.5;
                prev = prev * 0.55 + r() * 0.45;
                var y = c[0] - c[1] * (0.2 + 0.55 * big + 0.45 * prev) + (r() - 0.5) * 18;
                if (o.peak && li === 1) {
                    var d = (x - 800) / (x < 800 ? 120 : 175);
                    y -= 360 * Math.exp(-d * d) * (0.94 + r() * 0.06);
                }
                if (o.peak && li === 2) y -= 140 * Math.exp(-Math.pow((x - 560) / 200, 2));
                pts.push([x, y]);
            }
            var str = pts.map(function (q) { return q[0].toFixed(0) + ',' + q[1].toFixed(0); }).join(' ');
            var poly = '<polygon points="-60,' + H + ' ' + str + ' ' + (W + 60) + ',' + H + '" fill="' + p[4][li] + '"/>';
            // күн жақтағы беткейлерге жарық жиек
            if (li < 4) {
                var edge = pts.map(function (q, k) {
                    var nx = pts[Math.min(k + 1, pts.length - 1)];
                    return (k ? 'L' : 'M') + q[0].toFixed(0) + ' ' + q[1].toFixed(0) + (nx[1] > q[1] ? '' : '');
                }).join(' ');
                poly += '<path d="' + edge + '" stroke="' + p[3] + '" stroke-opacity="' + (0.16 - li * 0.03).toFixed(2) + '" stroke-width="3" fill="none"/>';
            }
            var extra = '';
            if (o.terraces && li === 3) {
                for (var k = 0; k < 7; k++) {
                    var yy = 740 + k * 22;
                    extra += '<path d="M' + (120 + k * 30) + ' ' + yy + ' Q 800 ' + (yy - 46) + ' ' + (1480 - k * 30) + ' ' + yy + '" stroke="#5f8a5a" stroke-opacity=".35" stroke-width="5" fill="none"/>';
                }
            }
            var mist = li < 4 ? '<ellipse class="sc-mist" cx="' + (300 + r() * 1000).toFixed(0) + '" cy="' + (c[0] - 10) + '" rx="' + (700 + r() * 300).toFixed(0) + '" ry="60" fill="#e8efe9" filter="url(#' + id + 'b)" opacity="' + (0.22 - li * 0.04).toFixed(2) + '"/>' : '';
            layers += '<g class="ly" data-d="' + (0.06 + li * 0.07).toFixed(2) + '">' + poly + extra + mist + '</g>';
        });
        var sunX = o.peak ? 800 : 300 + r() * 1000, sunY = o.peak ? 330 : 260 + r() * 120;
        var sun = '<circle cx="' + sunX.toFixed(0) + '" cy="' + sunY.toFixed(0) + '" r="420" fill="url(#' + id + 'g)"/>' +
            (o.sun === false ? '' : '<circle cx="' + sunX.toFixed(0) + '" cy="' + sunY.toFixed(0) + '" r="52" fill="' + p[3] + '" opacity=".55"/>');
        var birds = o.birds === false ? '' : '<g class="sc-birds" stroke="#0b1410" stroke-width="5" fill="none" stroke-linecap="round" opacity=".75">' +
            '<path d="M1040 240 q18 -16 36 0 q18 -16 36 0"/><path d="M1130 200 q12 -11 24 0 q12 -11 24 0"/><path d="M990 300 q10 -9 20 0 q10 -9 20 0"/></g>';
        var frame = o.frame ? '<g class="ly" data-d="0.5">' +
            '<path d="M0 0 L330 0 C300 120 360 210 260 300 C200 360 250 470 170 560 C120 640 180 760 90 900 L0 900Z" fill="#07100c"/>' +
            '<path d="M1600 0 L1290 0 C1320 140 1250 230 1350 330 C1420 410 1340 520 1430 610 C1490 700 1430 800 1510 900 L1600 900Z" fill="#07100c"/>' +
            '<path d="M0 820 C300 770 520 800 800 845 C1080 800 1320 770 1600 820 L1600 900 L0 900Z" fill="#0b1410"/></g>' : '';
        return '<svg class="scene" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs>' +
            '<linearGradient id="' + id + 's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p[0] + '"/><stop offset=".55" stop-color="' + p[1] + '"/><stop offset="1" stop-color="' + p[2] + '"/></linearGradient>' +
            '<radialGradient id="' + id + 'g"><stop offset="0" stop-color="' + p[3] + '" stop-opacity=".55"/><stop offset="1" stop-color="' + p[3] + '" stop-opacity="0"/></radialGradient>' +
            '<linearGradient id="' + id + 'm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#e8efe9" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
            '<filter id="' + id + 'b" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="30"/></filter>' +
            '</defs><rect width="' + W + '" height="' + H + '" fill="url(#' + id + 's)"/>' + sun + birds + layers + frame + '</svg>';
    }

    function diamond(size, o, cls, style) {
        var inner = o && o.icon
            ? '<div class="diamond-in diamond-icon"><i class="bi ' + o.icon + '"></i></div>'
            : '<div class="diamond-in">' + scene(o) + '</div>';
        return '<div class="diamond ' + (cls || '') + '" style="width:' + size + 'px;' + (style || '') + '">' + inner + '</div>';
    }

    /* ===================== Хабарламалар (toast) ===================== */

    var TOAST_ICONS = { success: 'bi-check-circle-fill', danger: 'bi-x-circle-fill', warning: 'bi-exclamation-triangle-fill' };

    function toast(type, message) {
        var $t = $('<div class="sd-toast sd-toast-' + type + '" role="alert">' +
            '<span class="ti"><i class="bi ' + (TOAST_ICONS[type] || TOAST_ICONS.warning) + '"></i></span>' +
            '<div class="tt">' + esc(message) + '</div>' +
            '<button type="button" class="tc" aria-label="Жабу"><i class="bi bi-x-lg"></i></button></div>');
        $('#toast-stack').append($t);
        setTimeout(function () { hideToast($t); }, 5000);
    }
    function hideToast($t) { $t.addClass('hiding'); setTimeout(function () { $t.remove(); }, 250); }
    $('#toast-stack').on('click', '.tc', function () { hideToast($(this).closest('.sd-toast')); });

    /* ===================== Кіру беті (лендинг) ===================== */

    function loginView() {
        var roles = [
            ['01', 'user@example.com', 'Өтініш беруші', 'Өтінім жасайды, мәртебесін және хаттарын бақылайды'],
            ['02', 'dispatcher@example.com', 'Диспетчер', 'Барлық өтінімді көреді, орындаушыға тағайындайды'],
            ['03', 'worker@example.com', 'Орындаушы', 'Тапсырманы жұмысқа алады, аяқтайды немесе қабылдамайды']
        ];
        var reasons = [
            ['bi-inbox', 'Бір орталық', 'Барлық өтінім бір жерде: IT, сантехника, электрика, жиһаз — ештеңе жоғалмайды.'],
            ['bi-diagram-3', 'Анық жол', 'Әр өтінім «Жаңа» мәртебесінен «Орындалды» мәртебесіне дейінгі қадамдармен көрінеді.'],
            ['bi-envelope-paper', 'Email-хабарлама', 'Орындаушы тағайындалғанда және мәртебе өзгергенде хат автоматты түрде жіберіледі.'],
            ['bi-clock-history', 'Толық тарих', 'Кім, қашан, қандай мәртебеге ауыстырды және қандай түсініктеме қалдырды — бәрі сақталады.'],
            ['bi-shield-lock', 'Қауіпсіз қол жеткізу', 'Әр рөл тек өзіне рұқсат етілгенді көреді, бөтен бет ашылса — 403.']
        ];
        return '<main class="lp">' +
            '<header class="lp-nav"><a class="brand" href="#login">' + brand() + '</a>' +
            '<nav class="lp-links d-none d-md-flex">' +
            '<button type="button" data-scroll="lp-reasons">Мүмкіндіктер</button>' +
            '<button type="button" data-scroll="lp-login">Рөлдер</button>' +
            '<a href="#about">Жоба туралы</a>' +
            '<button type="button" data-scroll="lp-login">Кіру</button></nav>' +
            '<div class="lp-social"><a href="https://github.com/ulanazamat2008-ai/mini-service-desk" target="_blank" rel="noopener" aria-label="GitHub"><i class="bi bi-github"></i></a>' +
            '<button type="button" data-scroll="lp-login" aria-label="Кіру"><i class="bi bi-person-circle"></i></button></div></header>' +

            '<section class="lp-hero">' + scene({ palette: 0, seed: 11, peak: true, frame: true }) +
            '<div class="lp-hero-content"><div class="lp-eyebrow">Өтінімдерді бір жерден басқарыңыз</div>' +
            '<h1 class="lp-title">Mini Service<br>Desk</h1>' +
            '<p class="lp-sub">Қызмет көрсетуге өтінімдер жүйесі — IT-қолдау мен жөндеу жұмыстары толық бақылауда</p></div>' +
            '<button type="button" class="lp-scroll" data-scroll="lp-reasons">Толығырақ</button></section>' +

            '<section class="lp-section" id="lp-reasons"><div class="lp-eyebrow">Мүмкіндіктер</div>' +
            '<h2 class="lp-h2">Бес себеп: неге Service Desk қолдану керек</h2>' +
            '<div class="reasons"><div class="dcluster dcluster-left d-none d-xl-block">' +
            diamond(300, { palette: 4, seed: 3, terraces: true }, '', 'left:0;top:0') +
            diamond(190, { palette: 1, seed: 8 }, '', 'left:150px;top:190px') +
            diamond(140, { palette: 3, seed: 21, peak: true }, '', 'left:260px;top:40px') +
            diamond(96, { icon: 'bi-tools' }, '', 'left:70px;top:330px') +
            '</div><div class="reason-list">' + reasons.map(function (x) {
                return '<div class="reason"><div class="reason-title"><i class="bi ' + x[0] + '"></i>' + x[1] + '</div><div class="reason-text">' + x[2] + '</div></div>';
            }).join('') + '</div><div class="dcluster dcluster-right d-none d-xl-block">' +
            diamond(290, { palette: 0, seed: 5, terraces: true }, '', 'right:0;top:30px') +
            diamond(180, { palette: 2, seed: 14 }, '', 'right:150px;top:230px') +
            diamond(120, { icon: 'bi-headset' }, '', 'right:250px;top:60px') +
            '</div></div>' +
            '<button type="button" class="btn btn-outline-gold mt-5" data-scroll="lp-login">Жүйеге кіру</button></section>' +

            '<section class="lp-section lp-login-section" id="lp-login"><div class="lp-eyebrow">Рөлдер</div>' +
            '<h2 class="lp-h2">Рөліңізді таңдап, жүйеге кіріңіз</h2>' +
            '<div class="login-grid"><div class="login-panel">' + scene({ palette: 1, seed: 42, peak: true }) +
            '<div class="auth-card"><h3 class="auth-title">Қош келдіңіз</h3>' +
            '<p class="auth-sub">Email мен құпиясөзді енгізіңіз немесе төмендегі рөлдердің бірін таңдаңыз</p>' +
            '<form id="login-form" novalidate>' +
            '<div class="field mb-3"><label for="email" class="form-label">Email</label>' +
            '<div class="input-icon"><i class="bi bi-envelope"></i><input type="email" class="form-control" id="email" placeholder="name@company.kz" autocomplete="username"></div>' +
            '<div class="invalid-feedback" id="email-error">Дұрыс email енгізіңіз</div></div>' +
            '<div class="field mb-4"><label for="password" class="form-label">Құпиясөз</label>' +
            '<div class="input-icon"><i class="bi bi-lock"></i><input type="password" class="form-control" id="password" placeholder="••••••" autocomplete="current-password">' +
            '<button type="button" class="pass-toggle js-pass-toggle" aria-label="Құпиясөзді көрсету"><i class="bi bi-eye"></i></button></div>' +
            '<div class="invalid-feedback" id="password-error">Құпиясөзді енгізіңіз</div></div>' +
            '<button class="btn btn-gradient btn-lg w-100" type="submit">Кіру <i class="bi bi-arrow-right"></i></button></form>' +
            '<p class="demo-note">Барлығының құпиясөзі: <code>123456</code> · басқа аккаунттар: ' +
            '<a href="#" data-demo-email="user2@example.com">user2</a>, <a href="#" data-demo-email="worker2@example.com">worker2</a></p></div></div>' +
            '<div class="role-list">' + roles.map(function (x) {
                return '<button type="button" class="role-row demo-btn" data-demo-email="' + x[1] + '"><span class="role-no">' + x[0] + '</span>' +
                    '<span class="role-body"><span class="role-title">' + x[2] + '</span><span class="role-text">' + x[3] + '</span>' +
                    '<span class="role-go"><i class="bi bi-arrow-right"></i> Бір басумен кіру</span></span></button>';
            }).join('') +
            '<a href="#about" class="btn btn-outline-gold role-about"><i class="bi bi-journal-check"></i> Жоба туралы және ТЗ</a></div></div></section>' +

            '<footer class="lp-footer"><div class="lp-footer-icons"><a href="https://github.com/ulanazamat2008-ai/mini-service-desk" target="_blank" rel="noopener" aria-label="GitHub"><i class="bi bi-github"></i></a>' +
            '<a href="#about" aria-label="Жоба туралы"><i class="bi bi-journal-text"></i></a><button type="button" data-scroll="lp-login" aria-label="Кіру"><i class="bi bi-box-arrow-in-right"></i></button></div>' +
            '<div>Mini Service Desk · ' + new Date().getFullYear() + ' · Деректер сіздің браузеріңізде сақталады</div></footer></main>';
    }

    /* ===================== Қосымша қабығы ===================== */

    function menuFor(user) {
        var m = [];
        if (user.role === 'user') m = [['my', 'Менің өтінімдерім', 'bi-grid-1x2'], ['create', 'Өтінім жасау', 'bi-plus-circle']];
        if (user.role === 'dispatcher') m = [['dispatcher', 'Барлық өтінімдер', 'bi-kanban']];
        if (user.role === 'worker') m = [['worker', 'Менің тапсырмаларым', 'bi-list-task']];
        m.push(['mail', 'Пошта', 'bi-envelope-paper']);
        m.push(['about', 'Жоба туралы', 'bi-journal-check']);
        return m;
    }

    function shellView(user) {
        var nav = menuFor(user).map(function (i) {
            return '<a class="nav-link" href="#' + i[0] + '" data-route="' + i[0] + '"><i class="bi ' + i[2] + '"></i><span>' + esc(i[1]) + '</span>' +
                (i[0] === 'mail' ? '<span class="badge-count d-none" id="mail-count"></span>' : '') + '</a>';
        }).join('');
        return '<aside class="sidebar offcanvas-lg offcanvas-start" id="sidebar" tabindex="-1" aria-label="Мәзір"><div class="sidebar-inner">' +
            '<div class="d-flex align-items-center justify-content-between">' +
            '<a class="brand" href="#' + HOME[user.role] + '">' + brand() + '</a>' +
            '<button type="button" class="btn-close btn-close-white d-lg-none mb-4" data-bs-dismiss="offcanvas" data-bs-target="#sidebar" aria-label="Жабу"></button></div>' +
            '<div class="sidebar-label">Навигация</div><nav class="nav flex-column">' + nav + '</nav>' +
            '<div class="sidebar-promo"><i class="bi bi-bell"></i><div>Өзгерістер туралы хабарламалар <b>email</b>-ге жіберіледі — оларды «Пошта» бөлімінен көресіз</div></div>' +
            '<div class="sidebar-footer">' +
            '<div class="user-card">' + avatar(user.name, 'avatar-lg') + '<div class="min-w-0"><div class="user-name text-truncate">' + esc(user.name) + '</div><div class="user-role">' + esc(ROLES[user.role]) + '</div></div></div>' +
            '<button type="button" class="btn btn-reset-demo w-100 js-reset-demo"><i class="bi bi-arrow-counterclockwise"></i> <span>Деректерді бастапқы күйге қайтару</span></button>' +
            '<button type="button" class="btn btn-logout w-100 js-logout"><i class="bi bi-box-arrow-right"></i> Шығу</button>' +
            '</div></div></aside>' +
            '<div class="app-main"><header class="topbar">' +
            '<button class="btn btn-icon d-lg-none" type="button" data-bs-toggle="offcanvas" data-bs-target="#sidebar" aria-label="Мәзірді ашу"><i class="bi bi-list"></i></button>' +
            '<div class="topbar-crumbs"><span class="text-muted d-none d-sm-inline">Mini Service Desk</span><i class="bi bi-chevron-right text-muted small d-none d-sm-inline"></i><span class="fw-semibold" id="crumb-title"></span></div>' +
            '<div class="ms-auto d-flex align-items-center gap-2">' +
            '<span class="role-chip"><i class="bi bi-person-badge"></i><span class="d-none d-sm-inline">' + esc(ROLES[user.role]) + '</span></span>' +
            '</div></header>' +
            '<main class="content" id="page"></main>' +
            '<footer class="app-footer">Mini Service Desk · ' + new Date().getFullYear() + ' · Қызмет көрсетуге өтінімдер жүйесі</footer></div>';
    }

    /* ===================== Компоненттер ===================== */

    function statsView(counts, hide) {
        hide = hide || [];
        return '<div class="stats-grid mb-4">' + Object.keys(STATUSES).filter(function (k) { return hide.indexOf(k) === -1; }).map(function (k) {
            var s = STATUSES[k];
            return '<button type="button" class="stat-card sd-card ' + s[1] + ' js-stat" data-status="' + k + '">' +
                '<span class="stat-icon"><i class="bi ' + s[2] + '"></i></span>' +
                '<span class="stat-text"><span class="stat-value">' + counts[k] + '</span><span class="stat-label">' + s[0] + '</span></span></button>';
        }).join('') + '</div>';
    }

    function tableView(tickets, o) {
        var colspan = 5 + (o.author ? 1 : 0) + (o.worker ? 1 : 0);
        var statusOptions = Object.keys(STATUSES).map(function (k) { return '<option value="' + k + '">' + STATUSES[k][0] + '</option>'; }).join('');
        var catOptions = Object.keys(CATEGORIES).map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('');
        var rows = tickets.map(function (t) {
            var a = findUser(t.author_id), w = t.worker_id ? findUser(t.worker_id) : null;
            return '<tr class="ticket-row" data-status="' + t.status + '" data-category="' + esc(t.category) + '" data-href="#ticket-' + t.id + '">' +
                '<td><span class="ticket-id">#' + t.id + '</span></td>' +
                '<td><a href="#ticket-' + t.id + '" class="ticket-title">' + esc(t.title) + '</a><div class="ticket-desc">' + esc(t.description) + '</div></td>' +
                '<td><span class="cat-chip"><i class="bi ' + catIcon(t.category) + '"></i>' + esc(t.category) + '</span></td>' +
                (o.author ? '<td><span class="person">' + avatar(a.name) + esc(a.name) + '</span></td>' : '') +
                (o.worker ? '<td>' + (w ? '<span class="person">' + avatar(w.name) + esc(w.name) + '</span>' : '<span class="text-muted small"><i class="bi bi-hourglass"></i> тағайындалмаған</span>') + '</td>' : '') +
                '<td>' + statusPill(t.status) + '</td>' +
                '<td class="text-nowrap small"><div class="fw-medium">' + fmtDay(t.created_at) + '</div><div class="text-muted">' + fmtTime(t.created_at) + '</div></td></tr>';
        }).join('');
        return '<div class="sd-card"><div class="toolbar">' +
            '<div class="search-box"><i class="bi bi-search"></i><input type="search" id="search" class="form-control js-search" placeholder="' + esc(o.placeholder || 'Нөмір, тақырып, сипаттама бойынша іздеу...') + '"></div>' +
            '<select id="filter-status" class="form-select js-filter-status" aria-label="Мәртебе"><option value="">Барлық мәртебелер</option>' + statusOptions + '</select>' +
            (o.categoryFilter ? '<select id="filter-category" class="form-select js-filter-category" aria-label="Санат"><option value="">Барлық санаттар</option>' + catOptions + '</select>' : '') +
            '<button type="button" class="btn btn-icon js-reset-filters" title="Сүзгілерді тазалау" aria-label="Сүзгілерді тазалау"><i class="bi bi-arrow-counterclockwise"></i></button>' +
            '<div class="toolbar-count">Көрсетілді: <b class="js-visible-count">' + tickets.length + '</b> / ' + tickets.length + '</div></div>' +
            '<div class="table-responsive"><table class="table sd-table align-middle mb-0"><thead><tr>' +
            '<th style="width:70px">№</th><th>Өтінім</th><th>Санат</th>' +
            (o.author ? '<th>Өтініш беруші</th>' : '') + (o.worker ? '<th>Орындаушы</th>' : '') +
            '<th>Мәртебе</th><th>Құрылды</th></tr></thead><tbody>' + rows +
            '<tr class="no-results ' + (tickets.length ? 'd-none' : '') + '"><td colspan="' + colspan + '"><div class="empty">' +
            '<i class="bi ' + (tickets.length ? 'bi-search' : 'bi-inbox') + '"></i>' +
            '<div class="fw-semibold">' + (tickets.length ? 'Ештеңе табылмады' : 'Әзірге өтінім жоқ') + '</div>' +
            '<div class="small">' + (tickets.length ? 'Іздеу шарттарын өзгертіп көріңіз' : 'Өтінімдер осында пайда болады') + '</div></div></td></tr>' +
            '</tbody></table></div></div>';
    }

    var EYEBROWS = { 'Менің өтінімдерім': 'Өтініш беруші', 'Барлық өтінімдер': 'Диспетчер', 'Менің тапсырмаларым': 'Орындаушы', 'Жаңа өтінім': 'Өтінім жасау', 'Пошта': 'Хабарламалар', 'Жоба туралы': 'Техникалық тапсырма' };
    function pageHead(title, sub, right) {
        var h = hashStr(title);
        return '<div class="page-head page-banner">' + scene({ palette: h % 5, seed: h, terraces: h % 2 === 0 }) +
            '<div class="pb-content"><div class="page-eyebrow">' + esc(EYEBROWS[title] || 'Service Desk') + '</div><h1 class="page-title">' + esc(title) + '</h1><p class="page-sub">' + esc(sub) + '</p></div>' +
            (right ? '<div class="pb-right">' + right + '</div>' : '') + '</div>';
    }
    function sortNewest(list) { return list.slice().sort(function (a, b) { return b.id - a.id; }); }

    /* ===================== Беттер ===================== */

    function pageMy(user) {
        var list = sortNewest(db.tickets.filter(function (t) { return t.author_id === user.id; }));
        return {
            title: 'Менің өтінімдерім',
            html: pageHead('Менің өтінімдерім', 'Барлық өтінімдеріңіз және олардың қазіргі мәртебесі',
                '<a href="#create" class="btn btn-gradient"><i class="bi bi-plus-lg"></i> Өтінім жасау</a>') +
                statsView(countByStatus(list)) + tableView(list, { worker: true })
        };
    }

    function pageDispatcher() {
        var list = sortNewest(db.tickets), c = countByStatus(list);
        var right = c.new > 0 ? '<button type="button" class="btn btn-soft js-stat-shortcut" data-status="new"><i class="bi bi-inbox"></i> Тағайындауды күтуде: <b>' + c.new + '</b></button>' : '';
        return {
            title: 'Барлық өтінімдер',
            html: pageHead('Барлық өтінімдер', 'Өтінімдерді орындаушыларға бөліп, орындалуын бақылаңыз', right) +
                statsView(c) + tableView(list, { author: true, worker: true, categoryFilter: true, placeholder: 'Нөмір, тақырып, өтініш беруші, орындаушы бойынша іздеу...' })
        };
    }

    function pageWorker(user) {
        var list = sortNewest(db.tickets.filter(function (t) { return t.worker_id === user.id; }));
        return {
            title: 'Менің тапсырмаларым',
            html: pageHead('Менің тапсырмаларым', 'Сізге тағайындалған өтінімдер') +
                statsView(countByStatus(list), ['new']) + tableView(list, { author: true, placeholder: 'Нөмір, тақырып, өтініш беруші бойынша іздеу...' })
        };
    }

    function pageCreate() {
        var tiles = Object.keys(CATEGORIES).map(function (c, i) {
            return '<div class="cat-tile"><input type="radio" name="category" id="cat-' + i + '" value="' + esc(c) + '">' +
                '<label for="cat-' + i + '"><i class="bi ' + CATEGORIES[c] + '"></i><span>' + esc(c) + '</span></label></div>';
        }).join('');
        return {
            title: 'Жаңа өтінім',
            html: pageHead('Жаңа өтінім', 'Мәселені сипаттаңыз — диспетчер орындаушы тағайындайды, ал сізге хабарлама келеді') +
                '<div class="row g-4"><div class="col-xl-8">' +
                '<form id="create-ticket-form" class="sd-card p-4 p-md-5" novalidate>' +
                '<div class="field mb-4"><label for="title" class="form-label">Тақырып <span class="req">*</span></label>' +
                '<input type="text" class="form-control form-control-lg" id="title" maxlength="150" placeholder="Мысалы: 214-кабинетте принтер жұмыс істемейді">' +
                '<div class="invalid-feedback">Тақырып 3-тен 150 таңбаға дейін болуы керек</div></div>' +
                '<div class="field mb-4"><div class="form-label">Санат <span class="req">*</span></div><div class="cat-grid" id="category-grid">' + tiles + '</div>' +
                '<div class="invalid-feedback" id="category-error">Санатты таңдаңыз</div></div>' +
                '<div class="field mb-4"><label for="description" class="form-label">Мәселенің сипаттамасы <span class="req">*</span></label>' +
                '<textarea class="form-control" id="description" rows="6" maxlength="2000" placeholder="Не болды, қай жерде және қашаннан бері? Не істеп көрдіңіз?"></textarea>' +
                '<div class="d-flex justify-content-between align-items-start gap-2 mt-1"><div class="invalid-feedback" id="desc-error">Сипаттама 10-нан 2000 таңбаға дейін болуы керек</div>' +
                '<small class="char-counter ms-auto"><span id="desc-counter">0</span> / 2000</small></div></div>' +
                '<div class="field mb-4"><div class="form-label">Фото <span class="text-muted fw-normal">(міндетті емес)</span></div>' +
                '<input type="file" class="visually-hidden" id="photo" accept="image/jpeg,image/png,image/gif,image/webp">' +
                '<label for="photo" class="dropzone" id="dropzone"><span class="dz-empty"><i class="bi bi-cloud-arrow-up"></i>' +
                '<span class="dz-title">Фотоны осында сүйреп әкеліңіз немесе <u>файлды таңдаңыз</u></span><span class="dz-hint">JPG, PNG, GIF немесе WEBP · 5 МБ-қа дейін</span></span>' +
                '<span class="dz-filled"><img id="photo-preview" alt="Алдын ала қарау"><span class="dz-file"><i class="bi bi-image"></i> <span id="photo-name"></span></span>' +
                '<button type="button" class="btn btn-sm btn-soft-danger" id="photo-remove"><i class="bi bi-trash"></i> Алып тастау</button></span></label>' +
                '<div class="invalid-feedback" id="photo-error">Тек 5 МБ-тан аспайтын суретті жүктеуге болады</div></div>' +
                '<div class="d-flex flex-wrap gap-2"><button type="submit" class="btn btn-gradient btn-lg"><i class="bi bi-send"></i> Өтінімді жіберу</button>' +
                '<a href="#my" class="btn btn-ghost btn-lg">Болдырмау</a></div></form></div>' +
                '<div class="col-xl-4"><div class="sd-card p-4 tips-card"><div class="tips-icon"><i class="bi bi-lightbulb"></i></div>' +
                '<h2 class="h6 fw-bold mt-3">Жақсы өтінімді қалай жазу керек</h2><ul class="tips-list">' +
                '<li><i class="bi bi-check2"></i>Тақырыпта мәселені қысқа әрі түсінікті атаңыз</li>' +
                '<li><i class="bi bi-check2"></i>Кабинетті, қабатты немесе жабдық нөмірін көрсетіңіз</li>' +
                '<li><i class="bi bi-check2"></i>Мәселе қашаннан бері бар екенін жазыңыз</li>' +
                '<li><i class="bi bi-check2"></i>Фото тіркеңіз — шебер не алу керегін тезірек түсінеді</li></ul></div>' +
                '<div class="sd-card p-4 mt-4"><h2 class="h6 fw-bold mb-3">Әрі қарай не болады</h2><div class="mini-steps">' +
                '<div>' + statusPill('new') + '<span>өтінім құрылды</span></div>' +
                '<div>' + statusPill('assigned') + '<span>диспетчер шебер тағайындады</span></div>' +
                '<div>' + statusPill('in_progress') + '<span>шебер жұмыс істеп жатыр</span></div>' +
                '<div>' + statusPill('done') + '<span>дайын, сізге хат келеді</span></div></div></div></div></div>'
        };
    }

    function pageTicket(user, id, highlightLast) {
        var t = findTicket(id);
        if (!t) return errorPage(404, 'Өтінім табылмады', 'Мұндай өтінім жоқ.');
        if (!canView(user, t)) return errorPage(403, 'Қол жеткізу тыйым салынған', 'Сізде бұл өтінімге қол жеткізу құқығы жоқ.');

        var author = findUser(t.author_id), worker = t.worker_id ? findUser(t.worker_id) : null;
        var history = db.history.filter(function (h) { return h.ticket_id === t.id; }).sort(function (a, b) { return a.id - b.id; });
        var actions = allowedActions(user, t);
        var canAssign = user.role === 'dispatcher' && !isFinal(t.status);
        var prev = '';
        history.forEach(function (h) { if (h.new_status === t.status) prev = h.old_status || ''; });

        var timeline = history.map(function (h, i) {
            var u = findUser(h.user_id);
            var change = (h.new_status && h.old_status !== h.new_status)
                ? '<div class="timeline-change">' + (h.old_status ? statusPill(h.old_status) + '<i class="bi bi-arrow-right text-muted"></i>' : '') + statusPill(h.new_status) + '</div>' : '';
            return '<li class="timeline-item' + (highlightLast && i === history.length - 1 ? ' is-new' : '') + '">' +
                '<span class="timeline-dot ' + STATUSES[h.new_status][1] + '"><i class="bi ' + STATUSES[h.new_status][2] + '"></i></span>' +
                '<div class="timeline-head"><strong>' + esc(u.name) + '</strong><span class="role">' + esc(ROLES[u.role]) + '</span><span class="time">' + fmtDate(h.created_at) + '</span></div>' +
                change + (h.comment ? '<div class="timeline-comment">' + nl2br(h.comment) + '</div>' : '') + '</li>';
        }).join('');

        var assignCard = '';
        if (canAssign) {
            var opts = db.users.filter(function (u) { return u.role === 'worker'; }).map(function (w) {
                return '<option value="' + w.id + '"' + (t.worker_id === w.id ? ' selected' : '') + '>' + esc(w.name) + '</option>';
            }).join('');
            assignCard = '<div class="sd-card p-4 mb-4" id="assign-card"><h2 class="card-heading"><i class="bi bi-person-plus"></i> Орындаушы тағайындау</h2>' +
                '<form id="assign-form" data-id="' + t.id + '" novalidate><div class="field mb-3"><select class="form-select" id="worker-select" aria-label="Орындаушы"><option value="">— орындаушыны таңдаңыз —</option>' + opts + '</select>' +
                '<div class="invalid-feedback">Орындаушыны таңдаңыз</div></div>' +
                '<button type="submit" class="btn btn-gradient w-100"><i class="bi bi-person-check"></i> Тағайындау</button></form></div>';
        }

        var statusCard = '';
        if (actions.length) {
            statusCard = '<div class="sd-card p-4" id="status-card"><h2 class="card-heading"><i class="bi bi-arrow-repeat"></i> Мәртебені өзгерту</h2>' +
                '<form id="status-form" data-id="' + t.id + '" novalidate><div class="mb-3"><label for="comment" class="form-label">Түсініктеме</label>' +
                '<textarea id="comment" class="form-control" rows="4" maxlength="2000" placeholder="Не істелді / неге қабылданбады"></textarea>' +
                '<div class="invalid-feedback" id="comment-error">Түсініктеме міндетті</div>' +
                '<div class="form-text"><i class="bi bi-info-circle"></i> «Аяқтау» және «Қабылдамау» кезінде түсініктеме міндетті</div></div>' +
                '<div class="d-grid gap-2" id="status-buttons">' + actions.map(function (a) {
                    return '<button type="button" class="btn btn-status btn-status-' + a[0] + '" name="status" value="' + a[0] + '" data-requires-comment="' + (requiresComment(a[0]) ? 1 : 0) + '">' +
                        '<i class="bi ' + (ACTION_ICONS[a[0]] || 'bi-arrow-right') + '"></i> ' + esc(a[1]) + '</button>';
                }).join('') + '</div></form></div>';
        }

        var note = '';
        if (!actions.length && !canAssign) {
            note = (user.role === 'user' && !isFinal(t.status))
                ? '<div class="sd-card p-4 note-card"><i class="bi bi-envelope-paper"></i><div><b>Мәртебені осы жерден бақылаңыз.</b><br>Әр өзгеріс туралы сізге email-ге хат келеді.</div></div>'
                : '<div class="sd-card p-4 note-card"><i class="bi bi-lock"></i><div><b>Өтінім жабылды.</b><br>Онымен енді ешқандай әрекет жасауға болмайды.</div></div>';
        }

        return {
            title: '№' + t.id + ' өтінім',
            html: '<a href="#' + HOME[user.role] + '" class="back-link"><i class="bi bi-arrow-left"></i> Тізімге оралу</a>' +
                '<div class="ticket-hero sd-card">' + scene({ palette: t.id % 5, seed: t.id * 97, peak: t.id % 2 === 1, birds: false }) + '<div class="ticket-hero-top"><div class="min-w-0">' +
                '<div class="ticket-hero-id">Өтінім #' + t.id + ' · <i class="bi ' + catIcon(t.category) + '"></i> ' + esc(t.category) + '</div>' +
                '<h1 class="ticket-hero-title">' + esc(t.title) + '</h1></div>' +
                '<span id="ticket-status" class="status-lg">' + statusPill(t.status) + '</span></div>' +
                '<div class="stepper" id="stepper">' + stepperHtml(t.status, prev) + '</div></div>' +
                '<div class="row g-4"><div class="col-xl-8"><div class="sd-card p-4 mb-4"><div class="meta-grid mb-4">' +
                '<div class="meta-item"><div class="meta-label"><i class="bi bi-person"></i> Өтініш беруші</div><div class="meta-value">' + avatar(author.name) + '<span>' + esc(author.name) + '</span></div></div>' +
                '<div class="meta-item"><div class="meta-label"><i class="bi bi-tools"></i> Орындаушы</div><div class="meta-value">' +
                (worker ? avatar(worker.name) + '<span>' + esc(worker.name) + '</span>' : '<span class="text-muted fw-normal">тағайындалмаған</span>') + '</div></div>' +
                '<div class="meta-item"><div class="meta-label"><i class="bi bi-calendar3"></i> Құрылған күні</div><div class="meta-value">' + fmtDate(t.created_at) + '</div></div></div>' +
                '<h2 class="section-label">Сипаттама</h2><p class="ticket-description mb-0">' + nl2br(t.description) + '</p>' +
                (t.photo ? '<h2 class="section-label mt-4">Фото</h2><div class="photo-frame"><img src="' + t.photo + '" alt="Өтінімге фото"></div>' : '') +
                '</div><div class="sd-card p-4"><h2 class="card-heading"><i class="bi bi-clock-history"></i> Өзгерістер тарихы</h2><ul class="timeline" id="timeline">' + timeline + '</ul></div></div>' +
                '<div class="col-xl-4">' + assignCard + statusCard + note + '</div></div>'
        };
    }

    function pageMail(user, scope) {
        var all = scope === 'all';
        var list = db.mails.filter(function (m) { return all || m.to_id === user.id; }).sort(function (a, b) { return b.id - a.id; });
        var items = list.length ? list.map(function (m) {
            return '<div class="sd-card mail-item"><div class="mail-head"><span class="mail-subject"><i class="bi bi-envelope text-primary me-1"></i>' + esc(m.subject) + '</span>' +
                '<span class="mail-time">' + fmtDate(m.created_at) + '</span></div>' +
                '<div class="mail-meta mb-2">Кімге: <b>' + esc(m.to_name) + '</b> &lt;' + esc(m.to_email) + '&gt; · Кімнен: servicedesk@localhost</div>' +
                '<pre class="mail-body">' + esc(m.body) + '</pre></div>';
        }).join('') : '<div class="sd-card"><div class="empty"><i class="bi bi-envelope-open"></i><div class="fw-semibold">Әзірге хат жоқ</div>' +
            '<div class="small">Диспетчер орындаушы тағайындағанда немесе өтінім мәртебесі өзгергенде хаттар пайда болады</div></div></div>';
        return {
            title: 'Пошта',
            html: pageHead('Пошта', 'Жүйе жіберген email-хабарламалар',
                '<div class="mail-tabs"><button type="button" class="js-mail-scope ' + (all ? '' : 'active') + '" data-scope="me">Маған</button>' +
                '<button type="button" class="js-mail-scope ' + (all ? 'active' : '') + '" data-scope="all">Барлық хаттар</button></div>') +
                '<div class="demo-banner"><i class="bi bi-info-circle"></i><div>Хаттар ТЗ-ның 5-тармағы бойынша жіберіледі: орындаушы тағайындалғанда — <b>орындаушыға</b>, ' +
                'мәртебе өзгергенде — <b>өтініш берушіге</b>. PHP-нұсқада олар mail() арқылы жіберіледі немесе mails/ папкасына сақталады.</div></div>' +
                '<div class="mail-list">' + items + '</div>'
        };
    }

    function pageAbout() {
        function card(icon, title, items) {
            return '<div class="sd-card about-card"><h3><i class="bi ' + icon + '"></i>' + title + '</h3><ul>' +
                items.map(function (i) { return '<li><i class="bi bi-check-circle-fill"></i><span>' + i + '</span></li>'; }).join('') + '</ul></div>';
        }
        var stages = [
            ['Беттерді жасау', 'Кіру, өтінімдер тізімі, өтінім жасау, өтінімді қарау беттері'],
            ['Дерекқор және авторизация', '3 кесте (users, tickets, ticket_history), PDO, сессия арқылы кіру'],
            ['Өтінім жасау және тізімдер', 'Әр рөлге өз тізімі: өтініш беруші, диспетчер, орындаушы'],
            ['Мәртебелер мен тағайындау', 'Орындаушы тағайындау, мәртебе ауыстыру, ticket_history-ге тарих жазу'],
            ['Email және JS-интерактив', 'Хабарламалар, формаларды тексеру, іздеу, сүзгілер, бетті жаңартпай ауыстыру']
        ];
        return {
            title: 'Жоба туралы',
            html: pageHead('Жоба туралы', 'Техникалық тапсырманың барлық тармағы қалай орындалғаны') +
                '<div class="about-grid mb-4">' +
                card('bi-people', '1. Пайдаланушы рөлдері', [
                    '<b>Өтініш беруші</b> — өтінім жасайды, өз өтінімдерін және мәртебесін көреді',
                    '<b>Диспетчер</b> — барлық өтінімді көреді, орындаушы тағайындайды, мәртебе өзгертеді',
                    '<b>Орындаушы</b> — өзіне тағайындалғанын көреді, мәртебе өзгертіп түсініктеме қалдырады',
                    'Дерекқорда 5 тест аккаунт, қарапайым кіру формасы (логин + құпиясөз)']) +
                card('bi-diagram-3', '2. Өтінімнің өмірлік циклі', [
                    statusPill('new') + ' — жасалғанда автоматты түрде',
                    statusPill('assigned') + ' — диспетчер орындаушыны таңдады',
                    statusPill('in_progress') + ' — орындаушы жұмысқа алды',
                    statusPill('done') + ' — түсініктеме міндетті',
                    statusPill('rejected') + ' — себебі міндетті']) +
                '<div class="sd-card about-card"><h3><i class="bi bi-database"></i>3. Дерекқор құрылымы</h3><div class="db-table">' +
                '<div><b>users</b>: id, name, email, password_hash, role</div>' +
                '<div><b>tickets</b>: id, title, description, category, status, author_id, worker_id, created_at</div>' +
                '<div><b>ticket_history</b>: id, ticket_id, user_id, old_status, new_status, comment, created_at</div></div></div>' +
                card('bi-ui-checks', '4. Функционалдық талаптар', [
                    'Өтінім жасау формасы: тақырып, санат, сипаттама, 1 фото',
                    'Мәртебелердің түсі: жаңа — көк, орындалуда — сары, орындалды — жасыл',
                    'Өтінім карточкасы және өзгерістер тарихы (таймлайн)',
                    'Диспетчерге: мәртебе және санат бойынша сүзгі (бет жаңармайды)',
                    'Карточкада орындаушы тізімі және «Тағайындау» батырмасы',
                    'Орындаушыға: «Жұмысқа алу», «Аяқтау», «Қабылдамау» + түсініктеме']) +
                card('bi-envelope-paper', '5. Email-хабарламалар', [
                    'Тағайындағанда — орындаушыға: «Сізге жаңа №[ID] өтінім тағайындалды: [Тақырып]»',
                    'Мәртебе өзгергенде — өтініш берушіге: «Сіздің №[ID] өтініміңіздің мәртебесі [Жаңа мәртебе] болып өзгерді. Түсініктеме: [Мәтін]»',
                    'Барлық хат «Пошта» бөлімінде көрінеді']) +
                card('bi-braces', '6. JavaScript / jQuery', [
                    'Формаларды тексеру: бос өтінім жіберілмейді, сипаттама ұзындығы тексеріледі',
                    '«Аяқтау» / «Қабылдамау» басылса, түсініктеме өрісі міндетті болып, қызылмен белгіленеді',
                    'Кесте бойынша кілт сөзбен жылдам іздеу',
                    'Бонус: мәртебе бетті жаңартпай ауысады']) +
                '</div>' +
                '<h2 class="card-heading mt-2"><i class="bi bi-list-ol"></i> 7. Орындау жоспары</h2>' +
                '<div class="stage-list mb-4">' + stages.map(function (s, i) {
                    return '<div class="sd-card stage"><span class="stage-num">' + (i + 1) + '</span><div><div class="stage-title">' + (i + 1) + '-кезең: ' + s[0] + '</div>' +
                        '<div class="stage-text">' + s[1] + '</div></div><i class="bi bi-check-circle-fill stage-ok" title="Орындалды"></i></div>';
                }).join('') + '</div>' +
                '<div class="about-grid">' +
                card('bi-shield-lock', 'Бағалау критерийлері', [
                    '<b>Қауіпсіздік:</b> PDO prepare / execute (SQL-инъекциядан), шығаруда htmlspecialchars() (XSS-тен). Бұл бетте де барлық мәтін экрандалады',
                    '<b>Қол жеткізу құқығы:</b> өтініш беруші диспетчер бетін ашса — «403 Қол жеткізу тыйым салынған»',
                    '<b>Код тазалығы:</b> дерекқор логикасы HTML-ден бөлек файлдарда (actions/, includes/)']) +
                card('bi-code-slash', 'Технологиялар', [
                    'Frontend: HTML5, CSS3, Bootstrap 5, jQuery',
                    'Backend: PHP 8 (процедуралық стиль), PDO',
                    'Дерекқор: MySQL / MariaDB',
                    'PHP-нұсқаның толық коды: <a href="https://github.com/ulanazamat2008-ai/mini-service-desk" target="_blank" rel="noopener">GitHub</a>']) +
                '</div>'
        };
    }

    function errorPage(code, title, text) {
        return {
            title: title,
            html: '<div class="error-page">' + diamond(120, { icon: code === 403 ? 'bi-shield-lock' : 'bi-search' }, 'mx-auto mb-4') + '' +
                '<div class="error-code">' + code + '</div><h2 class="error-title">' + esc(title) + '</h2>' +
                '<p class="text-muted mb-4">' + esc(text) + '</p><a class="btn btn-gradient" href="#home"><i class="bi bi-house"></i> Басты бетке</a></div>'
        };
    }

    /* ===================== Степпер ===================== */

    var STEPS = [['new', 'Жаңа', 'bi-inbox'], ['assigned', 'Тағайындалды', 'bi-person-check'], ['in_progress', 'Орындалуда', 'bi-gear-wide-connected'], ['done', 'Орындалды', 'bi-check2-circle']];

    function stepperHtml(status, prev) {
        var rejected = status === 'rejected', idx = -1, html = '';
        STEPS.forEach(function (st, i) { if (st[0] === (rejected ? prev : status)) idx = i; });
        if (rejected) idx = Math.min(Math.max(idx, 0) + 1, STEPS.length - 1);
        STEPS.forEach(function (st, i) {
            if (rejected && i > idx) return;
            var cls = 'step', icon = st[2], label = st[1];
            if (i < idx) { cls += ' done'; icon = 'bi-check-lg'; }
            else if (i === idx) {
                cls += ' current';
                if (rejected) { cls += ' rejected'; icon = 'bi-x-lg'; label = 'Қабылданбады'; }
                else if (status === 'done') { cls += ' final'; icon = 'bi-check-lg'; }
            }
            html += '<div class="' + cls + '"><div class="step-dot"><i class="bi ' + icon + '"></i></div><div class="step-label">' + label + '</div></div>';
        });
        return html;
    }

    /* ===================== Маршрут (тек #атау түріндегі hash) ===================== */

    var shellFor = null, mailScope = 'me';

    function go(name) {
        if (location.hash === '#' + name) render();
        else location.hash = name;
    }

    function closeSidebar() {
        var el = document.getElementById('sidebar');
        if (el && window.bootstrap) {
            var oc = bootstrap.Offcanvas.getInstance(el);
            if (oc) oc.hide();
        }
    }

    function render(opts) {
        opts = opts || {};
        var user = currentUser();
        var route = (location.hash || '').replace(/^#/, '');
        var $app = $('#app');

        if (!user) {
            shellFor = null;
            if (route === 'about') {
                $('body').removeClass('app').addClass('guest');
                document.title = 'Жоба туралы — Mini Service Desk';
                var p = pageAbout();
                $app.html('<main class="content mx-auto"><a href="#login" class="back-link"><i class="bi bi-arrow-left"></i> Кіру бетіне</a>' + p.html + '</main>');
                window.scrollTo(0, 0);
                return;
            }
            $('body').removeClass('app').addClass('guest');
            document.title = 'Кіру — Mini Service Desk';
            $app.html(loginView());
            return;
        }

        if (route === '' || route === 'login' || route === 'home') { go(HOME[user.role]); return; }

        if (shellFor !== user.id) {
            $('body').removeClass('guest').addClass('app');
            $app.html(shellView(user));
            shellFor = user.id;
        }
        closeSidebar();

        var page, m;
        if (route === 'my') page = user.role === 'user' ? pageMy(user) : null;
        else if (route === 'create') page = user.role === 'user' ? pageCreate() : null;
        else if (route === 'dispatcher') page = user.role === 'dispatcher' ? pageDispatcher() : null;
        else if (route === 'worker') page = user.role === 'worker' ? pageWorker(user) : null;
        else if (route === 'mail') page = pageMail(user, mailScope);
        else if (route === 'about') page = pageAbout();
        else if ((m = route.match(/^ticket-(\d+)$/))) page = pageTicket(user, parseInt(m[1], 10), opts.highlightLast);
        else page = errorPage(404, 'Бет табылмады', 'Мұндай бет жоқ.');

        // Рөлге жатпайтын бет — 403 (URL арқылы ашуға болмайды)
        if (page === null) page = errorPage(403, 'Қол жеткізу тыйым салынған', 'Сіздің рөліңізде бұл бетті қарауға құқық жоқ.');

        document.title = page.title + ' — Mini Service Desk';
        $('#crumb-title').text(page.title);
        $('#page').html(page.html);
        $('.sidebar .nav-link').each(function () {
            var r = $(this).data('route');
            $(this).toggleClass('active', route === r || (r === HOME[user.role] && /^ticket-/.test(route)));
        });
        var mine = db.mails.filter(function (x) { return x.to_id === user.id; }).length;
        $('#mail-count').text(mine).toggleClass('d-none', mine === 0);
        if (!opts.keepScroll) window.scrollTo(0, 0);
    }

    $(window).on('hashchange', function () { render(); });

    /* ===================== Кіру / шығу / қайтару ===================== */

    $(document).on('click', '[data-demo-email]', function (e) {
        e.preventDefault();
        $('#email').val($(this).data('demo-email')).removeClass('is-invalid');
        $('#password').val(PASSWORD).removeClass('is-invalid').focus();
        $('#email-error, #password-error').removeClass('d-block');
        $('.demo-btn').removeClass('active');
        if ($(this).is('.demo-btn')) { $(this).addClass('active'); $('#login-form').trigger('submit'); }
    });

    // Лендингтегі батырмалар: бетті жаңартпай қажетті бөлімге айналдыру
    $(document).on('click', '[data-scroll]', function () {
        var el = document.getElementById($(this).data('scroll'));
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // Пейзаж қабаттарының параллакс эффекті
    var parallaxTick = false;
    $(window).on('scroll', function () {
        if (parallaxTick) return;
        parallaxTick = true;
        requestAnimationFrame(function () {
            parallaxTick = false;
            var y = window.scrollY;
            $('.lp-hero .ly').each(function () { this.style.transform = 'translateY(' + (y * parseFloat(this.getAttribute('data-d'))).toFixed(1) + 'px)'; });
        });
    });

    $(document).on('click', '.js-pass-toggle', function () {
        var $p = $('#password'), show = $p.attr('type') === 'password';
        $p.attr('type', show ? 'text' : 'password');
        $(this).find('i').attr('class', 'bi ' + (show ? 'bi-eye-slash' : 'bi-eye'));
    });

    $(document).on('submit', '#login-form', function (e) {
        e.preventDefault();
        var email = $.trim($('#email').val()).toLowerCase(), pass = $('#password').val();
        var badEmail = !/^\S+@\S+\.\S+$/.test(email), badPass = pass === '';
        $('#email').toggleClass('is-invalid', badEmail);
        $('#email-error').toggleClass('d-block', badEmail);
        $('#password').toggleClass('is-invalid', badPass);
        $('#password-error').toggleClass('d-block', badPass);
        if (badEmail || badPass) return;
        var u = db.users.filter(function (x) { return x.email === email; })[0];
        if (!u || pass !== PASSWORD) { toast('danger', 'Email немесе құпиясөз қате.'); return; }
        setCurrentUser(u);
        toast('success', 'Қош келдіңіз, ' + u.name + '!');
        go(HOME[u.role]);
    });

    $(document).on('input', '#email, #password', function () {
        $(this).removeClass('is-invalid');
        $('#' + this.id + '-error').removeClass('d-block');
    });

    $(document).on('click', '.js-logout', function () {
        closeSidebar();
        setCurrentUser(null);
        toast('success', 'Жүйеден шықтыңыз.');
        go('login');
    });

    var resetTimer = null;
    $(document).on('click', '.js-reset-demo', function () {
        var $b = $(this);
        if (!$b.hasClass('confirm')) {
            $b.addClass('confirm').find('span').text('Растау үшін тағы басыңыз');
            clearTimeout(resetTimer);
            resetTimer = setTimeout(function () { $b.removeClass('confirm').find('span').text('Деректерді бастапқы күйге қайтару'); }, 4000);
            return;
        }
        resetDemo();
        var u = currentUser();
        toast('success', 'Деректер бастапқы күйге қайтарылды.');
        go(u ? HOME[u.role] : 'login');
    });

    $(document).on('click', '.js-mail-scope', function () {
        mailScope = $(this).data('scope');
        render({ keepScroll: true });
    });

    /* ===================== Іздеу және сүзгілер (бет жаңармайды) ===================== */

    function applyFilters() {
        var query = $.trim($('.js-search').val() || '').toLowerCase();
        var status = $('.js-filter-status').val() || '';
        var category = $('.js-filter-category').val() || '';
        var $rows = $('.sd-table tbody tr.ticket-row'), visible = 0;
        $rows.each(function () {
            var $r = $(this);
            var match = (!status || $r.data('status') === status) &&
                        (!category || $r.data('category') === category) &&
                        (!query || $r.text().toLowerCase().indexOf(query) !== -1);
            $r.toggle(match);
            if (match) visible++;
        });
        $('.no-results').toggleClass('d-none', visible > 0 || !$rows.length);
        $('.js-visible-count').text(visible);
        $('.js-stat').removeClass('active').filter('[data-status="' + status + '"]').addClass('active');
    }

    $(document).on('input', '.js-search', applyFilters);
    $(document).on('change', '.js-filter-status, .js-filter-category', applyFilters);
    $(document).on('click', '.js-stat, .js-stat-shortcut', function () {
        var s = $(this).data('status'), $sel = $('.js-filter-status');
        $sel.val($sel.val() === s ? '' : s);
        applyFilters();
    });
    $(document).on('click', '.js-reset-filters', function () {
        $('.js-search').val('');
        $('.js-filter-status, .js-filter-category').val('');
        applyFilters();
    });
    $(document).on('click', '.ticket-row', function (e) {
        if (!$(e.target).closest('a').length) location.hash = $(this).data('href').replace('#', '');
    });

    /* ===================== Өтінім жасау ===================== */

    var photoData = null;

    function readPhoto(file, done) {
        // Фотоны кішірейтеміз, браузер қоймасына сыюы үшін
        var reader = new FileReader();
        reader.onload = function () {
            var img = new Image();
            img.onload = function () {
                var max = 1000, k = Math.min(1, max / Math.max(img.width, img.height));
                var c = document.createElement('canvas');
                c.width = Math.round(img.width * k);
                c.height = Math.round(img.height * k);
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                done(c.toDataURL('image/jpeg', 0.8));
            };
            img.onerror = function () { done(null); };
            img.src = reader.result;
        };
        reader.onerror = function () { done(null); };
        reader.readAsDataURL(file);
    }

    function showPhoto(file) {
        var ok = file && PHOTO_TYPES.indexOf(file.type) !== -1 && file.size <= MAX_PHOTO;
        $('#dropzone').removeClass('has-file').toggleClass('is-invalid', !!file && !ok);
        $('#photo-error').toggleClass('d-block', !!file && !ok);
        photoData = null;
        if (!ok) return;
        readPhoto(file, function (data) {
            if (!data) { $('#dropzone').addClass('is-invalid'); $('#photo-error').addClass('d-block'); return; }
            photoData = data;
            $('#photo-preview').attr('src', data);
            $('#photo-name').text(file.name + ' · ' + (file.size / 1024 / 1024).toFixed(2) + ' МБ');
            $('#dropzone').addClass('has-file');
        });
    }

    $(document).on('change', '#photo', function () { showPhoto(this.files[0]); });
    $(document).on('click', '#photo-remove', function (e) {
        e.preventDefault();
        e.stopPropagation();
        $('#photo').val('');
        photoData = null;
        $('#dropzone').removeClass('has-file is-invalid');
        $('#photo-error').removeClass('d-block');
    });
    $(document).on('dragover dragenter', '#dropzone', function (e) { e.preventDefault(); $(this).addClass('dragover'); });
    $(document).on('dragleave', '#dropzone', function (e) { e.preventDefault(); $(this).removeClass('dragover'); });
    $(document).on('drop', '#dropzone', function (e) {
        e.preventDefault();
        $(this).removeClass('dragover');
        var files = e.originalEvent.dataTransfer && e.originalEvent.dataTransfer.files;
        if (files && files.length) showPhoto(files[0]);
    });

    $(document).on('input', '#description', function () {
        var len = $(this).val().length;
        $('#desc-counter').text(len).parent().toggleClass('text-danger', len > 0 && len < 10);
        $('#desc-error').removeClass('d-block');
        $(this).removeClass('is-invalid');
    });
    $(document).on('input', '#title', function () { $(this).removeClass('is-invalid'); });
    $(document).on('change', 'input[name=category]', function () {
        $('#category-grid').removeClass('is-invalid');
        $('#category-error').removeClass('d-block');
    });

    $(document).on('submit', '#create-ticket-form', function (e) {
        e.preventDefault();
        var user = currentUser();
        if (!user || user.role !== 'user') return;
        var title = $.trim($('#title').val());
        var category = $('input[name=category]:checked').val() || '';
        var description = $.trim($('#description').val());
        var badTitle = title.length < 3 || title.length > 150;
        var badCategory = !CATEGORIES[category];
        var badDesc = description.length < 10 || description.length > 2000;
        var badPhoto = $('#dropzone').hasClass('is-invalid');

        $('#title').toggleClass('is-invalid', badTitle);
        $('#category-grid').toggleClass('is-invalid', badCategory);
        $('#category-error').toggleClass('d-block', badCategory);
        $('#description').toggleClass('is-invalid', badDesc);
        $('#desc-error').toggleClass('d-block', badDesc);

        if (badTitle || badCategory || badDesc || badPhoto) {
            var $first = $('#create-ticket-form .is-invalid').first();
            if ($first.length) {
                window.scrollTo({ top: Math.max($first.offset().top - 120, 0), behavior: 'smooth' });
                if ($first.is('input, textarea')) $first.focus();
            }
            return;
        }

        var t = createTicket(user, title, category, description, photoData);
        if (!save()) {
            t.photo = null;
            save();
            toast('warning', 'Фото браузер қоймасына сыймады, өтінім фотосыз сақталды.');
        }
        photoData = null;
        toast('success', '№' + t.id + ' өтінім құрылды. Мәртебе өзгергенде сізге email арқылы хабарлаймыз.');
        go('ticket-' + t.id);
    });

    /* ===================== Орындаушы тағайындау ===================== */

    $(document).on('submit', '#assign-form', function (e) {
        e.preventDefault();
        var user = currentUser(), t = findTicket(parseInt($(this).data('id'), 10));
        var wid = parseInt($('#worker-select').val(), 10);
        if (!wid) {
            $('#worker-select').addClass('is-invalid').closest('.field').find('.invalid-feedback').addClass('d-block');
            return;
        }
        var err = assignWorker(user, t, wid);
        if (err) { toast('danger', err); return; }
        save();
        toast('success', '«' + findUser(wid).name + '» орындаушы болып тағайындалды. Оған хабарлама жіберілді.');
        render({ keepScroll: true, highlightLast: true });
    });
    $(document).on('change', '#worker-select', function () {
        $(this).removeClass('is-invalid').closest('.field').find('.invalid-feedback').removeClass('d-block');
    });

    /* ===================== Мәртебені өзгерту (бет жаңармайды) ===================== */

    $(document).on('mouseenter focus', '#status-form button[data-requires-comment=1]', function () {
        $('#comment').addClass('is-required');
    });
    $(document).on('mouseleave blur', '#status-form button[data-requires-comment=1]', function () {
        if (!$('#comment').hasClass('is-invalid')) $('#comment').removeClass('is-required');
    });
    $(document).on('input', '#comment', function () {
        if ($.trim($(this).val()) !== '') $(this).removeClass('is-invalid');
    });

    $(document).on('click', '#status-form button[name=status]', function () {
        var user = currentUser();
        var t = findTicket(parseInt($('#status-form').data('id'), 10));
        var status = $(this).val();
        var comment = $.trim($('#comment').val());

        if (requiresComment(status) && comment === '') {
            $('#comment').attr('required', true).addClass('is-invalid is-required').focus();
            $('#comment-error').text(status === 'done' ? 'Не істелгенін жазыңыз' : 'Қабылдамау себебін көрсетіңіз');
            return;
        }

        var $btn = $(this), html = $btn.html();
        $('#status-form button').prop('disabled', true);
        $btn.html('<span class="spinner-border spinner-border-sm"></span> Сақталуда...');

        setTimeout(function () {
            var err = changeStatus(user, t, status, comment);
            if (err) {
                $('#status-form button').prop('disabled', false);
                $btn.html(html);
                toast('danger', err);
                return;
            }
            save();
            toast('success', 'Мәртебе «' + STATUSES[status][0] + '» болып өзгерді. Өтініш берушіге хабарлама жіберілді.');
            render({ keepScroll: true, highlightLast: true });
        }, 350);
    });

    /* ===================== Бет жаңарғанда толтырылған өрістерді сақтау ===================== */

    var DRAFT_FIELDS = ['title', 'description', 'comment', 'search'];

    function snapshot() {
        var d = { route: (location.hash || '').replace(/^#/, ''), cat: $('input[name=category]:checked').val() || '' };
        DRAFT_FIELDS.forEach(function (id) { var el = document.getElementById(id); if (el) d[id] = el.value; });
        return d;
    }

    function start(data) {
        render();
        if (data && data.route && data.route === (location.hash || '').replace(/^#/, '')) {
            DRAFT_FIELDS.forEach(function (id) {
                var el = document.getElementById(id);
                if (el && typeof data[id] === 'string' && data[id] !== '') { el.value = data[id]; $(el).trigger('input'); }
            });
            if (data.cat) $('input[name=category]').filter(function () { return this.value === data.cat; }).prop('checked', true);
        }
    }

    var hot = window.claude && window.claude.hot;
    if (hot && hot.snapshot) hot.snapshot(snapshot);
    if (hot && hot.ready) hot.ready(start);
    else start(hot && hot.data ? hot.data : {});
});
