
const LS_KEY = 'learntrack-data-v1';

const defaultData = async () => {
  const res = await fetch('./data.json');
  return res.json();
};

const loadData = async () => {
  const raw = localStorage.getItem(LS_KEY);
  if (raw) {
    try { return JSON.parse(raw); } catch { /* ignore */ }
  }
  const d = await defaultData();
  localStorage.setItem(LS_KEY, JSON.stringify(d));
  return d;
};

const saveData = (data) => {
  localStorage.setItem(LS_KEY, JSON.stringify(data));
};

const statusOptions = ["未开始", "进行中", "完成 ✔"];

const render = (items, query = '', status = '') => {
  const app = document.getElementById('app');
  app.innerHTML = '';

  const filtered = items.filter(it => {
    const hay = (it.time + it.topic + it.book + it.video + it.output + (it.notes||'')).toLowerCase();
    const okSearch = !query || hay.includes(query.toLowerCase());
    const okStatus = !status || it.status === status;
    return okSearch && okStatus;
  });

  // progress
  const completed = filtered.filter(it => it.status === '完成 ✔').length;
  const progressPct = filtered.length ? Math.round(100 * completed / filtered.length) : 0;
  const prog = document.createElement('div');
  prog.className = 'card';
  prog.innerHTML = `
    <div class="label">当前筛选共 ${filtered.length} 项，已完成 ${completed} 项</div>
    <div class="progress"><div style="width:${progressPct}%"></div></div>
    <div class="small">完成度：${progressPct}%</div>
  `;
  app.appendChild(prog);

  filtered.forEach((it, idx) => {
    const card = document.createElement('div');
    card.className = 'card';

    const statusSel = document.createElement('select');
    statusOptions.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s; opt.textContent = s;
      if (s === it.status) opt.selected = true;
      statusSel.appendChild(opt);
    });
    statusSel.addEventListener('change', (e) => {
      it.status = e.target.value;
      saveData(items);
      render(items, document.getElementById('search').value, document.getElementById('statusFilter').value);
    });

    const notesArea = document.createElement('textarea');
    notesArea.placeholder = '笔记/要点...';
    notesArea.value = it.notes || '';
    notesArea.rows = 3;
    notesArea.addEventListener('change', (e) => {
      it.notes = e.target.value;
      saveData(items);
    });

    const delBtn = document.createElement('button');
    delBtn.textContent = '删除';
    delBtn.className = 'secondary';
    delBtn.addEventListener('click', () => {
      if (confirm('确定删除该条目吗？')) {
        const idx = items.indexOf(it);
        items.splice(idx, 1);
        saveData(items);
        render(items, document.getElementById('search').value, document.getElementById('statusFilter').value);
      }
    });

    card.innerHTML = `
      <h3>${it.time} · ${it.topic}</h3>
      <div class="row"><span class="badge">书籍</span><span class="value">${it.book}</span></div>
      <div class="row"><span class="badge">课程</span><span class="value">${it.video}</span></div>
      <div class="row"><span class="badge">输出</span><span class="value">${it.output}</span></div>
      <div class="row"><span class="badge">状态</span></div>
    `;

    card.appendChild(statusSel);
    card.appendChild(notesArea);
    card.appendChild(delBtn);
    app.appendChild(card);
  });
};

(async () => {
  let items = await loadData();
  const search = document.getElementById('search');
  const statusFilter = document.getElementById('statusFilter');
  search.addEventListener('input', () => render(items, search.value, statusFilter.value));
  statusFilter.addEventListener('change', () => render(items, search.value, statusFilter.value));

  document.getElementById('exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(items, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'learntrack-data.json'; a.click();
    URL.revokeObjectURL(url);
  });

  const importFile = document.getElementById('importFile');
  document.getElementById('importBtn').addEventListener('click', () => importFile.click());
  importFile.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const text = await file.text();
    try {
      const data = JSON.parse(text);
      if (!Array.isArray(data)) throw new Error('格式错误');
      items = data;
      saveData(items);
      render(items, search.value, statusFilter.value);
    } catch (err) {
      alert('导入失败：' + err.message);
    }
  });

  document.getElementById('addBtn').addEventListener('click', () => {
    const time = prompt('月份（例如 2026-10）：');
    if (!time) return;
    const topic = prompt('学习主题：') || '';
    const book = prompt('书籍：') || '';
    const video = prompt('课程/视频：') || '';
    const output = prompt('案例复盘/输出：') || '';
    items.push({ time, topic, book, video, output, status: '未开始', notes: '' });
    items.sort((a,b) => a.time.localeCompare(b.time));
    saveData(items);
    render(items, search.value, statusFilter.value);
  });

  render(items, '', '');
})();
