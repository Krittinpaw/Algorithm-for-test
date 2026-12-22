// AlgoExam Coach — SPA Controller
// Zero dependencies, works straight from GitHub Pages on Phone / iPad / Desktop

(function () {
  const STORAGE_KEY = 'algoexam_state_v1';
  const FRIENDS = ['ICE', 'MOST', 'FIN'];
  const TABS = [
    { id: 'overview', label: 'เข้าใจโจทย์', icon: '🎯' },
    { id: 'viz', label: 'แอนิเมชัน', icon: '🎬' },
    { id: 'code', label: 'แปลโค้ดทีละบรรทัด', icon: '🔍' },
    { id: 'bigo', label: 'Big-O', icon: '⚡' },
    { id: 'qa', label: 'คำถามอาจารย์', icon: '🎓' }
  ];

  const defaultState = {
    friend: 'ICE',
    probId: null, // null = Home
    tab: 'overview',
    theme: 'light',
    hideAnswers: false,
    progress: {}, // { ICE: { '01a': { read: true, viz: false, qa: false } } }
    finDrafts: {} // session-only temp pasted code for FIN
  };

  let state = loadState();
  let activeWalkIdx = 0;
  let codeViewMode = 'line'; // 'line' | 'all' | 'block'
  let activeLineNo = null;
  let vizState = { probId: null, friend: null, preset: null, stepIdx: 0, built: null, timer: null, speed: 1200 };
  let examTimer = { seconds: 15 * 60, running: false, interval: null };
  let toastTimer = null;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return { ...defaultState, ...saved, finDrafts: {} };
    } catch {
      return { ...defaultState };
    }
  }
  function saveState() {
    try {
      const toSave = {
        friend: state.friend,
        theme: state.theme,
        progress: state.progress
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch {}
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
  }

  function getProgress(friend, probId) {
    return (state.progress[friend] && state.progress[friend][probId]) || { read: false, viz: false, qa: false };
  }
  function toggleProgress(friend, probId, key) {
    state.progress[friend] = state.progress[friend] || {};
    state.progress[friend][probId] = { ...getProgress(friend, probId) };
    state.progress[friend][probId][key] = !state.progress[friend][probId][key];
    saveState();
    renderSidebar();
    const p = state.progress[friend][probId];
    if (p.read && p.viz && p.qa) showToast(`🎉 เยี่ยมมาก! ${friend} พร้อมสอบข้อ ${probId.toUpperCase()} แล้ว!`);
  }
  function countDoneProblems(friend) {
    return window.PROBLEMS.filter(p => {
      const pr = getProgress(friend, p.id);
      return pr.read && pr.viz && pr.qa;
    }).length;
  }

  function getProb(id) {
    return window.PROBLEMS.find(p => p.id === id) || window.PROBLEMS[0];
  }
  function getSub(friend, probId) {
    return (window.SUBMISSIONS[friend] && window.SUBMISSIONS[friend][probId]) || null;
  }
  function getRaw(friend, probId) {
    return (window.RAW_CODES[friend] && window.RAW_CODES[friend][probId]) || null;
  }
  function countSubmittedFiles(friend) {
    return window.PROBLEMS.filter(p => Boolean(getRaw(friend, p.id) && getSub(friend, p.id))).length;
  }
  function hasCode(friend, probId) {
    return Boolean(getRaw(friend, probId) && getSub(friend, probId));
  }

  function syncHash() {
    if (!state.probId) {
      history.replaceState(null, '', `#${state.friend}`);
    } else {
      history.replaceState(null, '', `#${state.friend}/${state.probId}/${state.tab}`);
    }
  }
  function readHash() {
    const h = location.hash.replace(/^#/, '').trim();
    if (!h) return;
    const parts = h.split('/');
    if (FRIENDS.includes(parts[0])) state.friend = parts[0];
    if (parts[1] && window.PROBLEMS.some(p => p.id === parts[1])) {
      state.probId = parts[1];
      if (parts[2] && TABS.some(t => t.id === parts[2])) state.tab = parts[2];
    }
  }

  function stopVizTimer() {
    if (vizState.timer) {
      clearInterval(vizState.timer);
      vizState.timer = null;
    }
  }

  function closeDrawer() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('drawerBackdrop').classList.remove('open');
  }
  function openDrawer() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('drawerBackdrop').classList.add('open');
  }

  function setTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#0b1120' : '#2563EB';
    saveState();
  }

  function navigate(probId, tab) {
    stopVizTimer();
    state.probId = probId;
    if (tab) state.tab = tab;
    else if (!probId) state.tab = 'overview';
    activeWalkIdx = 0;
    activeLineNo = null;
    closeDrawer();
    syncHash();
    renderAll();
    document.getElementById('mainContent').scrollTop = 0;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function switchFriend(friend) {
    if (!FRIENDS.includes(friend)) return;
    stopVizTimer();
    state.friend = friend;
    activeWalkIdx = 0;
    activeLineNo = null;
    vizState.built = null; // rebuild for friend's exact algorithm!
    saveState();
    syncHash();
    renderAll();
    showToast(`สลับเป็นโค้ดและบทเรียนของ ${friend} แล้ว`);
  }

  // ---------- Render Header & Sidebar ----------
  function renderTopbar() {
    document.querySelectorAll('.friend-pill').forEach(btn => {
      const f = btn.dataset.friend;
      const active = f === state.friend;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    document.querySelectorAll('.bnav-btn').forEach(btn => {
      const act = btn.dataset.bnav;
      btn.classList.toggle('active', (act === 'home' && !state.probId) || (act === 'problems' && !!state.probId));
    });
  }

  function renderSidebar() {
    const done = countDoneProblems(state.friend);
    const total = window.PROBLEMS.length;
    const submitted = countSubmittedFiles(state.friend);
    document.getElementById('sidebarFriendName').textContent = state.friend;
    document.getElementById('sidebarFriendStatus').textContent =
      submitted === total ? `มีไฟล์โค้ดครบ ${total} ข้อ` : `มีไฟล์โค้ด ${submitted}/${total} ข้อ (ยังขาดบางสัปดาห์)`;
    document.getElementById('sidebarProgressText').textContent = `${done}/${total} ข้อ`;
    document.getElementById('sidebarProgressBar').style.width = `${(done / total) * 100}%`;
    document.getElementById('btnSidebarHome').classList.toggle('active', !state.probId);

    const weeks = [1, 2, 3];
    const navHtml = weeks.map(w => {
      const list = window.PROBLEMS.filter(p => p.week === w);
      return `<div>
        <div class="week-label">WEEK ${w} · ${w === 1 ? 'Map / Prefix / Set' : w === 2 ? 'Sparse Table / LCA' : 'Greedy / Heap'}</div>
        <div class="prob-nav-list">
          ${list.map(p => {
            const pr = getProgress(state.friend, p.id);
            const cnt = (pr.read ? 1 : 0) + (pr.viz ? 1 : 0) + (pr.qa ? 1 : 0);
            const dotCls = cnt === 3 ? 'done' : cnt > 0 ? 'partial' : '';
            const sub = getSub(state.friend, p.id);
            return `<button class="prob-nav-item ${state.probId === p.id ? 'active' : ''}" data-open-prob="${p.id}">
              <span class="prob-code">${p.code}</span>
              <span class="prob-nav-text">
                <strong>${esc(p.title)}</strong>
                <small>${sub ? esc(sub.timeBigO) : esc(p.defaultBigO)}</small>
              </span>
              <span class="prob-status-dot ${dotCls}" title="${cnt}/3 เช็กลิสต์"></span>
            </button>`;
          }).join('')}
        </div>
      </div>`;
    }).join('');

    const nav = document.getElementById('problemNav');
    nav.innerHTML = navHtml;
    nav.querySelectorAll('[data-open-prob]').forEach(btn => {
      btn.addEventListener('click', () => navigate(btn.dataset.openProb, state.probId ? state.tab : 'overview'));
    });
  }

  // ---------- Render Home View ----------
  function renderHome() {
    const main = document.getElementById('mainContent');
    const iceDone = countDoneProblems('ICE');
    const mostDone = countDoneProblems('MOST');
    const finDone = countDoneProblems('FIN');

    main.innerHTML = `<div class="fade-in">
      <section class="hero">
        <div class="hero-kicker">📚 Algorithm Design 2569 · สรุปเตรียมสอบครบทั้ง 9 ข้อ</div>
        <h1>คู่มือนัดอธิบายโค้ด (10%)</h1>
        <p>ออกแบบมาให้เพื่อนที่ยังไม่เก่งโค้ดเข้าใจได้จริงทั้งใน <strong>โทรศัพท์ · iPad · คอมพิวเตอร์</strong> — มีแอนิเมชันไล่การทำงานทีละขั้น แปลโค้ดจริงทีละบรรทัด วิเคราะห์ Big-O และแนวตอบคำถามอาจารย์ครบทั้ง 4 ข้อ!</p>
        <div class="hero-actions">
          <button class="btn hero-btn-white" id="heroStartBtn">▶ เริ่มติวข้อแรกของ ${state.friend} (01A)</button>
          <button class="btn hero-btn-ghost" id="heroRandomBtn">🎲 สุ่มซ้อมสอบจริง 1 ข้อ</button>
          <button class="btn hero-btn-ghost" id="heroCheatBtn">⚡ ตารางเทียบ Big-O ทั้งหมด</button>
        </div>
      </section>

      <div class="slide-grid">
        <div class="slide-pill"><strong>คนละ 1 ครั้ง</strong><span>ครั้งละ 15 นาที (มีนาฬิกาจับเวลาด้านบน!)</span></div>
        <div class="slide-pill"><strong>แบ่งเป็นกลุ่มย่อย</strong><span>เริ่มนัดได้ตั้งแต่ครึ่งเทอมแรก</span></div>
        <div class="slide-pill"><strong>เลือก 1 ข้อ</strong><span>จากงานที่ส่งแล้ว ไม่บอกล่วงหน้าว่าข้อไหน</span></div>
        <div class="slide-pill"><strong>เปิดโค้ดได้</strong><span>วัดว่าเข้าใจ ไม่ใช่จำได้ (คะแนนบวกง่ายมาก!)</span></div>
      </div>

      <div class="teacher-4q-banner" aria-label="4 คำถามที่อาจเจอจากสไลด์อาจารย์">
        <div class="tq-mini"><span class="tq-num">1</span><span><strong>ทำไมวิธีนี้ถูกต้อง?</strong> (ข้อโต้แย้งสั้น ๆ ไม่ต้องเป็นทางการ)</span></div>
        <div class="tq-mini"><span class="tq-num">2</span><span><strong>เวลาทำงานเท่าไร</strong> มาจากตรงไหนของโค้ด?</span></div>
        <div class="tq-mini highlight"><span class="tq-num">3</span><span>ลองคิดชุดทดสอบที่ทำให้โค้ดที่ง่ายกว่านี้พัง!</span></div>
        <div class="tq-mini"><span class="tq-num">4</span><span><strong>ถ้าเปลี่ยนเงื่อนไขโจทย์เป็น ...</strong> ต้องแก้ตรงไหน?</span></div>
      </div>

      <div class="section-head">
        <div>
          <h2>เลือกชื่อเพื่อน (ตามโฟลเดอร์ที่ให้ไว้)</h2>
          <p>แต่ละคนใช้วิธีเขียนโค้ดไม่เหมือนกัน — เว็บนี้แยกคำอธิบาย โค้ด และแอนิเมชันตามไฟล์จริงของแต่ละคน!</p>
        </div>
      </div>
      <div class="friend-cards">
        ${[
          { id: 'ICE', cls: 'avatar-ice', letter: 'I', files: 'มีไฟล์ครบ 9 ข้อ (.cpp)', note: 'เด่น: map (box_count), lg[] O(1), inline LCA, เติม dummy 0', done: iceDone },
          { id: 'MOST', cls: 'avatar-most', letter: 'M', files: 'มีไฟล์ครบ 9 ข้อ (.cpp)', note: 'เด่น: Sort+BS, struct+cmp, แยกฟังก์ชัน lca(), รวมเศษ rem+1', done: mostDone },
          { id: 'FIN', cls: 'avatar-fin', letter: 'F', files: 'มีไฟล์ครบ 9 ข้อ (.cpp)', note: 'เด่น: 01A map (seen), 02A scanf+lg[]+int, 02B vector<int>, 02C up[N][18]', done: finDone }
        ].map(f => `
          <button class="friend-card ${state.friend === f.id ? 'active' : ''}" data-pick-friend="${f.id}">
            <div class="friend-card-top">
              <span class="avatar ${f.cls}">${f.letter}</span>
              <div>
                <div class="friend-card-name">${f.id}</div>
                <div class="friend-card-meta">${f.files}</div>
              </div>
            </div>
            <div style="font-size:13px;color:var(--text-2)">${f.note}</div>
            <div class="progress-row" style="margin:0;margin-top:auto">
              <span>ความพร้อม</span><strong>${f.done}/9 ข้อ</strong>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${(f.done / 9) * 100}%"></div></div>
          </button>`).join('')}
      </div>
      <div class="section-head">
        <div>
          <h2>โจทย์ทั้งหมดของ ${state.friend} (Week 1–3)</h2>
          <p>กดเข้าไปเรียนทีละข้อ — มีทั้งคำอธิบายภาษาคน แอนิเมชัน แปลโค้ดทีละบรรทัด Big-O และแนวตอบอาจารย์</p>
        </div>
      </div>
      <div class="problem-grid">
        ${window.PROBLEMS.map(p => {
          const sub = getSub(state.friend, p.id);
          const pr = getProgress(state.friend, p.id);
          const cnt = (pr.read ? 1 : 0) + (pr.viz ? 1 : 0) + (pr.qa ? 1 : 0);
          return `<button class="prob-card" data-open-prob="${p.id}">
            <div class="prob-card-top">
              <span class="badge badge-blue">W${p.week} · ${p.code}</span>
              <span class="badge ${cnt === 3 ? 'badge-green' : cnt > 0 ? 'badge-amber' : 'badge-violet'}">${cnt === 3 ? 'พร้อมสอบ ✓' : `${cnt}/3 เช็กลิสต์`}</span>
            </div>
            <h3>${esc(p.title)}</h3>
            <p>${esc(p.subtitle)}</p>
            <div class="prob-card-foot">
              <span class="mono" style="font-weight:700;color:var(--primary)">${sub ? esc(sub.timeBigO) : esc(p.defaultBigO)}</span>
              <span style="color:var(--muted)">เปิดติว →</span>
            </div>
          </button>`;
        }).join('')}
      </div>
    </div>`;

    document.getElementById('heroStartBtn').addEventListener('click', () => navigate('01a', 'overview'));
    document.getElementById('heroRandomBtn').addEventListener('click', triggerRandomExam);
    document.getElementById('heroCheatBtn').addEventListener('click', openBigOModal);
    main.querySelectorAll('[data-pick-friend]').forEach(b => b.addEventListener('click', () => switchFriend(b.dataset.pickFriend)));
    main.querySelectorAll('[data-open-prob]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.openProb, 'overview')));
  }

  // ---------- Render Problem Detail View ----------
  function renderProblem() {
    const main = document.getElementById('mainContent');
    const p = getProb(state.probId);
    const sub = getSub(state.friend, p.id);
    const idx = window.PROBLEMS.findIndex(x => x.id === p.id);
    const prevP = idx > 0 ? window.PROBLEMS[idx - 1] : null;
    const nextP = idx < window.PROBLEMS.length - 1 ? window.PROBLEMS[idx + 1] : null;
    const pr = getProgress(state.friend, p.id);

    let tabHtml = '';
    if (state.tab === 'overview') tabHtml = renderOverviewTab(p, sub);
    if (state.tab === 'viz') tabHtml = `<div id="vizMount"></div>`;
    if (state.tab === 'code') tabHtml = renderCodeTab(p, sub);
    if (state.tab === 'bigo') tabHtml = renderBigOTab(p, sub);
    if (state.tab === 'qa') tabHtml = renderQATab(p, sub);

    main.innerHTML = `<div class="fade-in">
      <div class="prob-header">
        <div class="prob-breadcrumb">
          <button class="btn btn-soft btn-sm" id="btnBackHome">← หน้าแรก</button>
          <span>/</span>
          <span>WEEK ${p.week}</span>
          <span>/</span>
          <span>${p.code}</span>
          <span>·</span>
          <span class="badge ${state.friend === 'FIN' ? 'badge-amber' : 'badge-blue'}">กำลังดูของ: ${state.friend}</span>
        </div>
        <div class="prob-title-row">
          <div>
            <h1>${p.code}: ${esc(p.title)}</h1>
            <p class="prob-subtitle">${esc(p.subtitle)}</p>
          </div>
          <div class="tag-row">
            ${p.tags.slice(0, 2).map(tg => `<span class="badge badge-violet">${esc(tg)}</span>`).join('')}
            <span class="badge badge-blue">⏱ ${esc(p.limits.time)}</span>
            <span class="badge badge-amber">💾 ${esc(p.limits.mem)}</span>
          </div>
        </div>
        <div class="prob-quick-stats">
          <div class="stat-box accent-blue">
            <span class="stat-k">Time Complexity (${state.friend})</span>
            <span class="stat-v">${sub ? esc(sub.timeBigO) : esc(p.defaultBigO)}</span>
          </div>
          <div class="stat-box accent-green">
            <span class="stat-k">Space Complexity</span>
            <span class="stat-v">${sub ? esc(sub.spaceBigO) : esc(p.defaultSpace)}</span>
          </div>
          <div class="stat-box">
            <span class="stat-k">วิธีที่ ${state.friend} ใช้</span>
            <span class="stat-v" style="font-family:var(--font-sans);font-size:13px">${sub ? esc(sub.algoName) : 'โหมดทบทวนโจทย์กลาง'}</span>
          </div>
          <div class="stat-box accent-amber">
            <span class="stat-k">ถ้าใช้วิธีตรง ๆ (Naive)</span>
            <span class="stat-v" style="font-size:13px;font-family:var(--font-sans)">${esc(p.naiveLabel)}</span>
          </div>
        </div>
      </div>

      ${!hasCode(state.friend, p.id) ? `
      <div class="notice-banner" style="margin-top:0">
        <span class="notice-banner-icon">💡</span>
        <div>
          <strong>ยังไม่มีไฟล์โค้ดของ ${state.friend} ในโฟลเดอร์ ${state.friend}/WEEK${p.week} (${p.code})</strong>
          คำอธิบายโจทย์ แอนิเมชัน และคำถามอาจารย์ด้านล่างใช้ได้ครบ! ส่วนแท็บ "แปลโค้ดทีละบรรทัด" สามารถวางหรือเลือกไฟล์ .cpp ชั่วคราวบนเครื่องได้ครับ
        </div>
      </div>` : ''}

      <div class="tab-bar" role="tablist">
        ${TABS.map(t => `<button class="tab-btn ${state.tab === t.id ? 'active' : ''}" data-tab="${t.id}" role="tab" aria-selected="${state.tab === t.id}">${t.icon} ${t.label}</button>`).join('')}
      </div>

      <section id="tabPanel">${tabHtml}</section>

      <div class="check-row" aria-label="เช็กลิสต์ความพร้อม">
        <button class="check-pill ${pr.read ? 'checked' : ''}" data-check="read">${pr.read ? '✅' : '⬜'} เข้าใจโจทย์ &amp; โค้ดแล้ว</button>
        <button class="check-pill ${pr.viz ? 'checked' : ''}" data-check="viz">${pr.viz ? '✅' : '⬜'} ไล่แอนิเมชันแล้ว</button>
        <button class="check-pill ${pr.qa ? 'checked' : ''}" data-check="qa">${pr.qa ? '✅' : '⬜'} ซ้อมตอบ 4 คำถามได้</button>
      </div>

      <div class="prob-pager">
        ${prevP ? `<button class="btn btn-outline" id="btnPrevProb">← ${prevP.code} ${esc(prevP.title)}</button>` : `<div></div>`}
        ${nextP ? `<button class="btn btn-primary" id="btnNextProb">${nextP.code} ${esc(nextP.title)} →</button>` : `<button class="btn btn-primary" id="btnNextProb">กลับหน้าแรก (ครบ 9 ข้อแล้ว 🎉)</button>`}
      </div>
    </div>`;

    document.getElementById('btnBackHome').addEventListener('click', () => navigate(null));
    main.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {
      stopVizTimer();
      state.tab = b.dataset.tab;
      syncHash();
      renderProblem();
    }));
    main.querySelectorAll('[data-check]').forEach(b => b.addEventListener('click', () => {
      toggleProgress(state.friend, p.id, b.dataset.check);
      b.classList.toggle('checked');
      const key = b.dataset.check;
      const np = getProgress(state.friend, p.id)[key];
      const labels = { read: 'เข้าใจโจทย์ & โค้ดแล้ว', viz: 'ไล่แอนิเมชันแล้ว', qa: 'ซ้อมตอบ 4 คำถามได้' };
      b.textContent = `${np ? '✅' : '⬜'} ${labels[key]}`;
    }));
    if (prevP) document.getElementById('btnPrevProb').addEventListener('click', () => navigate(prevP.id, state.tab));
    document.getElementById('btnNextProb').addEventListener('click', () => navigate(nextP ? nextP.id : null, state.tab));

    if (state.tab === 'viz') mountVisualizer(p.id);
    if (state.tab === 'code') bindCodeEvents(p, sub);
    if (state.tab === 'bigo') bindBigOEvents(p);
    if (state.tab === 'qa') bindQAEvents();
  }

  function renderOverviewTab(p, sub) {
    return `
      <div class="analogy-box">
        <h3>💡 ${esc(p.analogy.title)}</h3>
        <p>${esc(p.analogy.body)}</p>
      </div>
      <div class="card">
        <h2 class="card-title">🧠 วิธีคิดทีละขั้น (ก่อนไปอ่านโค้ด!)</h2>
        <ul class="step-list">
          ${p.steps.map((s, i) => `<li class="step-item"><span class="step-num">${i + 1}</span><span>${esc(s)}</span></li>`).join('')}
        </ul>
      </div>
      <div class="two-col" style="margin-top:18px">
        <div class="card" style="margin-top:0">
          <h2 class="card-title">🧪 ตัวอย่างข้อมูลเข้า – ออก</h2>
          <div class="sample-box" style="grid-template-columns:1fr">
            <div class="io-panel"><span class="io-label">ข้อมูลเข้า (Input)</span><pre>${esc(p.sample.in)}</pre></div>
            <div class="io-panel"><span class="io-label">ข้อมูลออก (Output)</span><pre>${esc(p.sample.out)}</pre></div>
          </div>
          <p style="margin:10px 0 0;font-size:13.5px;color:var(--text-2)">${esc(p.sample.explain)}</p>
        </div>
        <div class="card" style="margin-top:0">
          <h2 class="card-title">📏 ข้อจำกัด &amp; จุดที่ต้องระวัง</h2>
          <div class="tag-row" style="margin-bottom:10px">
            <span class="badge badge-blue">⏱ ${esc(p.limits.time)}</span>
            <span class="badge badge-amber">💾 ${esc(p.limits.mem)}</span>
          </div>
          <ul style="margin:0 0 12px;padding-left:18px;font-size:14px;color:var(--text-2)">
            <li style="margin-bottom:6px"><strong>ขนาดข้อมูล:</strong> ${esc(p.limits.n)}</li>
            <li style="margin-bottom:6px"><strong>ช่วงค่า:</strong> ${esc(p.limits.val)}</li>
          </ul>
          <div class="tag-row">
            ${p.tags.map(tg => `<span class="badge badge-violet">${esc(tg)}</span>`).join('')}
          </div>
        </div>
      </div>
      ${sub ? `<div class="info-callout good" style="margin-top:18px">
        <strong>🎯 กดดูต่อได้เลย!</strong>
        กดแท็บ <strong>🎬 แอนิเมชัน</strong> เพื่อดูภาพเคลื่อนไหวของวิธี <em>${esc(sub.algoName)}</em> หรือกด <strong>🔍 แปลโค้ดทีละบรรทัด</strong> เพื่ออ่านโค้ดจริงของ ${state.friend} ทีละบรรทัดแบบไม่เครียด!
      </div>` : ''}
      <div class="card" style="margin-top:18px">
        <h2 class="card-title">🤝 เปรียบเทียบแนวคิด: ICE vs MOST</h2>
        <div class="cmp-grid">
          <div class="cmp-card ${state.friend === 'ICE' ? 'mine' : ''}">
            <h4><span class="avatar avatar-ice">I</span> ${esc(p.compare.ICE.title)} ${state.friend === 'ICE' ? '<span class="badge badge-blue">กำลังดู</span>' : ''}</h4>
            <ul>${p.compare.ICE.pros.map(x => `<li style="color:var(--green)">✅ ${esc(x)}</li>`).join('')}</ul>
            <ul>${p.compare.ICE.cons.map(x => `<li style="color:var(--amber)">⚠️ ${esc(x)}</li>`).join('')}</ul>
          </div>
          <div class="cmp-card ${state.friend === 'MOST' ? 'mine' : ''}">
            <h4><span class="avatar avatar-most">M</span> ${esc(p.compare.MOST.title)} ${state.friend === 'MOST' ? '<span class="badge badge-violet">กำลังดู</span>' : ''}</h4>
            <ul>${p.compare.MOST.pros.map(x => `<li style="color:var(--green)">✅ ${esc(x)}</li>`).join('')}</ul>
            <ul>${p.compare.MOST.cons.map(x => `<li style="color:var(--amber)">⚠️ ${esc(x)}</li>`).join('')}</ul>
          </div>
        </div>
      </div>`;
  }

  // ---------- Visualizer Tab (stable controls + smooth step animations on phone/iPad/PC) ----------
  function mountVisualizer(probId) {
    try {
      if (!window.VisualizerEngine || typeof window.VisualizerEngine.build !== 'function') {
        throw new Error('VisualizerEngine failed to load');
      }
      if (vizState.probId !== probId || vizState.friend !== state.friend || !vizState.built) {
        const built0 = window.VisualizerEngine.build(probId, state.friend, null);
        vizState.probId = probId;
        vizState.friend = state.friend;
        vizState.preset = built0.presets[0].id;
        vizState.built = built0;
        vizState.stepIdx = 0;
      }
      renderVisualizer(true);
    } catch (err) {
      const mount = document.getElementById('vizMount');
      if (mount) {
        mount.innerHTML = `<div class="card"><div class="info-callout danger"><strong>⚠️ โหลดแอนิเมชันไม่สำเร็จ</strong>ลองรีเฟรชหน้าเว็บ (หรือล้างแคชเบราว์เซอร์) อีกครั้งนะครับ · รายละเอียด: ${esc(err && err.message ? err.message : err)}</div></div>`;
      }
    }
  }

  function renderVisualizer(fullBuild) {
    const mount = document.getElementById('vizMount');
    if (!mount || !vizState.built) return;
    const { presets, steps, render } = vizState.built;
    const idx = Math.max(0, Math.min(steps.length - 1, vizState.stepIdx));
    vizState.stepIdx = idx;
    const cur = steps[idx];

    const stageEl = document.getElementById('vizStage');
    const needShell = fullBuild || !stageEl;

    if (needShell) {
      mount.innerHTML = `<div class="card viz-card">
        <div class="viz-toolbar">
          <div>
            <h2 class="card-title" style="margin:0">🎬 แอนิเมชันการทำงาน (${hasCode(state.friend, vizState.probId) ? state.friend : 'แนวคิดกลาง'})</h2>
            <small style="color:var(--muted)">กด "เล่นอัตโนมัติ" หรือ "ถัดไป" ทีละขั้น · ลื่นทั้งมือถือ iPad และคอม</small>
          </div>
          <div class="viz-preset-bar">
            ${presets.map(pr => `<button type="button" class="preset-btn ${pr.bad ? 'bad-preset' : ''} ${vizState.preset === pr.id ? 'active' : ''}" data-preset="${pr.id}">${esc(pr.label)}</button>`).join('')}
          </div>
        </div>

        <div class="viz-progress-bar" aria-hidden="true"><div class="viz-progress-fill" id="vizProgFill"></div></div>
        <div class="viz-stage" id="vizStage"></div>

        <div class="viz-narration" id="vizNarration">
          <span class="viz-step-badge" id="vizStepBadge">1 / ${steps.length}</span>
          <div class="viz-narration-text" id="vizNarrText"></div>
        </div>

        <div class="viz-controls">
          <div class="viz-ctrl-group viz-btn-grid">
            <button type="button" class="btn btn-soft btn-sm" id="vizReset" title="รีเซ็ต">⏮ รีเซ็ต</button>
            <button type="button" class="btn btn-outline btn-sm" id="vizPrev">◀ ก่อนหน้า</button>
            <button type="button" class="btn btn-primary btn-sm" id="vizPlay">▶ เล่นอัตโนมัติ</button>
            <button type="button" class="btn btn-outline btn-sm" id="vizNext">ถัดไป ▶</button>
          </div>
          <div class="viz-scrub-row">
            <input class="viz-scrubber" type="range" id="vizScrub" min="0" max="${steps.length - 1}" value="${idx}" aria-label="เลื่อนขั้นตอนแอนิเมชัน">
            <select class="speed-select" id="vizSpeed" aria-label="ความเร็ว">
              <option value="2000" ${vizState.speed === 2000 ? 'selected' : ''}>0.5×</option>
              <option value="1200" ${vizState.speed === 1200 ? 'selected' : ''}>1×</option>
              <option value="600" ${vizState.speed === 600 ? 'selected' : ''}>2×</option>
            </select>
          </div>
        </div>
      </div>`;

      mount.querySelectorAll('[data-preset]').forEach(btn => btn.addEventListener('click', () => {
        stopVizTimer();
        vizState.preset = btn.dataset.preset;
        vizState.built = window.VisualizerEngine.build(vizState.probId, state.friend, vizState.preset);
        vizState.stepIdx = 0;
        renderVisualizer(true);
      }));
      document.getElementById('vizReset').addEventListener('click', () => { stopVizTimer(); vizState.stepIdx = 0; renderVisualizer(false); });
      document.getElementById('vizPrev').addEventListener('click', () => { stopVizTimer(); if (vizState.stepIdx > 0) vizState.stepIdx--; renderVisualizer(false); });
      document.getElementById('vizNext').addEventListener('click', () => { stopVizTimer(); if (vizState.stepIdx < vizState.built.steps.length - 1) vizState.stepIdx++; renderVisualizer(false); });
      document.getElementById('vizScrub').addEventListener('input', (e) => { stopVizTimer(); vizState.stepIdx = Number(e.target.value); renderVisualizer(false); });
      document.getElementById('vizSpeed').addEventListener('change', (e) => {
        vizState.speed = Number(e.target.value);
        if (vizState.timer) { stopVizTimer(); startVizAuto(); }
      });
      document.getElementById('vizPlay').addEventListener('click', () => {
        if (vizState.timer) { stopVizTimer(); updateVizButtons(); }
        else {
          if (vizState.stepIdx >= vizState.built.steps.length - 1) vizState.stepIdx = 0;
          renderVisualizer(false);
          startVizAuto();
          updateVizButtons();
        }
      });
    }

    // Update only the changing stage & narration (keeps touch events & scrubber unbroken!)
    const sEl = document.getElementById('vizStage');
    const nEl = document.getElementById('vizNarration');
    try {
      sEl.innerHTML = render(cur);
    } catch (err) {
      sEl.innerHTML = `<div class="info-callout danger">เกิดข้อผิดพลาดตอนวาดขั้นตอนนี้: ${esc(err && err.message ? err.message : err)}</div>`;
      stopVizTimer();
    }
    sEl.classList.remove('viz-step-anim');
    void sEl.offsetWidth; // trigger fresh CSS animation cleanly on every step!
    sEl.classList.add('viz-step-anim');

    document.getElementById('vizStepBadge').textContent = `${idx + 1} / ${steps.length}`;
    document.getElementById('vizNarrText').innerHTML = cur.msg;
    nEl.classList.remove('viz-narr-anim');
    void nEl.offsetWidth;
    nEl.classList.add('viz-narr-anim');

    const pct = steps.length > 1 ? (idx / (steps.length - 1)) * 100 : 100;
    const fill = document.getElementById('vizProgFill');
    if (fill) fill.style.width = `${pct}%`;

    const scrub = document.getElementById('vizScrub');
    if (scrub) {
      scrub.max = String(steps.length - 1);
      scrub.value = String(idx);
    }
    updateVizButtons();
  }

  function updateVizButtons() {
    if (!vizState.built) return;
    const idx = vizState.stepIdx;
    const total = vizState.built.steps.length;
    const bPrev = document.getElementById('vizPrev');
    const bNext = document.getElementById('vizNext');
    const bPlay = document.getElementById('vizPlay');
    if (bPrev) bPrev.disabled = idx <= 0;
    if (bNext) bNext.disabled = idx >= total - 1;
    if (bPlay) {
      bPlay.textContent = vizState.timer ? '⏸ หยุด' : (idx >= total - 1 ? '↻ เล่นซ้ำ' : '▶ เล่นอัตโนมัติ');
      bPlay.classList.toggle('is-playing', Boolean(vizState.timer));
    }
  }

  function startVizAuto() {
    stopVizTimer();
    vizState.timer = setInterval(() => {
      if (!vizState.built || state.tab !== 'viz') { stopVizTimer(); return; }
      if (vizState.stepIdx < vizState.built.steps.length - 1) {
        vizState.stepIdx++;
        renderVisualizer(false);
      } else {
        stopVizTimer();
        updateVizButtons();
      }
    }, vizState.speed);
  }

  function getLineNotes(friend, probId) {
    if (!window.LINE_NOTES) return {};
    return (window.LINE_NOTES[friend] && window.LINE_NOTES[friend][probId]) || {};
  }

  // ---------- Code Walkthrough Tab (Line-by-Line WHY + All Lines + Block Summary) ----------
  function renderCodeTab(p, sub) {
    if (!hasCode(state.friend, p.id)) {
      const draft = state.finDrafts[p.id] || '';
      return `<div class="empty-fin-card">
        <h3>📂 ยังไม่มีไฟล์โค้ดของ ${state.friend} ในโฟลเดอร์ ${state.friend}/WEEK${p.week} (${p.code})</h3>
        <p style="margin:0 0 10px;font-size:14px">หากมีไฟล์ <span class="inline-code">.cpp</span> อยู่ในเครื่อง สามารถเลือกไฟล์หรือวางโค้ดลงด้านล่างเพื่อเปิดอ่านเทียบกับโจทย์และ Big-O ได้เลย (เก็บไว้ชั่วคราวในหน้านี้ ไม่ได้อัปโหลดขึ้นเซิร์ฟเวอร์!)</p>
        <div class="fin-upload-box">
          <input type="file" id="finFileInput" accept=".cpp,.cc,.c,.txt" style="max-width:100%">
          <button class="btn btn-outline btn-sm" id="btnFinPeekIce">ดูโค้ด ICE เทียบแทน</button>
          <button class="btn btn-outline btn-sm" id="btnFinPeekMost">ดูโค้ด MOST เทียบแทน</button>
        </div>
        <textarea id="finPasteBox" rows="5" placeholder="หรือวางโค้ด C++ ของ FIN ตรงนี้..." style="width:100%;margin-top:10px;padding:10px;border-radius:10px;border:1px solid var(--border);background:var(--surface);font-family:var(--font-mono);font-size:12.5px">${esc(draft)}</textarea>
        ${draft ? `<div class="raw-preview-code" id="finPreview">${esc(draft)}</div>` : ''}
      </div>`;
    }

    const raw = getRaw(state.friend, p.id);
    if (!raw || !sub) return `<div class="card">ไม่พบไฟล์โค้ด</div>`;
    const lines = raw.code.split('\n');
    const lineNotes = getLineNotes(state.friend, p.id);
    const notedNums = Object.keys(lineNotes).map(Number).sort((a, b) => a - b);

    if (!activeLineNo || !lineNotes[activeLineNo]) {
      activeLineNo = notedNums[0] || 1;
    }

    const headerHtml = `
      <div class="card" style="padding:16px 18px;margin-bottom:14px">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px">
          <div>
            <strong>วิธีของ ${state.friend}: ${esc(sub.algoName)}</strong>
            <div style="font-size:13px;color:var(--muted)">มีคำอธิบายแนวคิดครบทั้ง <strong>${notedNums.length} บรรทัด</strong> — แตะบรรทัดไหนก็ได้เพื่อดูว่า "ทำอะไร" และ "ทำไมถึงเขียนแบบนี้"!</div>
          </div>
          <span class="badge badge-blue mono">${esc(sub.timeBigO)}</span>
        </div>
        <div class="code-mode-bar" role="tablist" aria-label="รูปแบบการอธิบายโค้ด">
          <button class="code-mode-btn ${codeViewMode === 'line' ? 'active' : ''}" data-cmode="line">🎯 ทีละบรรทัด (คลิกดูเหตุผล)</button>
          <button class="code-mode-btn ${codeViewMode === 'all' ? 'active' : ''}" data-cmode="all">📜 อ่านรวดเดียวครบทุกบรรทัด (${notedNums.length})</button>
          <button class="code-mode-btn ${codeViewMode === 'block' ? 'active' : ''}" data-cmode="block">📚 สรุปเป็นช่วง (${sub.walkthrough.length})</button>
        </div>
      </div>`;

    const auditHtml = `
      <div class="card" style="padding:14px 16px;margin-top:14px">
        <strong style="font-size:14px;display:block;margin-bottom:8px">🔎 รีวิวโค้ดของ ${state.friend} (จุดเด่น &amp; ข้อควรระวัง)</strong>
        ${sub.auditTips.map(t => `<div class="info-callout ${t.type === 'good' ? 'good' : 'warn'}" style="margin-top:6px;padding:9px 12px;font-size:13px">${esc(t.text)}</div>`).join('')}
      </div>`;

    if (codeViewMode === 'all') {
      return headerHtml + `
        <div class="all-lines-list">
          ${notedNums.map(no => {
            const info = lineNotes[no];
            const codeTxt = lines[no - 1] || '';
            return `<article class="all-line-card">
              <div class="all-line-top">
                <span class="all-line-num">L${no}</span>
                <span>${esc(codeTxt)}</span>
              </div>
              <div class="all-line-body">
                <div class="all-line-what"><strong>📌 ทำอะไร</strong>${esc(info.what)}</div>
                <div class="all-line-why"><strong>💡 ทำไมต้องเขียนแบบนี้</strong>${esc(info.why)}</div>
              </div>
            </article>`;
          }).join('')}
        </div>` + auditHtml;
    }

    if (codeViewMode === 'block') {
      const hlWalk = sub.walkthrough[activeWalkIdx] || sub.walkthrough[0];
      const [hlStart, hlEnd] = hlWalk.lines;
      return headerHtml + `
        <div class="code-layout">
          <div class="code-card">
            <div class="code-card-head">
              <span class="file-name">📄 ${esc(raw.file)}</span>
              <button class="code-copy-btn" id="btnCopyCode">คัดลอกโค้ด</button>
            </div>
            <div class="code-lines" id="codeLines">
              ${lines.map((ln, i) => {
                const lineNo = i + 1;
                const isHl = lineNo >= hlStart && lineNo <= hlEnd;
                const hasWalk = sub.walkthrough.findIndex(w => lineNo >= w.lines[0] && lineNo <= w.lines[1]);
                return `<div class="code-line ${hasWalk !== -1 ? 'annotated' : ''} ${isHl ? 'highlighted' : ''}" data-ln="${lineNo}" data-walk="${hasWalk}"><span class="ln">${lineNo}</span><span>${esc(ln) || ' '}</span></div>`;
              }).join('')}
            </div>
          </div>
          <div class="walk-list">
            ${sub.walkthrough.map((w, i) => `
              <div class="walk-card ${i === activeWalkIdx ? 'active' : ''}" data-walk-idx="${i}">
                <div class="walk-head">
                  <strong>${i + 1}. ${esc(w.title)}</strong>
                  <span class="walk-lines">บรรทัด ${w.lines[0]}${w.lines[1] !== w.lines[0] ? '–' + w.lines[1] : ''}</span>
                </div>
                <p>${esc(w.text)}</p>
              </div>`).join('')}
            ${auditHtml}
          </div>
        </div>`;
    }

    // Default: 'line' mode — inspect every single non-empty line with WHAT + WHY!
    const curPos = Math.max(0, notedNums.indexOf(activeLineNo));
    const curInfo = lineNotes[activeLineNo] || { what: 'บรรทัดนี้เป็นบรรทัดว่าง/จัดรูปแบบ', why: 'ช่วยให้โค้ดอ่านง่ายขึ้น' };
    const curCode = lines[activeLineNo - 1] || '';

    return headerHtml + `
      <div class="code-layout">
        <div class="code-card">
          <div class="code-card-head">
            <span class="file-name">📄 ${esc(raw.file)} · แตะบรรทัดไหนก็ได้</span>
            <button class="code-copy-btn" id="btnCopyCode">คัดลอกโค้ด</button>
          </div>
          <div class="code-lines" id="codeLines">
            ${lines.map((ln, i) => {
              const lineNo = i + 1;
              const hasNote = !!lineNotes[lineNo];
              const isHl = lineNo === activeLineNo;
              return `<div class="code-line ${hasNote ? 'annotated has-note' : ''} ${isHl ? 'highlighted' : ''}" data-line-no="${lineNo}"><span class="ln">${lineNo}</span><span>${esc(ln) || ' '}</span></div>`;
            }).join('')}
          </div>
        </div>

        <div>
          <div class="line-inspector">
            <div class="line-insp-head">
              <span class="badge badge-blue mono">บรรทัดที่ ${activeLineNo}</span>
              <span style="font-size:12.5px;color:var(--muted)">คำอธิบาย ${curPos + 1} / ${notedNums.length} (คีย์ลัด ↑ / ↓)</span>
            </div>
            <div class="line-insp-code">${esc(curCode)}</div>
            <div class="line-what-box">
              <span class="line-box-label">📌 บรรทัดนี้ทำอะไร?</span>
              ${esc(curInfo.what)}
            </div>
            <div class="line-why-box">
              <span class="line-box-label">💡 ทำไมต้องเขียนแบบนี้? (แนวคิดเบื้องหลัง)</span>
              ${esc(curInfo.why)}
            </div>
            <div class="line-insp-nav">
              <button class="btn btn-outline btn-sm" id="btnLinePrev" ${curPos === 0 ? 'disabled' : ''}>◀ บรรทัดก่อนหน้า</button>
              <button class="btn btn-soft btn-sm" id="btnLineAllSwitch">ดูครบทั้งหมด</button>
              <button class="btn btn-primary btn-sm" id="btnLineNext" ${curPos >= notedNums.length - 1 ? 'disabled' : ''}>บรรทัดถัดไป ▶</button>
            </div>
          </div>
          ${auditHtml}
        </div>
      </div>`;
  }

  function bindCodeEvents(p, sub) {
    if (!hasCode(state.friend, p.id)) {
      const fileIn = document.getElementById('finFileInput');
      const paste = document.getElementById('finPasteBox');
      if (fileIn) fileIn.addEventListener('change', (e) => {
        const f = e.target.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => { state.finDrafts[p.id] = String(reader.result); renderProblem(); };
        reader.readAsText(f);
      });
      if (paste) paste.addEventListener('input', () => {
        state.finDrafts[p.id] = paste.value;
      });
      const bIce = document.getElementById('btnFinPeekIce');
      const bMost = document.getElementById('btnFinPeekMost');
      if (bIce) bIce.addEventListener('click', () => switchFriend('ICE'));
      if (bMost) bMost.addEventListener('click', () => switchFriend('MOST'));
      return;
    }

    document.querySelectorAll('[data-cmode]').forEach(btn => {
      btn.addEventListener('click', () => {
        codeViewMode = btn.dataset.cmode;
        renderProblem();
      });
    });

    const raw = getRaw(state.friend, p.id);
    const btnCopy = document.getElementById('btnCopyCode');
    if (btnCopy && raw) {
      btnCopy.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(raw.code); showToast('คัดลอกโค้ดแล้ว!'); }
        catch { showToast('เบราว์เซอร์ไม่อนุญาตคัดลอกอัตโนมัติ'); }
      });
    }

    if (codeViewMode === 'block') {
      document.querySelectorAll('[data-walk-idx]').forEach(card => {
        card.addEventListener('click', () => {
          activeWalkIdx = Number(card.dataset.walkIdx);
          renderProblem();
          const hl = document.querySelector('.code-line.highlighted');
          if (hl) hl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        });
      });
      document.querySelectorAll('.code-line.annotated').forEach(line => {
        line.addEventListener('click', () => {
          const w = Number(line.dataset.walk);
          if (w >= 0) { activeWalkIdx = w; renderProblem(); }
        });
      });
      return;
    }

    if (codeViewMode === 'line') {
      const lineNotes = getLineNotes(state.friend, p.id);
      const notedNums = Object.keys(lineNotes).map(Number).sort((a, b) => a - b);
      const selectLine = (no) => {
        if (!lineNotes[no]) return;
        activeLineNo = no;
        renderProblem();
        const hl = document.querySelector('.code-line.highlighted');
        if (hl) hl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      };
      document.querySelectorAll('.code-line.has-note').forEach(el => {
        el.addEventListener('click', () => selectLine(Number(el.dataset.lineNo)));
      });
      const bPrev = document.getElementById('btnLinePrev');
      const bNext = document.getElementById('btnLineNext');
      const bAll = document.getElementById('btnLineAllSwitch');
      const curPos = notedNums.indexOf(activeLineNo);
      if (bPrev) bPrev.addEventListener('click', () => { if (curPos > 0) selectLine(notedNums[curPos - 1]); });
      if (bNext) bNext.addEventListener('click', () => { if (curPos < notedNums.length - 1) selectLine(notedNums[curPos + 1]); });
      if (bAll) bAll.addEventListener('click', () => { codeViewMode = 'all'; renderProblem(); });
    }
  }

  // ---------- Big-O Tab ----------
  function renderBigOTab(p, sub) {
    const timeVal = sub ? sub.timeBigO : p.defaultBigO;
    const spaceVal = sub ? sub.spaceBigO : p.defaultSpace;
    const timeNote = sub ? sub.timeNote : `วิธีที่แนะนำ: ${p.defaultBigO}`;
    const spaceNote = sub ? sub.spaceNote : `หน่วยความจำ: ${p.defaultSpace}`;

    return `
      <div class="bigo-hero">
        <div class="bigo-box time">
          <div class="bigo-label">⏱ เวลาทำงาน (Time Complexity — ${state.friend})</div>
          <div class="bigo-val">${esc(timeVal)}</div>
          <p>${esc(timeNote)}</p>
        </div>
        <div class="bigo-box space">
          <div class="bigo-label">💾 หน่วยความจำ (Space Complexity)</div>
          <div class="bigo-val">${esc(spaceVal)}</div>
          <p>${esc(spaceNote)}</p>
        </div>
      </div>

      ${sub ? `<div class="card">
        <h2 class="card-title">🔎 Big-O นี้ "มาจากบรรทัดไหนของโค้ด ${state.friend}"?</h2>
        <div class="table-scroll">
          <table class="bigo-breakdown">
            <thead>
              <tr><th>บรรทัด</th><th>ส่วนของโค้ด</th><th>เวลา</th><th>เหตุผลแบบเข้าใจง่าย</th></tr>
            </thead>
            <tbody>
              ${sub.bigOBreakdown.map(r => `<tr>
                <td class="mono" style="white-space:nowrap;font-weight:700;color:var(--primary)">${esc(r.lines)}</td>
                <td class="mono" style="font-size:12px">${esc(r.code)}</td>
                <td style="white-space:nowrap"><span class="badge badge-blue mono">${esc(r.cost)}</span></td>
                <td>${esc(r.why)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>` : ''}

      <div class="card">
        <h2 class="card-title">🧮 ลองเลื่อนขนาดข้อมูล N — เทียบความเร็วโค้ดเรา vs วิธีตรง ๆ (Naive)</h2>
        <p style="margin:0 0 8px;font-size:13.5px;color:var(--muted)">จำไว้ตอบอาจารย์: คอมพิวเตอร์ทำคำสั่งพื้นฐานได้ราว <strong>10⁸ ครั้ง (100 ล้าน) ต่อ 1 วินาที</strong></p>
        <div class="ops-sim" style="margin-top:8px">
          <div class="ops-slider-row">
            <strong style="min-width:140px">ขนาด N = <span class="mono" id="opsNVal">100,000</span></strong>
            <input type="range" id="opsSlider" min="1" max="5" step="1" value="4" aria-label="ปรับขนาด N">
          </div>
          <div class="ops-bar-row">
            <span>วิธีของเรา (<span class="mono">${esc(timeVal)}</span>)</span>
            <div class="ops-bar-track"><div class="ops-bar-fill fast" id="opsFastBar" style="width:12%"></div></div>
            <span class="ops-num" id="opsFastNum">—</span>
          </div>
          <div class="ops-bar-row">
            <span>${esc(p.naiveLabel)}</span>
            <div class="ops-bar-track"><div class="ops-bar-fill slow" id="opsSlowBar" style="width:90%"></div></div>
            <span class="ops-num" id="opsSlowNum">—</span>
          </div>
          <div id="opsVerdict" style="margin-top:10px;font-size:13.5px;font-weight:600"></div>
        </div>
      </div>`;
  }

  function bindBigOEvents(p) {
    const slider = document.getElementById('opsSlider');
    if (!slider) return;
    const maxN = p.maxSimN || 200000;
    const ns = maxN >= 1000000
      ? [100, 10000, 200000, 2000000, maxN]
      : [100, 1000, 10000, Math.min(100000, maxN), maxN];
    const fmt = (x) => {
      if (!Number.isFinite(x) || x >= 1e15) return 'เกินล้านล้าน!';
      if (x >= 1e12) return (x / 1e12).toFixed(1) + ' ล้านล้าน';
      if (x >= 1e9) return (x / 1e9).toFixed(1) + ' พันล้าน';
      if (x >= 1e6) return (x / 1e6).toFixed(1) + ' ล้าน';
      return Math.round(x).toLocaleString('en-US');
    };
    const update = () => {
      const N = ns[Number(slider.value) - 1];
      document.getElementById('opsNVal').textContent = N.toLocaleString('en-US');
      const fastOps = p.fastOps(N);
      const slowOps = p.naiveOps(N);
      const fastPct = Math.max(4, Math.min(100, (Math.log10(Math.max(1, fastOps)) / 12) * 100));
      const slowPct = Math.max(6, Math.min(100, (Math.log10(Math.max(1, Math.min(slowOps, 1e18))) / 12) * 100));
      document.getElementById('opsFastBar').style.width = fastPct + '%';
      document.getElementById('opsSlowBar').style.width = slowPct + '%';
      document.getElementById('opsFastNum').textContent = '~' + fmt(fastOps);
      document.getElementById('opsSlowNum').textContent = p.id === '03b' && N > 20 ? 'N! เกินจักรวาล' : '~' + fmt(slowOps);
      const verdict = document.getElementById('opsVerdict');
      if (p.id === '02b') {
        verdict.textContent = N >= 1e6
          ? `✅ Streaming O(N·Q) ใช้ ~${fmt(fastOps)} ครั้ง และแรมแค่ไม่กี่ร้อยไบต์ (ผ่าน 64 MB สบาย!) · ถ้าเก็บอาร์เรย์หรือมี Q=10⁶ จะพังทันที!`
          : `ขนาดนี้ยังเล็กอยู่ — ลองเลื่อนไปขวาสุดที่ N = ${maxN.toLocaleString('en-US')}!`;
      } else {
        verdict.textContent = slowOps > 1e8
          ? `✅ วิธีของเราทำแค่ ~${fmt(fastOps)} ครั้ง (ทันเวลา!) แต่วิธีตรง ๆ (${p.naiveLabel}) ทะลุ 100 ล้านครั้ง → หมดเวลา (TLE 💥)!`
          : `ขนาด N ยังเล็กอยู่ วิธี Naive ยังพอรอดได้ — ลองเลื่อนไปขวาสุดเพื่อดูความต่างตอนสอบจริง!`;
      }
    };
    slider.addEventListener('input', update);
    update();
  }

  // ---------- Teacher 4 Questions Tab ----------
  function renderQATab(p, sub) {
    const q1 = sub ? sub.q1Script : p.compare.ICE.pros.join(' · ');
    const q1Detail = sub ? sub.q1Detail : 'เลือกสลับเป็น ICE หรือ MOST ด้านบนเพื่อดูสคริปต์ตอบให้ตรงกับโค้ดจริงครับ!';
    const q2 = sub ? sub.q2Script : `เวลาทำงานคือ ${p.defaultBigO} และหน่วยความจำ ${p.defaultSpace}`;
    const hideCls = state.hideAnswers ? 'hidden-ans' : '';

    return `
      <div class="qa-controls">
        <div>
          <strong style="font-size:15.5px">🎓 4 คำถามจากสไลด์อาจารย์ ("นัดอธิบายโค้ด 10%")</strong>
          <div style="font-size:13px;color:var(--muted)">อาจารย์จะถามอย่างละข้อสองข้อ ไม่ต้องครบ — อ่านสคริปต์สีเขียวแล้วลองพูดตามด้วยภาษาตัวเอง!</div>
        </div>
        <button class="btn ${state.hideAnswers ? 'btn-primary' : 'btn-outline'} btn-sm" id="btnToggleQuiz">
          ${state.hideAnswers ? '👀 เฉลยทั้งหมด' : '🙈 โหมดซ้อมตอบ (ซ่อนเฉลย)'}
        </button>
      </div>

      <!-- Q1 -->
      <div class="qa-card">
        <div class="qa-head" data-qa-toggle>
          <div class="qa-q">
            <span class="qa-num">1</span>
            <div>
              <h3>ทำไมวิธีนี้ถูกต้อง?</h3>
              <small>ข้อโต้แย้งสั้น ๆ ไม่ต้องเป็นทางการ</small>
            </div>
          </div>
          <span class="badge badge-blue">แตะซ่อน/ดู</span>
        </div>
        <div class="qa-body ${hideCls}">
          <div class="say-script">
            <span class="say-label">🗣 สคริปต์พูดตอบอาจารย์ (${state.friend}):</span>
            “${esc(q1)}”
          </div>
          <p style="margin:0;font-size:13.5px;color:var(--text-2)"><strong>💡 เกร็ดเสริม:</strong> ${esc(q1Detail)}</p>
        </div>
      </div>

      <!-- Q2 -->
      <div class="qa-card">
        <div class="qa-head" data-qa-toggle>
          <div class="qa-q">
            <span class="qa-num">2</span>
            <div>
              <h3>เวลาทำงานเท่าไร มาจากตรงไหนของโค้ด?</h3>
              <small>ชี้บรรทัดในไฟล์ของ ${state.friend} ให้ถูก</small>
            </div>
          </div>
          <span class="badge badge-blue">แตะซ่อน/ดู</span>
        </div>
        <div class="qa-body ${hideCls}">
          <div class="say-script">
            <span class="say-label">🗣 สคริปต์พูดตอบอาจารย์ (${state.friend}):</span>
            “${esc(q2)}”
          </div>
          <button class="btn btn-soft btn-sm" id="btnJumpBigO">⚡ ดูตารางชี้บรรทัด Big-O แบบละเอียด →</button>
        </div>
      </div>

      <!-- Q3 (HIGHLIGHTED ROSE like teacher slide!) -->
      <div class="qa-card trap">
        <div class="qa-head" data-qa-toggle>
          <div class="qa-q">
            <span class="qa-num">3</span>
            <div>
              <h3>${esc(p.q3.prompt)}</h3>
              <small>⭐ คำถามไฮไลต์สีแดงบนสไลด์อาจารย์ — เตรียมไว้เลย!</small>
            </div>
          </div>
          <span class="badge badge-rose">แตะซ่อน/ดู</span>
        </div>
        <div class="qa-body ${hideCls}">
          <p style="margin:0 0 8px;font-size:13.5px;color:var(--text-2)"><strong>วิธีง่ายกว่าที่มักโดนจับผิด:</strong> ${esc(p.q3.naive)}</p>
          ${p.q3.cases.map(c => `<div class="counter-box">
            <strong style="color:var(--rose);display:block;margin-bottom:5px">💥 ${esc(c.label)}</strong>
            <div class="io-panel" style="margin:6px 0;padding:8px 11px;font-size:12.5px"><pre>${esc(c.input)}</pre></div>
            <div style="font-size:13.5px"><strong>ทำไมวิธีง่ายกว่าพัง:</strong> ${esc(c.wrong)}</div>
            <div style="font-size:13.5px;color:var(--green);margin-top:4px"><strong>คำตอบที่ถูก:</strong> ${esc(c.right)}</div>
          </div>`).join('')}
        </div>
      </div>

      <!-- Q4 -->
      <div class="qa-card">
        <div class="qa-head" data-qa-toggle>
          <div class="qa-q">
            <span class="qa-num">4</span>
            <div>
              <h3>ถ้าเปลี่ยนเงื่อนไขโจทย์เป็น ... ต้องแก้ตรงไหน?</h3>
              <small>แนวคิดตอบคำถามต่อยอด (เน้นอธิบายแนวแก้ ไม่ต้องท่องโค้ด)</small>
            </div>
          </div>
          <span class="badge badge-blue">แตะซ่อน/ดู</span>
        </div>
        <div class="qa-body ${hideCls}">
          ${p.q4.map(tw => `<div class="twist-item">
            <strong>❓ ${esc(tw.q)}</strong>
            <div style="font-size:13.5px;color:var(--text-2)">${esc(tw.a)}</div>
          </div>`).join('')}
        </div>
      </div>`;
  }

  function bindQAEvents() {
    document.getElementById('btnToggleQuiz').addEventListener('click', () => {
      state.hideAnswers = !state.hideAnswers;
      renderProblem();
    });
    document.querySelectorAll('[data-qa-toggle]').forEach(head => {
      head.addEventListener('click', () => {
        const body = head.nextElementSibling;
        if (body) body.classList.toggle('hidden-ans');
      });
    });
    const j = document.getElementById('btnJumpBigO');
    if (j) j.addEventListener('click', () => { state.tab = 'bigo'; syncHash(); renderProblem(); });
  }

  // ---------- Modals (Glossary & Big-O Cheat Table) ----------
  function openModal(title, html) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = html;
    document.getElementById('modalBackdrop').hidden = false;
  }
  function closeModal() {
    document.getElementById('modalBackdrop').hidden = true;
  }

  function openGlossaryModal() {
    const html = `
      <input class="gloss-search" id="glossSearch" placeholder="ค้นหาคำศัพท์ เช่น long long, lower_bound, multiset, Big-O..." aria-label="ค้นหาคำศัพท์">
      <div class="gloss-grid" id="glossGrid"></div>`;
    openModal('📘 พจนานุกรม C++ & อัลกอริทึมสำหรับมือใหม่', html);
    const draw = (q) => {
      const ql = (q || '').trim().toLowerCase();
      const filtered = window.GLOSSARY.filter(g =>
        !ql || g.term.toLowerCase().includes(ql) || g.desc.toLowerCase().includes(ql) || (g.tag || '').toLowerCase().includes(ql)
      );
      document.getElementById('glossGrid').innerHTML = filtered.length
        ? filtered.map(g => `<div class="gloss-item"><code>${esc(g.term)}</code><div style="font-size:11px;color:var(--muted);margin-bottom:4px">${esc(g.tag || '')}</div><p>${esc(g.desc)}</p></div>`).join('')
        : `<p style="color:var(--muted)">ไม่พบคำศัพท์ที่ค้นหา</p>`;
    };
    draw('');
    document.getElementById('glossSearch').addEventListener('input', (e) => draw(e.target.value));
  }

  function openBigOModal() {
    const rows = window.PROBLEMS.map(p => {
      const ice = window.SUBMISSIONS.ICE[p.id];
      const most = window.SUBMISSIONS.MOST[p.id];
      return `<tr class="bigo-row-link" data-jump-prob="${p.id}" style="cursor:pointer" title="คลิกเพื่อเปิดข้อ ${p.code}">
        <td><strong>${p.code}</strong> ${esc(p.title)}</td>
        <td class="mono" style="color:var(--primary);font-weight:700">${esc(ice.timeBigO)}</td>
        <td class="mono" style="color:var(--violet);font-weight:700">${esc(most.timeBigO)}</td>
        <td class="mono" style="color:var(--rose);font-size:12px">${esc(p.naiveLabel)}</td>
      </tr>`;
    }).join('');
    openModal('⚡ ตารางเทียบ Big-O ทุกข้อ (ICE vs MOST vs Naive)', `
      <p style="margin-top:0;font-size:13.5px;color:var(--muted)">เปิดดูเร็ว ๆ ก่อนเข้าห้องสอบ! (กดที่แถวโจทย์เพื่อกลับไปติวได้เลย)</p>
      <div class="table-scroll">
        <table class="bigo-breakdown">
          <thead><tr><th>ข้อ</th><th>ICE</th><th>MOST</th><th>Naive</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="info-callout good" style="margin-top:14px">
        <strong>จำง่าย ๆ: 1 วินาที ≈ 10⁸ ครั้ง</strong>
        O(1) ทันที · O(log N) ~20 · O(N) ~2×10⁵ · O(N log N) ~3.6×10⁶ · O(N²) ที่ N=2×10⁵ → 4×10¹⁰ (หมดเวลา!)
      </div>`);
    document.querySelectorAll('[data-jump-prob]').forEach(tr => {
      tr.addEventListener('click', () => {
        closeModal();
        navigate(tr.dataset.jumpProb, 'overview');
      });
    });
  }

  // ---------- Random Exam Simulator ----------
  function triggerRandomExam() {
    const pick = window.PROBLEMS[Math.floor(Math.random() * window.PROBLEMS.length)];
    state.hideAnswers = true;
    navigate(pick.id, 'qa');
    showToast(`🎲 สุ่มได้ข้อ ${pick.code} ${pick.title}! ลองตอบเองก่อนเปิดเฉลยนะ`);
  }

  // ---------- 15-Minute Countdown Timer ----------
  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  function updateTimerUI() {
    const txt = formatTime(examTimer.seconds);
    document.getElementById('timerLabel').textContent = txt;
    document.getElementById('timerDisplay').textContent = txt;
    const trig = document.getElementById('btnToggleTimer');
    trig.classList.toggle('timer-running', examTimer.running && examTimer.seconds > 120);
    trig.classList.toggle('timer-urgent', examTimer.seconds <= 120 && examTimer.seconds > 0);
    document.getElementById('btnTimerStart').textContent = examTimer.running ? 'หยุดชั่วคราว' : 'เริ่มจับเวลา';
  }
  function toggleExamTimer() {
    if (examTimer.running) {
      clearInterval(examTimer.interval);
      examTimer.running = false;
    } else {
      if (examTimer.seconds <= 0) examTimer.seconds = 15 * 60;
      examTimer.running = true;
      examTimer.interval = setInterval(() => {
        if (examTimer.seconds > 0) examTimer.seconds--;
        else { clearInterval(examTimer.interval); examTimer.running = false; showToast('⏰ หมดเวลา 15 นาทีแล้ว!'); }
        updateTimerUI();
      }, 1000);
    }
    updateTimerUI();
  }

  function renderAll() {
    renderTopbar();
    renderSidebar();
    if (!state.probId) renderHome();
    else renderProblem();
  }

  // ---------- Event Wiring ----------
  function init() {
    setTheme(state.theme || 'light');
    readHash();

    document.querySelectorAll('.friend-pill').forEach(btn => {
      btn.addEventListener('click', () => switchFriend(btn.dataset.friend));
    });
    document.getElementById('btnGoHome').addEventListener('click', () => navigate(null));
    document.getElementById('btnSidebarHome').addEventListener('click', () => navigate(null));
    document.getElementById('btnOpenDrawer').addEventListener('click', openDrawer);
    document.getElementById('btnCloseDrawer').addEventListener('click', closeDrawer);
    document.getElementById('drawerBackdrop').addEventListener('click', closeDrawer);
    document.getElementById('btnTheme').addEventListener('click', () => setTheme(state.theme === 'dark' ? 'light' : 'dark'));
    document.getElementById('btnRandomQuiz').addEventListener('click', triggerRandomExam);
    document.getElementById('btnGlossary').addEventListener('click', openGlossaryModal);
    document.getElementById('btnSidebarGlossary').addEventListener('click', () => { closeDrawer(); openGlossaryModal(); });
    document.getElementById('btnSidebarCheat').addEventListener('click', () => { closeDrawer(); openBigOModal(); });
    document.getElementById('btnCloseModal').addEventListener('click', closeModal);
    document.getElementById('modalBackdrop').addEventListener('click', (e) => { if (e.target.id === 'modalBackdrop') closeModal(); });

    // Timer popover
    document.getElementById('btnToggleTimer').addEventListener('click', () => {
      const pop = document.getElementById('timerPopover');
      pop.hidden = !pop.hidden;
    });
    document.getElementById('btnCloseTimer').addEventListener('click', () => { document.getElementById('timerPopover').hidden = true; });
    document.getElementById('btnTimerStart').addEventListener('click', toggleExamTimer);
    document.getElementById('btnTimerReset').addEventListener('click', () => {
      clearInterval(examTimer.interval);
      examTimer.running = false;
      examTimer.seconds = 15 * 60;
      updateTimerUI();
    });

    // Mobile bottom nav
    document.querySelectorAll('.bnav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const a = btn.dataset.bnav;
        if (a === 'home') navigate(null);
        if (a === 'problems') openDrawer();
        if (a === 'random') triggerRandomExam();
        if (a === 'glossary') openGlossaryModal();
      });
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'Escape') { closeModal(); closeDrawer(); document.getElementById('timerPopover').hidden = true; }
      if (state.probId && state.tab === 'code' && codeViewMode === 'line' && hasCode(state.friend, state.probId)) {
        if (e.key === 'ArrowDown') {
          const btn = document.getElementById('btnLineNext');
          if (btn && !btn.disabled) { e.preventDefault(); btn.click(); }
        }
        if (e.key === 'ArrowUp') {
          const btn = document.getElementById('btnLinePrev');
          if (btn && !btn.disabled) { e.preventDefault(); btn.click(); }
        }
      }
      if (state.probId && state.tab === 'viz' && vizState.built) {
        if (e.key === 'ArrowRight') {
          e.preventDefault(); stopVizTimer();
          if (vizState.stepIdx < vizState.built.steps.length - 1) { vizState.stepIdx++; renderVisualizer(false); }
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault(); stopVizTimer();
          if (vizState.stepIdx > 0) { vizState.stepIdx--; renderVisualizer(false); }
        }
        if (e.key === ' ') {
          e.preventDefault();
          const playBtn = document.getElementById('vizPlay');
          if (playBtn) playBtn.click();
        }
      }
    });

    window.addEventListener('hashchange', () => { readHash(); renderAll(); });

    updateTimerUI();
    renderAll();
  }

  init();
})();
