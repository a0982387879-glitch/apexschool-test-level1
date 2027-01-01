// 高年級國英數學科能力測驗：選範圍 → 作答 → 交卷出報告（學生版／家長版）
(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TERMS = [['5上', '五年級上學期'], ['5下', '五年級下學期'], ['6上', '六年級上學期'], ['6下', '六年級下學期']];
  const SUBJS = ['國語', '數學', '英語'];
  const KEY = 'apexschool-level1';
  const ADVICE = {
    '字詞與國字注音': '多讀課文、圈出生字詞，用字典查字音字義，寫錯的字做成小卡反覆練習。',
    '句型、修辭與語法': '讀文章時留意句子的連接詞與修辭，試著仿寫句子，說出句子為什麼這樣寫。',
    '閱讀理解': '每天讀一篇短文，讀完用一兩句話說出重點，再回到文中找答案的根據。',
    '推論統整與素養': '讀完後多問「為什麼」「作者想告訴我什麼」，把文中線索串起來再下結論。',
    '數與量': '把分數、小數、整數的計算步驟寫清楚，算完用估算或反向運算檢查。',
    '幾何': '動手畫圖、標出已知長度和角度，熟記面積、體積公式的由來，不只背公式。',
    '代數與數量關係': '先找出題目中的「基準量」與「比較量」，用線段圖或表格整理數量關係再列式。',
    '統計與圖表': '讀圖表先看標題、單位和刻度，再比較數據，練習用一句話說出圖表的重點。',
    '字彙': '每天複習課本單字，搭配圖片和例句記憶，念出聲音並拼寫。',
    '文法句型': '把課本句型換不同主詞、時態練習，留意動詞形式與疑問句的變化。',
    '情境對話': '兩人一組演練課本對話，練習依情境選出合適的回應。',
    '閱讀理解_en': '讀英文短文先看問題，再回到文中找關鍵字，遇到生字先用上下文猜意思。'
  };
  const dec = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i) ^ KEY.charCodeAt(i % KEY.length); return JSON.parse(new TextDecoder().decode(u)); };
  // 題目文字：{a/b} 分數、{‾AB} 上橫線、[[img:路徑]] 圖片
  const fmt = t => esc(t)
    .replace(/\[\[img:([^\]]+)\]\]/g, (m, p) => `<img src="${p}" alt="題目圖片" loading="lazy">`)
    .replace(/\{‾([^{}]+)\}/g, '<span class="ovl">$1</span>')
    .replace(/\{([^{}\/]+)\/([^{}]+)\}/g, '<span class="frac"><span>$1</span><span>$2</span></span>');
  const plain = t => String(t).replace(/\[\[img:[^\]]+\]\]/g, '［圖］').replace(/\{‾([^{}]+)\}/g, '$1').replace(/\{([^{}\/]+)\/([^{}]+)\}/g, '$1/$2');

  function load(id) {
    return new Promise((ok, no) => {
      if (window.TEST_DATA && TEST_DATA[id]) return ok(dec(TEST_DATA[id]));
      const s = document.createElement('script'); s.src = 'data/' + id + '.js?v=1';
      s.onload = () => ok(dec(TEST_DATA[id])); s.onerror = () => no(new Error('題目載入失敗，請檢查網路後重新整理'));
      document.head.appendChild(s);
    });
  }

  // ---------- 首頁 ----------
  let sel = { term: null, subj: null };
  function home() {
    $('#topinfo').textContent = '';
    const saved = JSON.parse(localStorage.getItem('al1_progress') || 'null');
    $('#app').innerHTML = `
      <div class="card"><h1>開始測驗</h1>
        <div class="hint">每科 30 題選擇題。請選範圍和科目，輸入老師給你的代號。</div>
        ${saved ? `<div class="card" style="background:#eef6ee"><b>上次還沒交卷：</b>${esc(saved.code)}　${esc(saved.title)}，已答 ${saved.ans.filter(x => x != null).length} 題
          <div class="row" style="margin-top:8px"><button class="btn" id="resume">繼續作答</button><button class="btn sub" id="drop">放棄，重新開始</button></div></div>` : ''}
        <label>範圍</label><div class="grid" id="terms">${TERMS.map(([k, n]) => `<button class="pick" data-t="${k}">${n}</button>`).join('')}</div>
        <label>科目</label><div class="grid" id="subjs">${SUBJS.map(s => `<button class="pick" data-s="${s}">${s}</button>`).join('')}</div>
        <label for="code">學生代號</label><input type="text" id="code" maxlength="20" placeholder="例如：A05（不要填真實姓名）" autocomplete="off">
        <div class="row" style="margin-top:16px"><button class="btn" id="go" disabled>開始作答</button><span class="err" id="msg"></span></div>
      </div>`;
    const upd = () => {
      document.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t == sel.term));
      document.querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', b.dataset.s == sel.subj));
      $('#go').disabled = !(sel.term && sel.subj && $('#code').value.trim());
    };
    document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { sel.term = b.dataset.t; upd(); });
    document.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { sel.subj = b.dataset.s; upd(); });
    $('#code').oninput = upd; upd();
    if (saved) { $('#resume').onclick = () => load(saved.id).then(t => exam(t, saved)); $('#drop').onclick = () => { localStorage.removeItem('al1_progress'); home(); }; }
    $('#go').onclick = () => {
      const meta = TEST_INDEX.find(x => x.term == sel.term && x.subject == sel.subj);
      load(meta.id).then(t => exam(t, { id: t.id, title: t.title, code: $('#code').value.trim(), ans: Array(t.items.length).fill(null), cur: 0, start: Date.now() }))
        .catch(e => $('#msg').textContent = e.message);
    };
  }

  // ---------- 作答 ----------
  function exam(t, st) {
    const save = () => localStorage.setItem('al1_progress', JSON.stringify(st));
    save();
    const draw = () => {
      const i = st.cur, q = t.items[i], g = q.g && t.stimuli[q.g];
      const gi = q.g ? t.items.map((x, k) => x.g == q.g ? k + 1 : 0).filter(Boolean) : [];
      $('#topinfo').textContent = `${st.code}｜${t.title}｜已答 ${st.ans.filter(x => x != null).length}/${t.items.length}`;
      $('#app').innerHTML = `
        <div class="exam ${g ? 'has-passage' : ''}">
          ${g ? `<div class="passage"><div class="hint">閱讀題組（第 ${gi[0]}～${gi[gi.length - 1]} 題共用）</div>${g.imgs.map(p => `<img src="${p}" alt="題組圖片">`).join('')}${fmt(g.text)}</div>` : ''}
          <div>
            <div class="card">
              <div class="q"><span class="qno">第 ${i + 1} 題　</span>${fmt(q.s)}</div>
              <div class="opts">${q.c.map((c, k) => `<button class="opt ${st.ans[i] === k ? 'on' : ''}" data-k="${k}"><span class="k">${'ABCD'[k]}</span><span>${fmt(c)}</span></button>`).join('')}</div>
              <div class="nav">
                <button class="btn sub" id="prev" ${i == 0 ? 'disabled' : ''}>上一題</button>
                ${i < t.items.length - 1 ? '<button class="btn" id="next">下一題</button>' : '<button class="btn" id="sub">交卷</button>'}
              </div>
            </div>
            <div class="card"><div class="row" style="justify-content:space-between"><b>題號</b><span class="hint">藍色＝已作答</span></div>
              <div class="pal">${t.items.map((x, k) => `<button data-j="${k}" class="${st.ans[k] != null ? 'done' : ''} ${k == i ? 'cur' : ''}">${k + 1}</button>`).join('')}</div>
              <div class="row" style="margin-top:12px"><button class="btn sub" id="sub2">交卷</button></div>
            </div>
          </div>
        </div>`;
      document.querySelectorAll('.opt').forEach(b => b.onclick = () => { st.ans[i] = +b.dataset.k; save(); draw(); });
      document.querySelectorAll('[data-j]').forEach(b => b.onclick = () => { st.cur = +b.dataset.j; save(); draw(); });
      if ($('#prev')) $('#prev').onclick = () => { st.cur--; save(); draw(); window.scrollTo(0, 0); };
      if ($('#next')) $('#next').onclick = () => { st.cur++; save(); draw(); window.scrollTo(0, 0); };
      [$('#sub'), $('#sub2')].forEach(b => b && (b.onclick = submit));
    };
    const submit = () => {
      const miss = st.ans.map((a, k) => a == null ? k + 1 : 0).filter(Boolean);
      if (miss.length && !confirm(`還有 ${miss.length} 題沒作答：第 ${miss.join('、')} 題。\n\n按「確定」直接交卷，按「取消」回去作答。`)) { st.cur = miss[0] - 1; draw(); return; }
      if (!miss.length && !confirm('確定要交卷嗎？交卷後就不能再改答案。')) return;
      const rec = { code: st.code, test: t.id, title: t.title, ans: st.ans, start: st.start, end: Date.now() };
      localStorage.removeItem('al1_progress');
      send(t, rec); report(t, rec, 'student');
    };
    draw();
  }

  // ---------- 計分 ----------
  function score(t, rec) {
    const dom = {}; t.domains.forEach(d => dom[d] = { n: 0, ok: 0, units: {} });
    const dif = { '易': { n: 0, ok: 0 }, '中': { n: 0, ok: 0 }, '難': { n: 0, ok: 0 } };
    let ok = 0; const wrong = [];
    t.items.forEach((q, k) => {
      const r = rec.ans[k] === q.a; const D = dom[q.d] = dom[q.d] || { n: 0, ok: 0, units: {} };
      D.n++; dif[q.v].n++; if (r) { ok++; D.ok++; dif[q.v].ok++; } else wrong.push(k);
      const u = q.u || q.d; const U = D.units[u] = D.units[u] || { n: 0, ok: 0, wrong: [], p: q.p };
      U.n++; if (r) U.ok++; else U.wrong.push(k);
    });
    for (const d in dom) dom[d].pct = Math.round(dom[d].ok / dom[d].n * 100);
    return { ok, n: t.items.length, pct: Math.round(ok / t.items.length * 100), dom, dif, wrong };
  }
  const level = p => p >= 80 ? ['精熟', 'lv-a', 'g'] : p >= 60 ? ['尚可', 'lv-b', 'y'] : ['需加強', 'lv-c', 'r'];
  const mins = rec => Math.max(1, Math.round((rec.end - rec.start) / 60000));
  const dstr = ts => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const adv = (t, d) => ADVICE[t.subject == '英語' && d == '閱讀理解' ? '閱讀理解_en' : d] || '';
  const overall = p => p >= 85 ? '整體表現優秀，基礎扎實，可以挑戰更有深度的題目。' : p >= 70 ? '整體表現良好，大部分觀念已經掌握，少數單元再加強就更穩。'
    : p >= 50 ? '基本觀念大致有，但有幾個單元還不熟，照下面的學習計畫複習會明顯進步。' : '目前多個單元還不熟，建議從課本基本觀念重新複習，一次專心一個單元。';

  // 最需加強：答錯最多的單元（同分時答對率低的優先），最多 3 個
  function weakUnits(s) {
    const L = [];
    for (const d in s.dom) for (const u in s.dom[d].units) { const U = s.dom[d].units[u]; if (U.wrong.length) L.push({ d, u, ...U }); }
    return L.sort((a, b) => b.wrong.length - a.wrong.length || a.ok / a.n - b.ok / b.n).slice(0, 3);
  }
  function plan(t, s, weak) {
    const order = Object.keys(s.dom).sort((a, b) => s.dom[a].pct - s.dom[b].pct);
    const w = weak.map(x => x.u);
    return [
      ['第 1 週', `重新學習「${w[0] || order[0]}」`, `回到課本，把${w[0] ? '這個單元' : '這個能力'}的觀念和例題再看一次，訂正本次錯題並說出錯在哪裡。${adv(t, weak[0] ? weak[0].d : order[0])}`],
      ['第 2 週', `加強「${w[1] || order[1] || order[0]}」`, `每天練習 3～5 題同類型題目，做完馬上對答案，錯的題目寫下正確想法。`],
      ['第 3 週', `練習「${w[2] || order[2] || order[0]}」＋混合題`, `把前兩週的單元混在一起練習，練習看到題目先判斷是哪一種題型。`],
      ['第 4 週', '總複習＋再測一次', `把 4 週的錯題本從頭再做一次，再做一次這份測驗，對照兩次的能力表現看進步。`]
    ];
  }

  // 雷達圖（能力 ≥3 個）；答對率 0～100
  function radar(s) {
    const ks = Object.keys(s.dom), n = ks.length, R = 110, cx = 170, cy = 150;
    const pt = (i, r) => [cx + r * Math.sin(2 * Math.PI * i / n), cy - r * Math.cos(2 * Math.PI * i / n)];
    const poly = r => ks.map((_, i) => pt(i, r).join(',')).join(' ');
    let g = [20, 40, 60, 80, 100].map(v => `<polygon points="${poly(R * v / 100)}" fill="none" stroke="#d5dbe3" stroke-width="1"/>`).join('');
    g += ks.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${pt(i, R)[0]}" y2="${pt(i, R)[1]}" stroke="#d5dbe3"/>`).join('');
    g += `<polygon points="${ks.map((k, i) => pt(i, R * Math.max(s.dom[k].pct, 3) / 100).join(',')).join(' ')}" fill="rgba(47,111,176,.25)" stroke="#2f6fb0" stroke-width="2.5"/>`;
    g += ks.map((k, i) => { const [x, y] = pt(i, R * Math.max(s.dom[k].pct, 3) / 100); return `<circle cx="${x}" cy="${y}" r="4" fill="#2f6fb0"/>`; }).join('');
    g += ks.map((k, i) => { const [x, y] = pt(i, R + 22), a = x < cx - 5 ? 'end' : x > cx + 5 ? 'start' : 'middle';
      return `<text x="${x}" y="${y + 5}" text-anchor="${a}" font-size="15" fill="#1f2933">${k.length > 6 ? k.slice(0, 6) + '…' : k} ${s.dom[k].pct}%</text>`; }).join('');
    return `<svg viewBox="-95 0 530 300" class="radar" role="img" aria-label="各能力答對率雷達圖">${g}</svg>`;
  }
  const light = p => `<span class="light ${level(p)[2]}"></span>`;

  function reportText(t, rec, s, mode) {
    const weak = weakUnits(s);
    const L = [`【高年級國英數學科能力測驗】${t.title}`, `代號：${rec.code}　日期：${dstr(rec.end)}　作答約 ${mins(rec)} 分鐘`, `總分：${s.pct} 分（答對 ${s.ok}/${s.n} 題）`, overall(s.pct), '', '各能力表現：'];
    for (const d in s.dom) L.push(`${{ g: '🟢', y: '🟡', r: '🔴' }[level(s.dom[d].pct)[2]]} ${d}：${s.dom[d].ok}/${s.dom[d].n}（${s.dom[d].pct}%）${level(s.dom[d].pct)[0]}`);
    if (weak.length) { L.push('', '最需加強：'); weak.forEach((w, i) => L.push(`${i + 1}. ${w.u}（${w.d}）：答錯第 ${w.wrong.map(k => k + 1).join('、')} 題`)); }
    if (mode == 'parent') { L.push('', '4 週學習計畫：'); plan(t, s, weak).forEach(p => L.push(`${p[0]}：${p[1]}`)); }
    else if (s.wrong.length) L.push('', '要訂正的題目：第 ' + s.wrong.map(k => k + 1).join('、') + ' 題');
    return L.join('\n');
  }

  // ---------- 報告 ----------
  function report(t, rec, mode, opts = {}) {
    const s = score(t, rec), weak = weakUnits(s), P = mode == 'parent';
    const keys = Object.keys(s.dom);
    const strong = keys.filter(d => s.dom[d].pct >= 80);
    const mid = keys.filter(d => s.dom[d].pct >= 60 && s.dom[d].pct < 80);
    const low = keys.filter(d => s.dom[d].pct < 60);
    document.title = `${rec.code}_${t.title.replace(/\s|　/g, '')}_${dstr(rec.end)}_${P ? '家長版' : '學生版'}`;
    $('#topinfo').textContent = '';
    const bp = t.blueprint || {};
    const bpTxt = keys.map(d => `${d} ${s.dom[d].n} 題`).join('、');
    const difTxt = ['易', '中', '難'].filter(v => s.dif[v].n).map(v => `${v} ${s.dif[v].n} 題`).join('、');
    const domRows = keys.map(d => { const x = s.dom[d], [lv, c] = level(x.pct);
      return `<tr><td>${light(x.pct)} ${d}</td><td>${x.ok}/${x.n}</td><td><div class="bar"><i style="width:${x.pct}%"></i></div></td><td>${x.pct}%</td><td class="${c}">${lv}</td></tr>`; }).join('');
    const difRows = ['易', '中', '難'].filter(v => s.dif[v].n).map(v => { const x = s.dif[v], p = Math.round(x.ok / x.n * 100);
      return `<tr><td>${v}</td><td>${x.ok}/${x.n}</td><td><div class="bar"><i style="width:${p}%"></i></div></td><td>${p}%</td></tr>`; }).join('');
    const unitRows = keys.map(d => Object.entries(s.dom[d].units).map(([u, U]) => { const p = Math.round(U.ok / U.n * 100);
      return `<tr><td>${d}</td><td>${esc(u)}</td><td>${U.ok}/${U.n}</td><td>${light(p)}</td>${P ? `<td>${esc(U.p || '—')}</td>` : ''}</tr>`; }).join('')).join('');
    const weakCards = weak.map((w, i) => `
      <div class="weak"><div class="wt"><span class="no">${i + 1}</span><b>${esc(w.u)}</b><span class="hint">　${w.d}｜答對 ${w.ok}/${w.n}${w.p ? '｜學習表現 ' + esc(w.p) : ''}</span></div>
        ${w.wrong.map(k => { const q = t.items[k], a = rec.ans[k];
          return `<div class="wq"><div class="st"><b>第 ${k + 1} 題</b>　${fmt(q.s)}</div>
            <div class="wa">你的答案：<b class="lv-c">${a == null ? '未作答' : 'ABCD'[a] + '　' + fmt(q.c[a])}</b>　　正確答案：<b class="lv-a">${'ABCD'[q.a]}　${fmt(q.c[q.a])}</b></div>
            ${a != null && q.m && q.m[a] ? `<div class="mis">可能的迷思：${esc(q.m[a])}</div>` : ''}</div>`; }).join('')}
        <div class="tip">複習建議：${adv(t, w.d)}</div></div>`).join('');
    const review = t.items.map((q, k) => { const a = rec.ans[k], r = a === q.a;
      return P ? `<tr class="${r ? '' : 'bad'}"><td>${k + 1}</td><td>${q.d}</td><td>${esc(q.u || '')}</td><td>${q.v}</td><td>${a == null ? '未答' : 'ABCD'[a]}</td><td>${'ABCD'[q.a]}</td><td>${r ? '○' : '✕'}</td></tr>`
        : `<div class="rv ${r ? 'ok' : 'bad'}"><div class="rh"><b>第 ${k + 1} 題</b><span>${r ? '○ 答對' : '✕ 答錯'}</span><span class="hint">${q.d}｜${q.v}</span></div>
          ${q.g && t.stimuli[q.g] && t.items.findIndex(x => x.g == q.g) == k ? `<div class="rp">${t.stimuli[q.g].imgs.map(p => `<img src="${p}" alt="題組圖片">`).join('')}${fmt(t.stimuli[q.g].text)}</div>` : ''}
          <div class="q">${fmt(q.s)}</div>
          <ol class="rc">${q.c.map((c, j) => `<li class="${j == q.a ? 'right' : ''} ${j === a && !r ? 'mine' : ''}"><b>${'ABCD'[j]}</b> ${fmt(c)}${j == q.a ? '　← 正確答案' : ''}${j === a && !r ? '　← 你的答案' : ''}</li>`).join('')}</ol></div>`; }).join('');
    $('#app').innerHTML = `
      <div class="tabs noprint">
        <button class="btn ${P ? 'sub' : ''}" id="tS">學生版</button>
        <button class="btn ${P ? '' : 'sub'}" id="tP">家長版</button>
      </div>
      <div class="card rep head">
        <div class="hint">高年級國英數學科能力測驗</div>
        <h1>${P ? '學習診斷報告（家長版）' : '我的學習診斷報告'}</h1>
        <div class="sum">
          <div class="big"><div class="score">${s.pct}<small> 分</small></div><div>答對 ${s.ok}／${s.n} 題</div><div class="${level(s.pct)[1]}">${light(s.pct)} ${level(s.pct)[0]}</div></div>
          <div class="kv"><b>範圍科目</b><span>${t.title}</span><b>學生代號</b><span>${esc(rec.code)}</span><b>測驗日期</b><span>${dstr(rec.end)}</span><b>作答時間</b><span>約 ${mins(rec)} 分鐘</span></div>
        </div>
        <p class="ov">${overall(s.pct)}</p>
        <div class="chips">
          <div class="chip g"><b>已掌握</b>${strong.join('、') || '—'}</div>
          <div class="chip y"><b>尚可</b>${mid.join('、') || '—'}</div>
          <div class="chip r"><b>需加強</b>${low.join('、') || '—'}</div>
        </div>
      </div>
      <div class="card"><h2>一、能力總覽</h2>
        <div class="two">${keys.length >= 3 ? radar(s) : ''}
          <div><table><tr><th>能力</th><th>答對</th><th style="width:28%">表現</th><th>答對率</th><th>燈號</th></tr>${domRows}</table>
          <div class="hint" style="margin-top:6px">🟢 80% 以上精熟　🟡 60～79% 尚可　🔴 未滿 60% 需加強</div>
          <h3>難度別表現</h3><table><tr><th>難度</th><th>答對</th><th style="width:40%">表現</th><th>答對率</th></tr>${difRows}</table></div>
        </div>
      </div>
      <div class="card"><h2>二、${P ? '最需加強的 3 個單元' : '我要加強的地方'}</h2>
        ${weak.length ? weakCards : '<p>全部答對，每個單元都掌握得很好！</p>'}
      </div>
      <div class="card"><h2>三、各單元表現${P ? '與學習表現對應' : ''}</h2>
        <table><tr><th>能力</th><th>單元</th><th>答對</th><th>燈號</th>${P ? '<th>學習表現代碼</th>' : ''}</tr>${unitRows}</table>
        ${P ? '<div class="hint" style="margin-top:6px">學習表現代碼是十二年國教課綱的編號，可對照學校課程；沒有代碼的題目標「—」。</div>' : ''}
      </div>
      ${P ? `<div class="card"><h2>四、4 週學習計畫</h2>
        <div class="plan">${plan(t, s, weak).map(p => `<div class="wk"><div class="wn">${p[0]}</div><b>${esc(p[1])}</b><div>${esc(p[2])}</div></div>`).join('')}</div>
        <p class="hint">家長可以每週花 10 分鐘，請孩子說說這週學了什麼、錯題為什麼錯，比多做題目更有效。</p>
      </div>
      <div class="card"><h2>五、逐題回顧</h2>
        <table class="rvt"><tr><th>題</th><th>能力</th><th>單元</th><th>難度</th><th>作答</th><th>正解</th><th>結果</th></tr>${review}</table>
      </div>` : `
      <div class="card"><h2>四、逐題回顧（訂正看這裡）</h2>${review}</div>`}
      <div class="card"><h2>${P ? '六' : '五'}、測驗說明</h2>
        <p class="hint">本卷共 ${s.n} 題選擇題：${bpTxt}；難度 ${difTxt}。題目依課本範圍出題，難度為題庫原始標記、尚未經過試測校準，結果反映這次作答的表現，可作為複習方向參考。</p>
      </div>
      <div class="card noprint"><div class="row">
        <button class="btn" id="copy">一鍵複製給家長</button>
        <button class="btn sub" id="print">列印／存成 PDF</button>
        ${opts.back ? '<button class="btn sub" id="back">回清單</button>' : '<button class="btn sub" id="home">回首頁</button>'}
        <span class="hint" id="cmsg"></span></div>
        <div class="hint" style="margin-top:8px">存成 PDF：按「列印／存成 PDF」，印表機選「另存為 PDF」，檔名會自動帶代號、科目和日期。</div>
      </div>`;
    $('#tS').onclick = () => report(t, rec, 'student', opts);
    $('#tP').onclick = () => report(t, rec, 'parent', opts);
    $('#copy').onclick = () => { const txt = reportText(t, rec, s, 'parent');
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => $('#cmsg').textContent = '已複製，可以貼到 LINE。')
        .catch(() => { const a = document.createElement('textarea'); a.value = txt; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); $('#cmsg').textContent = '已複製。'; }); };
    $('#print').onclick = () => window.print();
    if (opts.back) $('#back').onclick = opts.back; else $('#home').onclick = () => { document.title = '高年級國英數學科能力測驗'; home(); };
    window.scrollTo(0, 0);
  }

  // ---------- 回收成績 ----------
  function send(t, rec) {
    const ep = (window.CONFIG || {}).ENDPOINT; if (!ep) return;
    const s = score(t, rec);
    const body = { code: rec.code, test: rec.test, title: rec.title, pct: s.pct, ok: s.ok, n: s.n,
      domains: Object.fromEntries(Object.entries(s.dom).map(([d, x]) => [d, x.ok + '/' + x.n])),
      ans: rec.ans.map(a => a == null ? '-' : 'ABCD'[a]).join(''), start: rec.start, end: rec.end };
    const pend = JSON.parse(localStorage.getItem('al1_outbox') || '[]'); pend.push(body); localStorage.setItem('al1_outbox', JSON.stringify(pend));
    flush();
  }
  function flush() {
    const ep = (window.CONFIG || {}).ENDPOINT; if (!ep) return;
    const pend = JSON.parse(localStorage.getItem('al1_outbox') || '[]'); if (!pend.length) return;
    const b = pend[0];
    fetch(ep, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(b) })
      .then(() => { const p = JSON.parse(localStorage.getItem('al1_outbox') || '[]'); p.shift(); localStorage.setItem('al1_outbox', JSON.stringify(p)); if (p.length) flush(); })
      .catch(() => {});
  }

  window.App = { start() { flush(); home(); }, load, report, score, dec };
})();
