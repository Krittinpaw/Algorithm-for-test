// Interactive Step-by-Step Visualizers for all 9 Algorithm Design problems
// Friend-aware: ICE vs MOST algorithms animated accurately!

(function () {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const hl = (s) => `<span class="hl-var">${esc(s)}</span>`;

  // ---------- 01A: Pair Sum ----------
  function build01A(friend, preset) {
    const arr = preset === 'dup' ? [4, 4, 4, 4] : [3, 7, 5, 5, 2, 8];
    const K = preset === 'dup' ? 8 : 10;
    const steps = [];

    if (friend !== 'MOST') {
      // ICE / FIN: map<long long, long long>
      const mapName = friend === 'FIN' ? 'seen' : 'box_count';
      const map = {};
      let ans = 0;
      steps.push({
        arr, K, map: { ...map }, i: -1, ans: 0, hitKey: null, addedKey: null, target: null,
        msg: `โหมด ${hl(friend === 'FIN' ? 'FIN (map: seen)' : 'ICE (map)')}: เริ่มต้นกล่องสมุดจด ${hl(mapName)} ว่างเปล่า และ ${hl('ans = 0')} เป้าหมายคู่รวมกันได้ ${hl('K = ' + K)}`
      });
      for (let i = 0; i < arr.length; i++) {
        const price = arr[i];
        const target = K - price;
        const found = map[target] || 0;
        ans += found;
        steps.push({
          arr, K, map: { ...map }, i, ans, hitKey: found > 0 ? target : null, addedKey: null, target,
          msg: found > 0
            ? `ดูชิ้นที่ ${i} ราคา ${hl(price)} → ตามหา ${hl(K + ' − ' + price + ' = ' + target)} · เจอในสมุดจด ${hl(found + ' ชิ้น')}! บวกเข้า ans → ${hl('ans = ' + ans)}`
            : `ดูชิ้นที่ ${i} ราคา ${hl(price)} → ตามหา ${hl(K + ' − ' + price + ' = ' + target)} · ยังไม่เคยเจอในสมุดจด (ans ยังเป็น ${ans})`
        });
        map[price] = (map[price] || 0) + 1;
        steps.push({
          arr, K, map: { ...map }, i, ans, hitKey: null, addedKey: price, target,
          msg: `จดราคา ${hl(price)} ลงสมุดจด "ทีหลัง" → ${hl(mapName + '[' + price + '] = ' + map[price])} (เพื่อกันจับคู่กับตัวมันเอง!)`
        });
      }
      steps.push({
        arr, K, map: { ...map }, i: arr.length, ans, hitKey: null, addedKey: null, target: null,
        msg: `เดินครบทุกชิ้นแล้ว! คำตอบสุดท้ายคือ ${hl('ans = ' + ans)} คู่`
      });
      return {
        presets: [{ id: 'sample', label: 'ตัวอย่าง 1: [3,7,5,5,2,8], K=10' }, { id: 'dup', label: 'ค่าซ้ำทั้งหมด: [4,4,4,4], K=8' }],
        steps,
        render: (s) => `
          <div class="viz-row-label">สินค้าที่เดินดู (เป้าหมาย K = ${s.K})</div>
          <div class="array-strip" style="padding-top:16px">
            ${s.arr.map((v, idx) => {
              let cls = '';
              if (idx === s.i) cls = s.hitKey !== null ? 'match' : 'active';
              else if (idx < s.i) cls = 'dim';
              return `<div class="cell ${cls}">
                ${idx === s.i ? `<span class="cell-ptr ${s.hitKey !== null ? 'green' : ''}">i=${idx}</span>` : ''}
                <span class="cell-idx">[${idx}]</span>
                <span class="cell-val">${v}</span>
              </div>`;
            }).join('')}
          </div>
          <div class="viz-row-label">สมุดจด ${mapName} (ราคา : จำนวนชิ้นที่เคยเจอ)</div>
          <div class="map-grid">
            ${Object.keys(s.map).length === 0 ? `<span class="mini-pill" style="color:var(--muted)">(ยังว่างเปล่า)</span>` :
              Object.entries(s.map).sort((a, b) => a[0] - b[0]).map(([k, v]) => {
                const isHit = Number(k) === s.hitKey;
                const isNew = Number(k) === s.addedKey;
                return `<div class="map-entry ${isHit ? 'hit' : isNew ? 'new' : ''}">
                  <span class="mk">${k}</span><span class="mv">${v} ชิ้น</span>
                </div>`;
              }).join('')}
          </div>
          <div class="stat-strip">
            <div class="mini-pill">target = K − price: <strong>${s.target !== null ? s.target : '—'}</strong></div>
            <div class="mini-pill good">ans (จำนวนคู่): <strong>${s.ans}</strong></div>
          </div>`
      };
    } else {
      // MOST: sort + lower_bound / upper_bound
      const sorted = [...arr].sort((a, b) => a - b);
      let cnt = 0;
      steps.push({
        arr, sorted: false, i: -1, lo: -1, hi: -1, target: null, cnt: 0,
        msg: `โหมด ${hl('MOST (Sort + Binary Search)')}: ข้อมูลตั้งต้นยังไม่เรียง → ต้องเรียงจากน้อยไปมากก่อน!`
      });
      steps.push({
        arr: sorted, sorted: true, i: -1, lo: -1, hi: -1, target: null, cnt: 0,
        msg: `เรียงเสร็จแล้ว! ${hl('[' + sorted.join(', ') + ']')} ตอนนี้ค่าซ้ำจะติดกันเป็นก้อนเดียว ทำให้ใช้ lower_bound & upper_bound นับได้`
      });
      for (let i = 0; i < sorted.length - 1; i++) {
        const target = K - sorted[i];
        let lo = sorted.length, hi = sorted.length;
        for (let j = i + 1; j < sorted.length; j++) {
          if (sorted[j] >= target && lo === sorted.length) lo = j;
          if (sorted[j] > target && hi === sorted.length) hi = j;
        }
        const add = hi - lo;
        cnt += add;
        steps.push({
          arr: sorted, sorted: true, i, lo, hi, target, cnt, add,
          msg: `ฟิก ${hl('i=' + i + ' (' + sorted[i] + ')')} → หา ${hl('target = ' + target)} ในช่วงขวา [${i + 1}..${sorted.length - 1}] · ${hl('lo=' + lo + ', hi=' + hi)} → บวก ${hl('hi − lo = ' + add)} (รวม cnt = ${cnt})`
        });
      }
      steps.push({
        arr: sorted, sorted: true, i: sorted.length, lo: -1, hi: -1, target: null, cnt,
        msg: `จบทุกตำแหน่งแล้ว! คำตอบสุดท้ายคือ ${hl('cnt = ' + cnt)} คู่`
      });
      return {
        presets: [{ id: 'sample', label: 'ตัวอย่าง 1: [3,7,5,5,2,8], K=10' }, { id: 'dup', label: 'ค่าซ้ำทั้งหมด: [4,4,4,4], K=8' }],
        steps,
        render: (s) => `
          <div class="viz-row-label">${s.sorted ? 'อาร์เรย์ที่เรียงแล้ว (ค้นหาเฉพาะฝั่งขวา i+1..n-1)' : 'อาร์เรย์ก่อนเรียง'}</div>
          <div class="array-strip" style="padding-top:20px">
            ${s.arr.map((v, idx) => {
              let cls = '';
              let ptr = '';
              if (idx === s.i) { cls = 'active'; ptr = `<span class="cell-ptr">i=${idx}</span>`; }
              else if (s.lo !== -1 && idx >= s.lo && idx < s.hi) { cls = 'match'; ptr = `<span class="cell-ptr green">คู่!</span>`; }
              else if (s.i >= 0 && idx < s.i) cls = 'dim';
              else if (s.i >= 0 && idx > s.i) cls = 'range-in';
              return `<div class="cell ${cls}">${ptr}<span class="cell-idx">[${idx}]</span><span class="cell-val">${v}</span></div>`;
            }).join('')}
          </div>
          <div class="stat-strip">
            <div class="mini-pill">target = K − a[i]: <strong>${s.target !== null ? s.target : '—'}</strong></div>
            <div class="mini-pill">lo..hi: <strong>${s.lo !== -1 ? `[${s.lo}, ${s.hi})` : '—'}</strong></div>
            <div class="mini-pill good">cnt (จำนวนคู่): <strong>${s.cnt}</strong></div>
          </div>`
      };
    }
  }

  // ---------- 01B: Sales Goal (Prefix Sum + lower_bound) ----------
  function build01B(friend, preset) {
    const a = [3, 0, 5, 2, 0, 4];
    const pref = [0];
    for (const x of a) pref.push(pref[pref.length - 1] + x);
    const queries = { q1: [1, 8], q2: [2, 5], q3: [4, 7], q4: [5, 4] };
    const [sDay, xGoal] = queries[preset] || queries.q1;
    const target = pref[sDay - 1] + xGoal;
    const steps = [];

    steps.push({
      phase: 'build', built: 0, pref, a, sDay, xGoal, target, low: -1, high: -1, mid: -1, ans: null,
      msg: `ขั้นสร้าง Prefix Sum: ตั้ง ${hl('pref[0] = 0')} เสมอ (เพื่อให้วันเริ่ม S=1 ลบ pref[0] ได้พอดี!)`
    });
    for (let i = 1; i <= a.length; i++) {
      steps.push({
        phase: 'build', built: i, pref, a, sDay, xGoal, target, low: -1, high: -1, mid: -1, ans: null,
        msg: `วันที่ ${i} ขายได้ ${hl(a[i - 1])} → ${hl(`pref[${i}] = pref[${i - 1}] + ${a[i - 1]} = ${pref[i]}`)}`
      });
    }
    steps.push({
      phase: 'query', built: a.length, pref, a, sDay, xGoal, target, low: sDay, high: pref.length, mid: -1, ans: null,
      msg: `คำถาม (S=${sDay}, X=${xGoal}): แปลงเป็นเป้าหมายสะสม ${hl(`target = pref[${sDay - 1}] + ${xGoal} = ${pref[sDay - 1]} + ${xGoal} = ${target}`)} แล้วทำ lower_bound ใน [${sDay}..${a.length}]`
    });

    let lo = sDay, hi = pref.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      const goLeft = pref[mid] >= target;
      steps.push({
        phase: 'query', built: a.length, pref, a, sDay, xGoal, target, low: lo, high: hi, mid, ans: null,
        msg: `Binary Search เช็ก ${hl(`mid = ${mid}`)} (pref[${mid}] = ${pref[mid]}): ${goLeft ? `≥ ${target} → เก็บไว้ฝั่งซ้าย (hi = ${mid})` : `< ${target} → ยังไม่ถึงเป้า เลื่อนซ้ายไป (lo = ${mid + 1})`}`
      });
      if (goLeft) hi = mid; else lo = mid + 1;
    }
    const ans = lo === pref.length ? -1 : lo - sDay + 1;
    steps.push({
      phase: 'done', built: a.length, pref, a, sDay, xGoal, target, low: lo, high: hi, mid: lo, ans,
      msg: ans === -1
        ? `หาจนสุดอาร์เรย์แล้วไม่มีช่องไหน ≥ ${target} (ชน .end()) → ตอบ ${hl('-1')}!`
        : `เจอช่องแรกที่ ≥ ${target} คือวันที่ ${hl(lo)} (pref[${lo}] = ${pref[lo]}) → จำนวนวัน = ${hl(`${lo} − ${sDay} + 1 = ${ans}`)} วัน!`
    });

    return {
      presets: [
        { id: 'q1', label: 'ถาม (S=1, X=8) → 3' },
        { id: 'q2', label: 'ถาม (S=2, X=5) → 2' },
        { id: 'q3', label: 'ถาม (S=4, X=7) → -1' },
        { id: 'q4', label: 'ถาม (S=5, X=4) → 2' }
      ],
      steps,
      render: (s) => `
        <div class="viz-row-label">ยอดขายรายวัน a[1..6]</div>
        <div class="array-strip">
          ${s.a.map((v, i) => {
            const day = i + 1;
            const inAns = s.phase === 'done' && s.ans !== -1 && day >= s.sDay && day <= s.mid;
            return `<div class="cell ${inAns ? 'match' : s.phase === 'build' && day === s.built ? 'active' : ''}">
              <span class="cell-idx">วัน ${day}</span><span class="cell-val">${v}</span>
            </div>`;
          }).join('')}
        </div>
        <div class="viz-row-label">ยอดขายสะสม ${friend === 'ICE' ? 'total_sales' : 'pref'}[0..6] (ไม่ลดลงเลย → Binary Search ได้!)</div>
        <div class="array-strip" style="padding-top:20px">
          ${s.pref.map((v, i) => {
            let cls = '';
            let ptr = '';
            if (s.phase === 'build') {
              if (i === s.built) { cls = 'active'; ptr = '<span class="cell-ptr">สร้าง</span>'; }
              else if (i > s.built) cls = 'dim';
            } else {
              if (i === s.sDay - 1) { cls = 'warn'; ptr = '<span class="cell-ptr amber">S-1</span>'; }
              else if (s.phase === 'done' && i === s.mid && s.ans !== -1) { cls = 'match'; ptr = '<span class="cell-ptr green">เจอ!</span>'; }
              else if (i === s.mid && s.phase === 'query') { cls = 'active'; ptr = '<span class="cell-ptr">mid</span>'; }
              else if (i >= s.low && i < s.high) cls = 'range-in';
              else cls = 'dim';
            }
            return `<div class="cell ${cls}">${ptr}<span class="cell-idx">[${i}]</span><span class="cell-val">${i <= s.built ? v : '?'}</span></div>`;
          }).join('')}
        </div>
        <div class="stat-strip">
          <div class="mini-pill">target: <strong>${s.target}</strong></div>
          <div class="mini-pill ${s.ans === -1 ? 'bad' : 'good'}">คำตอบ: <strong>${s.ans !== null ? s.ans : 'กำลังค้นหา...'}</strong></div>
        </div>`
    };
  }

  // ---------- 01C: Market Stall (multiset) ----------
  function build01C() {
    const events = [
      [1, 50], [1, 30], [3, 42], [1, 50], [2, 50],
      [3, 40], [2, 30], [3, 10], [2, 50], [3, 7]
    ];
    const shelf = [];
    const outputs = [];
    const steps = [{
      shelf: [], evIdx: -1, ev: null, outputs: [], leftIdx: -1, rightIdx: -1, pickedIdx: -1,
      msg: `แผงขายของยังว่างเปล่า ใช้ ${hl('multiset')} เก็บราคาเรียงน้อย → มาก และเก็บค่าซ้ำได้!`
    }];

    events.forEach(([t, v], idx) => {
      if (t === 1) {
        shelf.push(v);
        shelf.sort((a, b) => a - b);
        const pos = shelf.indexOf(v);
        steps.push({
          shelf: [...shelf], evIdx: idx, ev: [t, v], outputs: [...outputs], leftIdx: -1, rightIdx: pos, pickedIdx: -1,
          msg: `เหตุการณ์ #${idx + 1}: ${hl('1 ' + v)} รับของเข้า → ${hl('insert(' + v + ')')} วางเรียงอัตโนมัติ!`
        });
      } else if (t === 2) {
        const pos = shelf.indexOf(v);
        if (pos !== -1) shelf.splice(pos, 1);
        steps.push({
          shelf: [...shelf], evIdx: idx, ev: [t, v], outputs: [...outputs], leftIdx: -1, rightIdx: -1, pickedIdx: -1,
          msg: `เหตุการณ์ #${idx + 1}: ${hl('2 ' + v)} ขายออก → ใช้ ${hl('find(' + v + ')')} แล้วค่อย ${hl('erase(it)')} ลบออกแค่ 1 ชิ้น! (ถ้ายังมีราคา ${v} เหลือก็จะไม่หาย!)`
        });
      } else {
        if (shelf.length === 0) {
          outputs.push(-1);
          steps.push({
            shelf: [], evIdx: idx, ev: [t, v], outputs: [...outputs], leftIdx: -1, rightIdx: -1, pickedIdx: -1,
            msg: `เหตุการณ์ #${idx + 1}: ${hl('3 ' + v)} แผงว่างเปล่า → ตอบ ${hl('-1')}!`
          });
        } else {
          let r = shelf.findIndex(x => x >= v);
          if (r === 0) {
            outputs.push(shelf[0]);
            steps.push({
              shelf: [...shelf], evIdx: idx, ev: [t, v], outputs: [...outputs], leftIdx: -1, rightIdx: 0, pickedIdx: 0,
              msg: `เหตุการณ์ #${idx + 1}: ${hl('3 ' + v)} lower_bound ชี้ที่ ${hl('begin()')} (ทุกชิ้นแพงกว่าหรือเท่ากับ ${v}) → ไม่เรียก prev! ตอบ ${hl(shelf[0])}`
            });
          } else if (r === -1) {
            const l = shelf.length - 1;
            outputs.push(shelf[l]);
            steps.push({
              shelf: [...shelf], evIdx: idx, ev: [t, v], outputs: [...outputs], leftIdx: l, rightIdx: -1, pickedIdx: l,
              msg: `เหตุการณ์ #${idx + 1}: ${hl('3 ' + v)} lower_bound ชี้ที่ ${hl('end()')} (ทุกชิ้นถูกกว่า ${v}) → ถอยไปตัวซ้ายสุด ตอบ ${hl(shelf[l])}`
            });
          } else {
            const l = r - 1;
            const dl = v - shelf[l];
            const dr = shelf[r] - v;
            const pick = dl <= dr ? l : r;
            outputs.push(shelf[pick]);
            steps.push({
              shelf: [...shelf], evIdx: idx, ev: [t, v], outputs: [...outputs], leftIdx: l, rightIdx: r, pickedIdx: pick,
              msg: `เหตุการณ์ #${idx + 1}: ${hl('3 ' + v)} เทียบซ้าย ${hl(shelf[l])} (ห่าง ${dl}) กับขวา ${hl(shelf[r])} (ห่าง ${dr}) ${dl === dr ? '→ เท่ากัน! ใช้ <= เลือกของถูกกว่า → ' : '→ เลือกตัวใกล้สุด → '}ตอบ ${hl(shelf[pick])}`
            });
          }
        }
      }
    });

    return {
      presets: [{ id: 'sample', label: 'ตัวอย่าง PDF ทั้ง 10 เหตุการณ์' }],
      steps,
      render: (s) => `
        <div class="viz-row-label">ของบนแผง (multiset เรียงอัตโนมัติ) ${s.ev ? `· คำสั่งล่าสุด: ${s.ev[0]} ${s.ev[1]}` : ''}</div>
        <div class="array-strip" style="padding-top:20px; min-height:74px">
          ${s.shelf.length === 0 ? `<span class="mini-pill bad">แผงว่างเปล่า (empty)</span>` :
            s.shelf.map((v, i) => {
              let cls = '', ptr = '';
              if (i === s.pickedIdx) { cls = 'match'; ptr = '<span class="cell-ptr green">ตอบ!</span>'; }
              else if (i === s.leftIdx) { cls = 'warn'; ptr = '<span class="cell-ptr amber">prev</span>'; }
              else if (i === s.rightIdx) { cls = 'active'; ptr = '<span class="cell-ptr">lb</span>'; }
              return `<div class="cell ${cls}">${ptr}<span class="cell-idx">ชิ้น</span><span class="cell-val">${v}</span></div>`;
            }).join('')}
        </div>
        <div class="stat-strip">
          <div class="mini-pill good">คำตอบที่พิมพ์แล้ว: <strong>${s.outputs.length ? s.outputs.join(', ') : '(ยังไม่มี)'}</strong></div>
        </div>`
    };
  }

  // ---------- 02A: Sparse Table RMQ ----------
  function build02A(friend, preset) {
    const h = [5, 2, 8, 2, 9, 3, 4, 1];
    const N = h.length;
    const K = 4; // levels 0,1,2,3
    const st = Array.from({ length: K }, () => Array(N).fill(null));
    const steps = [];
    const oneIdx = friend !== 'MOST';
    const labelIdx = (i) => oneIdx ? i + 1 : i;

    for (let i = 0; i < N; i++) st[0][i] = h[i];
    steps.push({
      phase: 'build', k: 0, i: -1, st: st.map(r => [...r]), srcs: [], ql: -1, qr: -1, ans: null,
      msg: `ชั้น ${hl('k = 0')} (ช่วงยาว 2⁰ = 1): ใส่ความสูงตั้งต้นทีละหลัก (${oneIdx ? 'ICE ใช้ 1-indexed' : 'MOST ใช้ 0-indexed'})`
    });
    for (let k = 1; k < K; k++) {
      const len = 1 << k;
      const half = 1 << (k - 1);
      for (let i = 0; i + len <= N; i++) {
        st[k][i] = Math.min(st[k - 1][i], st[k - 1][i + half]);
        if (k <= 2 || i === 0) {
          steps.push({
            phase: 'build', k, i, st: st.map(r => [...r]), srcs: [[k - 1, i], [k - 1, i + half]], ql: -1, qr: -1, ans: null,
            msg: `สร้าง ${hl(`st[${k}][${labelIdx(i)}]`)} (ยาว ${len}): min(ซ้าย ${st[k - 1][i]}, ขวา ${st[k - 1][i + half]}) = ${hl(st[k][i])}`
          });
        }
      }
    }
    const [ql1, qr1] = preset === 'q2' ? [5, 8] : [2, 6];
    const ql = ql1 - 1, qr = qr1 - 1;
    const len = qr - ql + 1;
    let qk = 0;
    while ((1 << (qk + 1)) <= len) qk++;
    const rightStart = qr - (1 << qk) + 1;
    const ans = Math.min(st[qk][ql], st[qk][rightStart]);
    steps.push({
      phase: 'query', k: qk, i: -1, st: st.map(r => [...r]),
      srcs: [[qk, ql], [qk, rightStart]], ql, qr, qk, rightStart, ans,
      msg: `ถามช่วง [${ql1}, ${qr1}] ยาว ${len} → เลือก ${hl(`k = ${qk}`)} (2^${qk} = ${1 << qk}) ${oneIdx ? 'จาก lg[' + len + '] ใน O(1)!' : 'จาก while loop!'} → ทาบบล็อกซ้าย [${labelIdx(ql)}..${labelIdx(ql + (1 << qk) - 1)}] ค่า ${st[qk][ql]} กับบล็อกขวา [${labelIdx(rightStart)}..${labelIdx(qr)}] ค่า ${st[qk][rightStart]} → ตอบ ${hl(ans)}!`
    });

    return {
      presets: [{ id: 'q1', label: 'ถามช่วง [2, 6] → 2 (ซ้อนทับ!)' }, { id: 'q2', label: 'ถามช่วง [5, 8] → 1 (พอดีเป๊ะ)' }],
      steps,
      render: (s) => `
        <div class="viz-row-label">ตาราง Sparse Table (${friend === 'FIN' ? '1-indexed แบบ FIN · lg[] + int' : oneIdx ? '1-indexed แบบ ICE' : '0-indexed แบบ MOST'})</div>
        <div class="table-scroll">
          <table class="st-table">
            <thead>
              <tr><th>ชั้น k (ยาว 2ᵏ)</th>${Array.from({ length: N }, (_, i) => `<th>i=${labelIdx(i)}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${s.st.map((row, r) => `<tr>
                <th>k=${r} (ยาว ${1 << r})</th>
                ${row.map((val, c) => {
                  const isTarget = s.phase === 'build' && r === s.k && c === s.i;
                  const isSrc = s.srcs.some(([sr, sc]) => sr === r && sc === c);
                  const cls = val === null ? 'st-empty' : (isTarget ? 'st-hl' : (isSrc ? (s.phase === 'query' ? 'st-ans' : 'st-src') : ''));
                  return `<td class="${cls}">${val === null ? '·' : val}</td>`;
                }).join('')}
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
        ${s.phase === 'query' ? `<div class="stat-strip">
          <div class="mini-pill">ช่วงที่ถาม: <strong>[${ql1}, ${qr1}]</strong></div>
          <div class="mini-pill good">min(${s.st[s.qk][s.ql]}, ${s.st[s.qk][s.rightStart]}) = <strong>${s.ans}</strong></div>
        </div>` : ''}`
    };
  }

  // ---------- 02B: Sensor Signal (Streaming RMQ vs FIN vector<int>) ----------
  // Uses standard JS Number (max product ~1.04e14 << Number.MAX_SAFE_INTEGER ~9e15)
  // so it works identically on older iOS Safari, LINE in-app browser, and Android WebView!
  function build02B(friend) {
    const isFin = friend === 'FIN';
    const N = 8;
    const S = 1234567;
    const MOD = 2147483647;
    const queries = [[1, 8], [2, 3], [5, 5], [6, 8], [2, 7]];
    const ans = queries.map(() => MOD);
    const seq = [];
    let cur = S;
    const steps = [{
      pos: 0, curVal: null, seq: [], queries, ans: ans.slice(), updated: [],
      msg: isFin
        ? `โหมด ${hl('FIN (vector<int> a(n+1))')}: สร้างเก็บทุกค่า a[1..N] ก่อน (~38.15 MB ที่ N=10⁷ — รอด 64 MB ได้เพราะใช้ int! ถ้าเป็น long long จะ ~76 MB MLE!)`
        : `ข้อนี้ให้แรมแค่ ${hl('64 MB')}! ไม่สร้างอาร์เรย์ a[] เลย → เตรียมแค่ช่วงคำถาม Q=${queries.length} ข้อ และตั้งค่าเริ่มต้น ${hl('2147483647')}`
    }];

    for (let pos = 1; pos <= N; pos++) {
      seq.push(cur);
      const updated = [];
      queries.forEach(([l, r], qi) => {
        if (pos >= l && pos <= r && cur < ans[qi]) {
          ans[qi] = cur;
          updated.push(qi);
        }
      });
      steps.push({
        pos, curVal: cur, seq: seq.slice(), queries, ans: ans.slice(), updated,
        msg: `ตำแหน่ง ${hl('i = ' + pos)} → ค่า ${hl(String(cur))} ไหลผ่าน · ${updated.length ? `อัปเดตคำถามข้อ ${hl(updated.map(x => '#' + (x + 1)).join(', '))}` : 'ไม่ทำให้คำถามไหนต่ำลง'} → คำนวณตัวถัดไป (${cur} × 48271) mod 2147483647`
      });
      cur = (cur * 48271) % MOD;
    }

    return {
      presets: [{ id: 'sample', label: 'ตัวอย่าง PDF: N=8, S=1234567, Q=5' }],
      steps,
      render: (s) => `
        <div class="viz-row-label">${isFin ? 'อาร์เรย์ vector<int> a[1..N] ของ FIN (~38.15 MB ที่ N=10⁷ vs แรม 64 MB!)' : 'สัญญาณที่ไหลผ่านทีละตัว (ไม่ต้องเก็บในอาร์เรย์!)'}</div>
        <div class="array-strip">
          ${Array.from({ length: N }, (_, idx) => {
            const p = idx + 1;
            const val = s.seq[idx];
            return `<div class="cell ${p === s.pos ? 'active' : p < s.pos ? 'dim' : ''}" style="min-width:96px">
              <span class="cell-idx">a[${p}]</span>
              <span class="cell-val" style="font-size:12px">${val !== undefined ? val : '?'}</span>
            </div>`;
          }).join('')}
        </div>
        <div class="viz-row-label">อัปเดตคำตอบทั้ง 5 ข้อแบบสด ๆ</div>
        <div class="array-strip">
          ${s.queries.map(([l, r], qi) => {
            const inRange = s.pos >= l && s.pos <= r;
            const isUpd = s.updated.includes(qi);
            return `<div class="cell ${isUpd ? 'match' : inRange ? 'warn' : ''}" style="min-width:118px">
              <span class="cell-idx">Q${qi + 1}: [${l}, ${r}]</span>
              <span class="cell-val" style="font-size:12.5px">${s.ans[qi]}</span>
            </div>`;
          }).join('')}
        </div>
        <div class="mem-compare">
          <div class="mem-card">
            <div style="font-size:12px;font-weight:700;color:var(--green)">${isFin ? 'FIN: vector<int> a(n+1) (~38.15 MB)' : 'Streaming ที่ใช้จริง (~0.001 MB)'}</div>
            <div class="mem-track"><div class="mem-fill-good" style="width:${isFin ? 60 : 1}%"></div></div>
            <small style="color:var(--muted)">${isFin ? 'ผ่าน 64 MB ได้เพราะ int ใช้ 4 ไบต์/ตัว!' : 'เก็บแค่ l, r, ans ของไม่เกิน 10 ข้อ — ผ่าน 64 MB สบาย!'}</small>
          </div>
          <div class="mem-card">
            <div style="font-size:12px;font-weight:700;color:var(--rose)">ถ้าเก็บ long long[10⁷] (~76.3 MB 💥)</div>
            <div class="mem-track"><div class="mem-fill-bad" style="width:100%"></div></div>
            <small style="color:var(--muted)">ทะลุขีดจำกัด 64 MB → MLE ทันที!</small>
          </div>
        </div>`
    };
  }

  // ---------- 02C: Common Boss (Binary Lifting LCA) ----------
  function build02C(friend, preset) {
    const parent = { 1: 1, 2: 1, 3: 1, 4: 2, 5: 2, 6: 3, 7: 3, 8: 5, 9: 7 };
    const depth = { 1: 0, 2: 1, 3: 1, 4: 2, 5: 2, 6: 2, 7: 2, 8: 3, 9: 3 };
    const coords = {
      1: [260, 38],
      2: [145, 108], 3: [375, 108],
      4: [85, 182], 5: [200, 182], 6: [315, 182], 7: [430, 182],
      8: [200, 254], 9: [430, 254]
    };
    const LOG = 4;
    const up = Array.from({ length: LOG + 1 }, () => ({}));
    for (let i = 1; i <= 9; i++) up[0][i] = parent[i];
    for (let k = 1; k <= LOG; k++) for (let i = 1; i <= 9; i++) up[k][i] = up[k - 1][up[k - 1][i]];

    const pairMap = { q84: [8, 4], q89: [8, 9], q69: [6, 9], q58: [5, 8], q77: [7, 7] };
    let [u, v] = pairMap[preset] || [8, 4];
    const origU = u, origV = v;
    const steps = [];

    steps.push({
      u, v, lca: null, phase: 'start',
      msg: `เริ่มถาม ${hl(`LCA(${origU}, ${origV})`)}: ความลึก depth[${u}]=${depth[u]}, depth[${v}]=${depth[v]} (${friend === 'FIN' ? 'FIN: lca() + up[N][18] + scanf' : friend === 'MOST' ? 'MOST: แยกฟังก์ชัน lca()' : 'ICE: สร้างตารางพร้อม input'})`
    });
    if (depth[u] < depth[v]) {
      [u, v] = [v, u];
      steps.push({ u, v, lca: null, phase: 'swap', msg: `สลับตัวให้ ${hl('u=' + u)} เป็นคนที่อยู่ลึกกว่า (depth ${depth[u]} ≥ ${depth[v]})` });
    }
    const diff = depth[u] - depth[v];
    if (diff > 0) {
      for (let k = 0; k <= LOG; k++) {
        if (diff & (1 << k)) {
          const prev = u;
          u = up[k][u];
          steps.push({
            u, v, lca: null, phase: 'lift',
            msg: `diff = ${diff} มีบิต ${hl('1<<' + k)} (= ${1 << k}) → ยก u จาก ${prev} ขึ้น ${1 << k} ชั้น → มาอยู่ที่ ${hl(u)}!`
          });
        }
      }
    }
    if (u === v) {
      steps.push({
        u, v, lca: u, phase: 'done',
        msg: `ตอนนี้ ${hl('u == v == ' + u)} แล้ว! แปลว่าคนหนึ่งเป็นหัวหน้าอีกคนอยู่แล้ว → ตอบ ${hl(u)} ทันที!`
      });
    } else {
      for (let k = LOG; k >= 0; k--) {
        if (up[k][u] !== up[k][v]) {
          const pu = u, pv = v;
          u = up[k][u]; v = up[k][v];
          steps.push({
            u, v, lca: null, phase: 'jump',
            msg: `k=${k} (ก้าว ${1 << k}): boss(${pu})=${u} ≠ boss(${pv})=${v} → ยังไม่ชน! กระโดดคู่ขึ้นไปที่ ${hl(`(${u}, ${v})`)}`
          });
        }
      }
      steps.push({
        u, v, lca: parent[u], phase: 'done',
        msg: `จบการกระโดดแล้ว! ทั้งคู่ยืนอยู่ใต้หัวหน้าร่วม 1 ชั้นพอดี → ตอบพ่อของ ${u} = ${hl(parent[u])}!`
      });
    }

    return {
      presets: [
        { id: 'q84', label: '(8, 4) → 2' },
        { id: 'q89', label: '(8, 9) → 1' },
        { id: 'q69', label: '(6, 9) → 3' },
        { id: 'q58', label: '(5, 8) → 5 (หัวหน้า)' },
        { id: 'q77', label: '(7, 7) → 7 (คนเดียวกัน)' }
      ],
      steps,
      render: (s) => {
        const edges = [];
        for (let i = 2; i <= 9; i++) {
          const [x1, y1] = coords[parent[i]];
          const [x2, y2] = coords[i];
          edges.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="stroke:var(--border-strong)" stroke-width="2.5"/>`);
        }
        const nodes = [];
        for (let i = 1; i <= 9; i++) {
          const [x, y] = coords[i];
          let fill = 'var(--surface)', stroke = 'var(--border-strong)', txt = 'var(--text)', tag = '', cls = '';
          if (i === s.lca) { fill = 'var(--green)'; stroke = 'var(--green)'; txt = '#fff'; tag = 'LCA!'; cls = 'svg-node-pop'; }
          else if (i === s.u && i === s.v) { fill = 'var(--violet)'; stroke = 'var(--violet)'; txt = '#fff'; tag = 'u,v'; cls = 'svg-node-pop'; }
          else if (i === s.u) { fill = 'var(--primary)'; stroke = 'var(--primary)'; txt = '#fff'; tag = 'u'; cls = 'svg-node-pop'; }
          else if (i === s.v) { fill = 'var(--amber)'; stroke = 'var(--amber)'; txt = '#fff'; tag = 'v'; cls = 'svg-node-pop'; }
          nodes.push(`
            <g class="${cls}">
              <circle cx="${x}" cy="${y}" r="20" style="fill:${fill};stroke:${stroke}" stroke-width="3"/>
              <text x="${x}" y="${y + 5}" text-anchor="middle" style="fill:${txt}" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700">${i}</text>
              ${tag ? `<text x="${x}" y="${y - 25}" text-anchor="middle" style="fill:${stroke}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="800">${tag}</text>` : ''}
            </g>`);
        }
        return `
          <svg class="tree-svg" viewBox="0 0 520 295" role="img" aria-label="ผังองค์กร LCA">
            ${edges.join('')}${nodes.join('')}
          </svg>
          <div class="stat-strip" style="justify-content:center">
            <div class="mini-pill">u = <strong>${s.u}</strong> (ชั้น ${depth[s.u]})</div>
            <div class="mini-pill">v = <strong>${s.v}</strong> (ชั้น ${depth[s.v]})</div>
            ${s.lca ? `<div class="mini-pill good">คำตอบ LCA: <strong>${s.lca}</strong></div>` : ''}
          </div>`;
      }
    };
  }

  // ---------- 03A: Music Room Booking (Greedy Activity Selection) ----------
  function build03A(friend, preset) {
    let items, maxT, sortMode;
    if (preset === 'badStart') {
      items = [[0, 10], [1, 2], [3, 4]]; maxT = 10; sortMode = 'start';
    } else if (preset === 'badShort') {
      items = [[0, 5], [4, 6], [5, 10]]; maxT = 10; sortMode = 'short';
    } else {
      items = [[0, 7], [1, 3], [3, 5], [5, 8], [2, 4]]; maxT = 8; sortMode = 'finish';
    }
    const sorted = items.map(([s, f], idx) => ({ s, f, id: idx + 1 }));
    if (sortMode === 'finish') sorted.sort((a, b) => a.f - b.f || a.s - b.s);
    if (sortMode === 'start') sorted.sort((a, b) => a.s - b.s);
    if (sortMode === 'short') sorted.sort((a, b) => (a.f - a.s) - (b.f - b.s));

    const states = sorted.map(() => 'idle');
    let lastEnd = -1, ans = 0;
    const modeLabel = sortMode === 'finish' ? 'เรียงตามเวลาจบ f (วิธีถูก ✅)' : sortMode === 'start' ? '⚠️ เรียงตามเวลาเริ่ม s (วิธีพัง!)' : '⚠️ เรียงตามช่วงสั้นสุด f−s (วิธีพัง!)';
    const steps = [{
      sorted, states: [...states], lastEnd: -1, ans: 0, cur: -1, maxT,
      msg: `${hl(modeLabel)}: เรียงเสร็จแล้ว → ตั้ง ${hl('last_end = -1')}, ${hl('ans = 0')}`
    }];

    sorted.forEach((it, idx) => {
      const stCheck = [...states]; stCheck[idx] = 'considering';
      steps.push({
        sorted, states: stCheck, lastEnd, ans, cur: idx, maxT,
        msg: `กำลังพิจารณาวง [${it.s}, ${it.f}]: เทียบเวลาเริ่ม ${hl(it.s)} กับ ${hl('last_end = ' + lastEnd)}...`
      });
      const ok = it.s >= lastEnd;
      if (ok) {
        states[idx] = 'accepted';
        lastEnd = it.f;
        ans++;
      } else {
        states[idx] = 'rejected';
      }
      steps.push({
        sorted, states: [...states], lastEnd, ans, cur: idx, maxT,
        msg: ok
          ? `ดูวง [${it.s}, ${it.f}]: เริ่ม ${it.s} ≥ last_end → ${hl('รับ!')} (ans = ${ans}, ห้องว่างนาที ${lastEnd})`
          : `ดูวง [${it.s}, ${it.f}]: เริ่ม ${it.s} < last_end (${lastEnd}) → ${hl('ชน! ข้ามไป')}`
      });
    });

    if (sortMode !== 'finish') {
      steps.push({
        sorted, states: [...states], lastEnd, ans, cur: -1, maxT,
        msg: `💥 พังแล้ว! วิธีนี้ได้แค่ ${hl(ans + ' วง')} ทั้งที่คำตอบจริงคือ ${hl('2 วง')}! (นี่คือชุดทดสอบสำหรับตอบอาจารย์ข้อ 3!)`
      });
    } else {
      steps.push({
        sorted, states: [...states], lastEnd, ans, cur: -1, maxT,
        msg: `จบแล้ว! รับได้สูงสุด ${hl(ans + ' วง')} ([1,3], [3,5], [5,8] ต่อกันพอดีไม่ซ้อน!)`
      });
    }

    return {
      presets: [
        { id: 'sample', label: 'ตัวอย่าง PDF (เรียง f → ถูก!)' },
        { id: 'badStart', label: '💥 ชุดพัง: เรียงเวลาเริ่ม s', bad: true },
        { id: 'badShort', label: '💥 ชุดพัง: เรียงช่วงสั้นสุด', bad: true }
      ],
      steps,
      render: (s) => `
        <div class="viz-row-label">ไทม์ไลน์ห้องซ้อม (0 ถึง ${s.maxT}) · เส้นสีน้ำเงิน = last_end</div>
        <div class="gantt-wrap">
          ${s.sorted.map((it, idx) => {
            const left = (it.s / s.maxT) * 100;
            const width = ((it.f - it.s) / s.maxT) * 100;
            return `<div class="gantt-row">
              <div class="gantt-label">[${it.s}, ${it.f}]</div>
              <div class="gantt-track">
                ${s.lastEnd >= 0 ? `<div class="gantt-cursor" style="left:${(s.lastEnd / s.maxT) * 100}%"></div>` : ''}
                <div class="gantt-bar ${s.states[idx]}" style="left:${left}%;width:${width}%">${it.s}–${it.f}</div>
              </div>
            </div>`;
          }).join('')}
          <div class="gantt-axis"><div></div><div class="gantt-ticks"><span>0</span><span>${Math.round(s.maxT / 2)}</span><span>${s.maxT}</span></div></div>
        </div>
        <div class="stat-strip">
          <div class="mini-pill">last_end: <strong>${s.lastEnd}</strong></div>
          <div class="mini-pill ${sortMode !== 'finish' && s.cur === -1 && s.ans < 2 ? 'bad' : 'good'}">จำนวนวงที่รับ (ans): <strong>${s.ans}</strong></div>
        </div>`
    };
  }

  // ---------- 03B: Graduation Tailor (Earliest Deadline First) ----------
  function build03B(friend, preset) {
    const isBad = preset === 'badSJF';
    const raw = isBad ? [[1, 100], [10, 10]] : [[9, 16], [4, 12], [7, 19], [1, 18]];
    const sorted = raw.map(([p, d], i) => ({ p, d, id: i + 1 }));
    if (isBad) sorted.sort((a, b) => a.p - b.p);
    else sorted.sort((a, b) => a.d - b.d);

    const maxT = sorted.reduce((acc, x) => acc + x.p, 0);
    const axisMax = isBad ? 12 : Math.max(maxT, ...sorted.map(x => x.d));
    const placed = [];
    let cur = 0, maxwait = 0;
    const steps = [{
      sorted, placed: [], cur: 0, maxwait: 0, axisMax, isBad,
      msg: isBad
        ? `⚠️ ลองวิธีที่ง่ายกว่า: เรียงตามเวลาตัดสั้นสุด ${hl('p')} (SJF) → ชุด (1, 100) จะได้ตัดก่อน!`
        : `เรียงตามเวลานัดรับ ${hl('d')} น้อย → มาก (Earliest Deadline First): เริ่มงานที่ชั่วโมงที่ 0`
    }];

    sorted.forEach((it, idx) => {
      const start = cur;
      cur += it.p;
      const wait = Math.max(0, cur - it.d);
      if (wait > maxwait) maxwait = wait;
      placed.push({ ...it, start, end: cur, wait });
      steps.push({
        sorted, placed: [...placed], cur, maxwait, axisMax, isBad,
        msg: `ตัดชุด (p=${it.p}, d=${it.d}): ทำช่วง [${start} → ${cur}] · ลูกค้ารอ = max(0, ${cur} − ${it.d}) = ${hl(wait + ' ชม.')} · maxwait = ${hl(maxwait)}`
      });
    });

    if (isBad) {
      steps.push({
        sorted, placed: [...placed], cur, maxwait, axisMax, isBad,
        msg: `💥 พังแล้ว! SJF ทำให้ลูกค้า (10,10) ต้องรอ ${hl('1 ชม.')} ทั้งที่ถ้าเรียงตาม d (ทำ 10,10 ก่อน) จะไม่มีใครรอเลย (${hl('0 ชม.')})!`
      });
    } else {
      steps.push({
        sorted, placed: [...placed], cur, maxwait, axisMax, isBad,
        msg: `ตัดครบทุกชุดแล้ว! เวลารอนานสุดที่น้อยที่สุดคือ ${hl(maxwait + ' ชม.')}`
      });
    }

    return {
      presets: [
        { id: 'sample', label: 'ตัวอย่าง PDF (เรียง d → ถูก!)' },
        { id: 'badSJF', label: '💥 ชุดพัง: เรียงเวลาตัด p (SJF)', bad: true }
      ],
      steps,
      render: (s) => `
        <div class="viz-row-label">ตารางตัดชุดของช่าง · เส้นสีแดง = เวลานัดรับ d ของชุดนั้น</div>
        <div class="gantt-wrap">
          ${s.sorted.map((it, idx) => {
            const pl = s.placed[idx];
            const dlPos = Math.min(100, (it.d / s.axisMax) * 100);
            const left = pl ? (pl.start / s.axisMax) * 100 : 0;
            const width = pl ? (pl.p / s.axisMax) * 100 : 0;
            return `<div class="gantt-row">
              <div class="gantt-label">p=${it.p}, d=${it.d}</div>
              <div class="gantt-track">
                ${it.d <= s.axisMax ? `<div class="gantt-deadline" style="left:${dlPos}%" title="นัดรับ d=${it.d}"></div>` : ''}
                ${pl ? `<div class="gantt-bar ${pl.wait > 0 ? 'late' : 'accepted'}" style="left:${left}%;width:${width}%">${pl.start}→${pl.end}${pl.wait > 0 ? ` (รอ ${pl.wait})` : ''}</div>` : ''}
              </div>
            </div>`;
          }).join('')}
          <div class="gantt-axis"><div></div><div class="gantt-ticks"><span>0</span><span>${Math.round(s.axisMax / 2)}</span><span>${s.axisMax} ชม.</span></div></div>
        </div>
        <div class="stat-strip">
          <div class="mini-pill">เวลาปัจจุบัน: <strong>${s.cur}</strong></div>
          <div class="mini-pill ${s.isBad && s.maxwait > 0 ? 'bad' : 'good'}">เวลารอนานสุด (maxwait): <strong>${s.maxwait} ชม.</strong></div>
        </div>`
    };
  }

  // ---------- 03C: Log Merge (K-ary Huffman, ICE dummy 0 vs MOST rem+1) ----------
  function build03C(friend, preset) {
    let arr, K;
    if (preset === 's2') { arr = [5, 1, 4, 2, 3]; K = 3; }
    else if (preset === 'rem') { arr = [1, 2, 3, 10]; K = 3; }
    else { arr = [40, 10, 30, 20]; K = 2; }

    let nextUid = 1;
    const heap = arr.map(v => ({ v, dummy: false, uid: nextUid++ })).sort((a, b) => a.v - b.v);
    let total = 0;
    const log = [];
    const steps = [{
      heap: [...heap], popping: [], pushedUid: null, total: 0, log: [],
      msg: `ใส่ไฟล์ทั้ง ${arr.length} ไฟล์ลง ${hl('Min-Heap')} (K = ${K}) · โหมด ${hl(friend === 'ICE' ? 'ICE: เติมไฟล์หลอก 0' : `${friend}: รวมเศษรอบแรกสุด`)}`
    }];

    if (friend === 'ICE') {
      let added = 0;
      while ((heap.length - 1) % (K - 1) !== 0) {
        heap.unshift({ v: 0, dummy: true, uid: nextUid++ });
        added++;
      }
      if (added > 0) {
        steps.push({
          heap: [...heap], popping: [], pushedUid: null, total: 0, log: [],
          msg: `(${arr.length} − 1) % (${K} − 1) ≠ 0 → ${hl('ICE เติมไฟล์หลอกขนาด 0')} จำนวน ${added} ไฟล์ เพื่อให้ทุกรอบดึงได้ครบ K=${K} ไฟล์พอดี!`
        });
      }
      while (heap.length > 1) {
        heap.sort((a, b) => a.v - b.v);
        const take = heap.splice(0, K);
        const s = take.reduce((acc, x) => acc + x.v, 0);
        total += s;
        log.push(`${take.map(x => x.v).join(' + ')} = ${s}`);
        const pUid = nextUid++;
        heap.push({ v: s, dummy: false, uid: pUid });
        heap.sort((a, b) => a.v - b.v);
        steps.push({
          heap: [...heap], popping: take.map(x => x.v), pushedUid: pUid, total, log: [...log],
          msg: `ดึง ${K} ไฟล์เล็กสุด [${take.map(x => x.v).join(', ')}] มารวม → ได้ไฟล์ ${hl(s)} (ต้นทุนรวม = ${hl(total)}) แล้วใส่กลับเข้า Heap`
        });
      }
    } else {
      const rem = (arr.length - 1) % (K - 1);
      if (rem > 0) {
        const takeN = rem + 1;
        heap.sort((a, b) => a.v - b.v);
        const take = heap.splice(0, takeN);
        const s = take.reduce((acc, x) => acc + x.v, 0);
        total += s;
        log.push(`เศษรอบแรก (${takeN} ไฟล์): ${take.map(x => x.v).join(' + ')} = ${s}`);
        const pUid = nextUid++;
        heap.push({ v: s, dummy: false, uid: pUid });
        heap.sort((a, b) => a.v - b.v);
        steps.push({
          heap: [...heap], popping: take.map(x => x.v), pushedUid: pUid, total, log: [...log],
          msg: `rem = (${arr.length}−1) % (${K}−1) = ${rem} → ${hl(`${friend} รวมเศษแค่รอบแรก ${takeN} ไฟล์!`)} [${take.map(x => x.v).join(', ')}] → ${hl(s)} (ไม่ต้องเติม 0!)`
        });
      }
      while (heap.length > 1) {
        heap.sort((a, b) => a.v - b.v);
        const take = heap.splice(0, K);
        const s = take.reduce((acc, x) => acc + x.v, 0);
        total += s;
        log.push(`${take.map(x => x.v).join(' + ')} = ${s}`);
        const pUid = nextUid++;
        heap.push({ v: s, dummy: false, uid: pUid });
        heap.sort((a, b) => a.v - b.v);
        steps.push({
          heap: [...heap], popping: take.map(x => x.v), pushedUid: pUid, total, log: [...log],
          msg: `ดึง ${K} ไฟล์เล็กสุด [${take.map(x => x.v).join(', ')}] มารวม → ได้ไฟล์ ${hl(s)} (ต้นทุนรวม = ${hl(total)}) แล้วใส่กลับเข้า Heap`
        });
      }
    }

    steps.push({
      heap: [...heap], popping: [], pushedUid: null, total, log: [...log],
      msg: `เหลือไฟล์เดียวแล้ว! ต้นทุนรวมต่ำที่สุดคือ ${hl(total)} เมกะไบต์`
    });

    return {
      presets: [
        { id: 's1', label: 'ตัวอย่าง 1: N=4, K=2 → 190' },
        { id: 's2', label: 'ตัวอย่าง 2: N=5, K=3 → 21' },
        { id: 'rem', label: '⭐ มีเศษ: N=4, K=3 → 19 (เทียบ ICE vs MOST/FIN)' }
      ],
      steps,
      render: (s) => `
        <div class="viz-row-label">ไฟล์ใน Min-Heap ตอนนี้ (เรียงเล็ก → ใหญ่)</div>
        <div class="heap-chips">
          ${s.heap.map(x => `<div class="heap-chip ${x.dummy ? 'dummy' : (x.uid === s.pushedUid ? 'pushed' : '')}">${x.v}${x.dummy ? '<small style="display:block;font-size:9px">dummy</small>' : ''}</div>`).join('')}
        </div>
        ${s.log.length ? `<div class="viz-row-label">ประวัติการรวมไฟล์</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">${s.log.map(l => `<span class="mini-pill">${esc(l)}</span>`).join('')}</div>` : ''}
        <div class="stat-strip">
          <div class="mini-pill good">ต้นทุนรวมสะสม: <strong>${s.total}</strong></div>
        </div>`
    };
  }

  const BUILDERS = {
    '01a': build01A,
    '01b': build01B,
    '01c': build01C,
    '02a': build02A,
    '02b': build02B,
    '02c': build02C,
    '03a': build03A,
    '03b': build03B,
    '03c': build03C
  };

  window.VisualizerEngine = {
    build(probId, friend, preset) {
      return (BUILDERS[probId] || build01A)(friend, preset);
    }
  };
})();
