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
    const dom = {}; t.domains.forEach(d => dom[d] = { n: 0, ok: 0 });
    const dif = { '易': { n: 0, ok: 0 }, '中': { n: 0, ok: 0 }, '難': { n: 0, ok: 0 } };
    let ok = 0; const wrong = [];
    t.items.forEach((q, k) => {
      const r = rec.ans[k] === q.a; dom[q.d] = dom[q.d] || { n: 0, ok: 0 };
      dom[q.d].n++; dif[q.v].n++; if (r) { ok++; dom[q.d].ok++; dif[q.v].ok++; } else wrong.push(k);
    });
    return { ok, n: t.items.length, pct: Math.round(ok / t.items.length * 100), dom, dif, wrong };
  }
  const level = p => p >= 80 ? ['精熟', 'lv-a'] : p >= 60 ? ['尚可', 'lv-b'] : ['需加強', 'lv-c'];
  const mins = rec => Math.max(1, Math.round((rec.end - rec.start) / 60000));
  const dstr = ts => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const adv = (t, d) => ADVICE[t.subject == '英語' && d == '閱讀理解' ? '閱讀理解_en' : d] || '';

  function reportText(t, rec, s, mode) {
    const L = [`高年級國英數學科能力測驗　${t.title}`, `代號：${rec.code}　日期：${dstr(rec.end)}　作答時間：約 ${mins(rec)} 分鐘`, `得分：${s.pct} 分（答對 ${s.ok}/${s.n} 題）`, '', '各能力表現：'];
    for (const d in s.dom) { const x = s.dom[d], p = Math.round(x.ok / x.n * 100); L.push(`・${d}：${x.ok}/${x.n}（${p}%）${level(p)[0]}`); }
    const weak = Object.keys(s.dom).filter(d => s.dom[d].ok / s.dom[d].n < 0.6);
    if (mode == 'parent') { L.push('', '建議：'); (weak.length ? weak : Object.keys(s.dom).slice(0, 1)).forEach(d => L.push(`・${d}：${adv(t, d)}`)); }
    else if (s.wrong.length) L.push('', '答錯的題目：第 ' + s.wrong.map(k => k + 1).join('、') + ' 題');
    return L.join('\n');
  }

  // ---------- 報告 ----------
  function report(t, rec, mode, opts = {}) {
    const s = score(t, rec);
    const weak = Object.keys(s.dom).filter(d => s.dom[d].ok / s.dom[d].n < 0.6);
    const strong = Object.keys(s.dom).filter(d => s.dom[d].ok / s.dom[d].n >= 0.8);
    document.title = `${rec.code}_${t.title.replace(/\s|　/g, '')}_${dstr(rec.end)}_${mode == 'parent' ? '家長版' : '學生版'}`;
    $('#topinfo').textContent = '';
    const domRows = Object.keys(s.dom).map(d => { const x = s.dom[d], p = Math.round(x.ok / x.n * 100), [lv, c] = level(p);
      return `<tr><td>${d}</td><td>${x.ok}/${x.n}</td><td><div class="bar"><i style="width:${p}%"></i></div></td><td>${p}%</td><td class="${c}">${lv}</td></tr>`; }).join('');
    const difRow = ['易', '中', '難'].filter(v => s.dif[v].n).map(v => `${v}：${s.dif[v].ok}/${s.dif[v].n}`).join('　');
    const wrongList = s.wrong.map(k => { const q = t.items[k], a = rec.ans[k];
      return `<tr><td>${k + 1}</td><td>${q.d}</td><td>${fmt(q.s.length > 80 ? q.s.slice(0, 80) + '…' : q.s)}</td><td>${a == null ? '未答' : 'ABCD'[a]}</td><td>${'ABCD'[q.a]}</td></tr>`; }).join('');
    $('#app').innerHTML = `
      <div class="tabs noprint">
        <button class="btn ${mode == 'student' ? '' : 'sub'}" id="tS">學生版</button>
        <button class="btn ${mode == 'parent' ? '' : 'sub'}" id="tP">家長版</button>
      </div>
      <div class="card rep">
        <h1>${mode == 'parent' ? '學習診斷報告（家長版）' : '我的測驗結果'}</h1>
        <div class="hint">高年級國英數學科能力測驗</div>
        <div class="kv" style="margin-top:10px"><b>範圍科目</b><span>${t.title}</span><b>學生代號</b><span>${esc(rec.code)}</span><b>測驗日期</b><span>${dstr(rec.end)}</span><b>作答時間</b><span>約 ${mins(rec)} 分鐘</span></div>
        <div class="row" style="margin-top:10px;align-items:baseline"><span class="score">${s.pct}</span><span>分　答對 ${s.ok}／${s.n} 題</span></div>
        <div class="hint">難度別答對：${difRow}</div>
      </div>
      <div class="card"><h2>各能力表現</h2>
        <table><tr><th>能力</th><th>答對</th><th style="width:30%">表現</th><th>答對率</th><th>等級</th></tr>${domRows}</table>
        <div class="hint" style="margin-top:6px">等級：答對率 80% 以上精熟、60～79% 尚可、未滿 60% 需加強。</div>
      </div>
      ${mode == 'parent' ? `
      <div class="card"><h2>表現說明與建議</h2>
        ${strong.length ? `<p><b>表現穩定：</b>${strong.join('、')}。</p>` : ''}
        ${weak.length ? `<p><b>建議加強：</b>${weak.join('、')}。</p>` + weak.map(d => `<p>・<b>${d}</b>：${adv(t, d)}</p>`).join('') : '<p>各能力都達到尚可以上，請維持每天複習的習慣。</p>'}
        <p class="hint">本測驗依課本範圍出題，結果反映這次作答的表現，可作為複習方向參考。</p>
      </div>` : `
      <div class="card"><h2>${s.wrong.length ? '答錯的題目（訂正看這裡）' : '全部答對，太厲害了！'}</h2>
        ${s.wrong.length ? `<table><tr><th>題</th><th>能力</th><th>題目</th><th>你的答案</th><th>正確答案</th></tr>${wrongList}</table>` : ''}
      </div>`}
      <div class="card noprint"><div class="row">
        <button class="btn" id="copy">一鍵複製文字</button>
        <button class="btn sub" id="print">列印／存成 PDF</button>
        ${opts.back ? '<button class="btn sub" id="back">回清單</button>' : '<button class="btn sub" id="home">回首頁</button>'}
        <span class="hint" id="cmsg"></span></div>
        <div class="hint" style="margin-top:8px">存成 PDF：按「列印／存成 PDF」，印表機選「另存為 PDF」，檔名會自動帶代號、科目和日期。</div>
        ${opts.sent ? `<div class="hint">${opts.sent}</div>` : ''}
      </div>`;
    $('#tS').onclick = () => report(t, rec, 'student', opts);
    $('#tP').onclick = () => report(t, rec, 'parent', opts);
    $('#copy').onclick = () => { const txt = reportText(t, rec, s, mode);
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => $('#cmsg').textContent = '已複製，可以貼到 LINE。')
        .catch(() => { const a = document.createElement('textarea'); a.value = txt; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); $('#cmsg').textContent = '已複製。'; }); };
    $('#print').onclick = () => window.print();
    if (opts.back) $('#back').onclick = opts.back; else $('#home').onclick = () => { document.title = '高年級國英數學科能力測驗'; home(); };
    window.scrollTo(0, 0);
    if (!opts.back && !opts.sentTried) { opts.sentTried = true; }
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
