// ADC R&D Hub – Simple System using localStorage + Simple Auth
(function(){
  const storeKey = 'adc_rnd_hub_store_v1';
  const sessionKey = 'adc_rnd_hub_current_user';
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  // ---------------- Auth Utilities ----------------
  async function sha256Hex(str){
    const enc = new TextEncoder();
    const buf = await crypto.subtle.digest('SHA-256', enc.encode(str));
    return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join('');
  }
  function randomSalt(len=16){
    const a = new Uint8Array(len); crypto.getRandomValues(a);
    return Array.from(a).map(b=>b.toString(16).padStart(2,'0')).join('');
  }
  async function hashPassword(password, salt){ return sha256Hex(salt + ':' + password); }

  function getCurrentUser(){
    const id = Number(localStorage.getItem(sessionKey));
    if(!id) return null;
    return db.users.find(u=>u.id===id) || null;
  }
  function setCurrentUser(user){
    if(user) localStorage.setItem(sessionKey, String(user.id)); else localStorage.removeItem(sessionKey);
    renderAuthControls();
    renderAll();
  }

  // ---------------- Data Store ----------------
  const defaultData = {
    users: [
      // Default demo accounts – passwords set on first load
      { id: 1, username: 'researcher', name: 'Researcher A', role: 'RESEARCHER' },
      { id: 2, username: 'developer', name: 'Developer B', role: 'DEV' },
      { id: 3, username: 'manager', name: 'Manager C', role: 'MANAGER' }
    ],
    projects: [
      { id: 1, title: 'Smart Agriculture IoT', problem_statement: 'Low yield due to lack of real-time soil data', objectives: 'Prototype soil sensor network', start_date: '2025-10-01', status: 'ACTIVE', created_by: 3 },
      { id: 2, title: 'Digital Skills Analytics', problem_statement: 'Unknown baseline of trainee skills', objectives: 'Create assessment & dashboard', start_date: '2025-11-12', status: 'IDEA', created_by: 3 }
    ],
    sprints: [
      { id: 1, project_id: 1, name: 'Sprint 1', start: '2025-11-01', end: '2025-11-15', goal: 'Sensor reading & posting API' },
      { id: 2, project_id: 1, name: 'Sprint 2', start: '2025-11-16', end: '2025-11-30', goal: 'Dashboard & alerts' }
    ],
    tasks: [
      { id: 1, sprint_id: 1, title: 'Design schema', assignee: 2, status: 'DONE', estimate_points: 2 },
      { id: 2, sprint_id: 1, title: 'Implement API', assignee: 2, status: 'DOING', estimate_points: 3 },
      { id: 3, sprint_id: 2, title: 'UI dashboard', assignee: 1, status: 'TODO', estimate_points: 5 }
    ],
    prototypes: [
      { id: 1, project_id: 1, version: 'v0.1', notes: 'Basic sensor ingest', repo_url: 'https://example.com/repo1', created_at: new Date().toISOString() }
    ],
    tests: [
      { id: 1, prototype_id: 1, test_type: 'UNIT', result: 'PASS', report: 'Sensor parser ok', executed_at: new Date().toISOString() }
    ]
  };

  function load(){
    const raw = localStorage.getItem(storeKey);
    return raw ? JSON.parse(raw) : defaultData;
  }
  function save(data){ localStorage.setItem(storeKey, JSON.stringify(data)); }
  function nextId(arr){ return arr.length ? Math.max(...arr.map(x=>x.id)) + 1 : 1; }

  let db = load();

  // Initialize demo account passwords if missing
  (async function ensureDemoPasswords(){
    let changed = false;
    for(const u of db.users){
      if(!u.passwordHash){
        u.salt = randomSalt();
        let pwd = 'res123';
        if(u.role==='DEV') pwd = 'dev123';
        if(u.role==='MANAGER') pwd = 'admin123';
        u.passwordHash = await hashPassword(pwd, u.salt);
        changed = true;
      }
    }
    if(changed) save(db);
    renderAuthControls();
  })();

  // ---------------- Tabs ----------------
  $$('.tab-btn').forEach(btn => btn.addEventListener('click', () => {
    $$('.tab-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    $$('.tab-panel').forEach(p=>p.classList.remove('active'));
    document.getElementById(tab).classList.add('active');
  }));

  // ---------------- Helpers ----------------
  function setOptions(select, items, map){
    select.innerHTML = '<option value="">All</option>' + items.map(i=>`<option value="${i.id}">${map(i)}</option>`).join('');
  }
  function guardAuth(action){
    const user = getCurrentUser();
    if(!user){ openLoginModal('Please log in to ' + action + '.'); return false; }
    return true;
  }
  function canDelete(){ const u = getCurrentUser(); return u && u.role==='MANAGER'; }

  // ---------------- Renderers ----------------
  function renderAuthControls(){
    const el = $('#authControls');
    const user = getCurrentUser();
    if(!el) return;
    if(!user){
      el.innerHTML = `
        <button class="auth-btn" id="loginBtn">Login</button>
        <button class="auth-btn primary" id="registerBtn">Register</button>
      `;
      $('#loginBtn').onclick = ()=> openLoginModal();
      $('#registerBtn').onclick = ()=> openRegisterModal();
    } else {
      el.innerHTML = `
        <span class="user-chip">${user.name} (${user.role})</span>
        <button class="auth-btn" id="logoutBtn">Logout</button>
      `;
      $('#logoutBtn').onclick = ()=> setCurrentUser(null);
    }
  }

  function renderProjects(){
    const wrap = $('#projectsList');
    wrap.innerHTML = db.projects.map(p=>`
      <div class="card">
        <h3>${p.title}</h3>
        <p>${p.problem_statement}</p>
        <p class="meta">Objectives: ${p.objectives || '-'} | Status: ${p.status}</p>
        <div class="actions">
          <button class="button" data-edit-project="${p.id}">Edit</button>
          <button class="button danger ${canDelete()? '': 'disabled'}" data-del-project="${p.id}">Delete</button>
        </div>
      </div>`).join('');
    wrap.querySelectorAll('[data-edit-project]').forEach(b=>b.onclick=()=>{ if(!guardAuth('edit projects')) return; openProjectModal(db.projects.find(x=>x.id==b.dataset.editProject)); });
    wrap.querySelectorAll('[data-del-project]').forEach(b=>b.onclick=()=>{ if(!canDelete()) return; db.projects = db.projects.filter(x=>x.id!=b.dataset.delProject); save(db); renderAll(); });
    setOptions($('#sprintProjectFilter'), db.projects, p=>p.title);
    setOptions($('#prototypeProjectFilter'), db.projects, p=>p.title);
    setOptions($('#reportProjectSelect'), db.projects, p=>p.title);
  }

  function renderSprints(){
    const pid = Number($('#sprintProjectFilter').value);
    const list = pid ? db.sprints.filter(s=>s.project_id===pid) : db.sprints;
    const wrap = $('#sprintsList');
    wrap.innerHTML = list.map(s=>`
      <div class="card">
        <h3>${s.name}</h3>
        <p class="meta">Project: ${projectName(s.project_id)} | ${s.start} → ${s.end}</p>
        <p>${s.goal}</p>
        <div class="actions">
          <button class="button" data-edit-sprint="${s.id}">Edit</button>
          <button class="button danger ${canDelete()? '': 'disabled'}" data-del-sprint="${s.id}">Delete</button>
        </div>
      </div>`).join('');
    wrap.querySelectorAll('[data-edit-sprint]').forEach(b=>b.onclick=()=>{ if(!guardAuth('edit sprints')) return; openSprintModal(db.sprints.find(x=>x.id==b.dataset.editSprint)); });
    wrap.querySelectorAll('[data-del-sprint]').forEach(b=>b.onclick=()=>{ if(!canDelete()) return; db.sprints = db.sprints.filter(x=>x.id!=b.dataset.delSprint); save(db); renderAll(); });
  }

  function renderTasks(){
    const sid = Number($('#taskSprintFilter').value);
    const list = sid ? db.tasks.filter(t=>t.sprint_id===sid) : db.tasks;
    const wrap = $('#tasksList');
    wrap.innerHTML = list.map(t=>`
      <div class="card">
        <h3>${t.title}</h3>
        <p class="meta">Sprint: ${sprintName(t.sprint_id)} | Assignee: ${userName(t.assignee)} | Status: ${t.status}</p>
        <div class="actions">
          <button class="button" data-edit-task="${t.id}">Edit</button>
          <button class="button danger ${canDelete()? '': 'disabled'}" data-del-task="${t.id}">Delete</button>
        </div>
      </div>`).join('');
    wrap.querySelectorAll('[data-edit-task]').forEach(b=>b.onclick=()=>{ if(!guardAuth('edit tasks')) return; openTaskModal(db.tasks.find(x=>x.id==b.dataset.editTask)); });
    wrap.querySelectorAll('[data-del-task]').forEach(b=>b.onclick=()=>{ if(!canDelete()) return; db.tasks = db.tasks.filter(x=>x.id!=b.dataset.delTask); save(db); renderAll(); });

    const sprintSelect = $('#taskSprintFilter');
    sprintSelect.innerHTML = '<option value="">All</option>' + db.sprints.map(s=>`<option value="${s.id}">${sprintName(s.id)}</option>`).join('');
  }

  function renderPrototypes(){
    const pid = Number($('#prototypeProjectFilter').value);
    const list = pid ? db.prototypes.filter(p=>p.project_id===pid) : db.prototypes;
    const wrap = $('#prototypesList');
    wrap.innerHTML = list.map(p=>`
      <div class="card">
        <h3>Version ${p.version}</h3>
        <p class="meta">Project: ${projectName(p.project_id)} | ${new Date(p.created_at).toLocaleString()}</p>
        <p>${p.notes || ''}</p>
        ${p.repo_url ? `<p><a href="${p.repo_url}" target="_blank">Repository</a></p>` : ''}
        <div class="actions">
          <button class="button" data-edit-prototype="${p.id}">Edit</button>
          <button class="button danger ${canDelete()? '': 'disabled'}" data-del-prototype="${p.id}">Delete</button>
        </div>
      </div>`).join('');
    wrap.querySelectorAll('[data-edit-prototype]').forEach(b=>b.onclick=()=>{ if(!guardAuth('edit prototypes')) return; openPrototypeModal(db.prototypes.find(x=>x.id==b.dataset.editPrototype)); });
    wrap.querySelectorAll('[data-del-prototype]').forEach(b=>b.onclick=()=>{ if(!canDelete()) return; db.prototypes = db.prototypes.filter(x=>x.id!=b.dataset.delPrototype); save(db); renderAll(); });

    const protoSelect = $('#testPrototypeFilter');
    protoSelect.innerHTML = '<option value="">All</option>' + db.prototypes.map(p=>`<option value="${p.id}">${projectName(p.project_id)} – ${p.version}</option>`).join('');
  }

  function renderTests(){
    const pid = Number($('#testPrototypeFilter').value);
    const list = pid ? db.tests.filter(t=>t.prototype_id===pid) : db.tests;
    const wrap = $('#testsList');
    wrap.innerHTML = list.map(t=>`
      <div class="card">
        <h3>${t.test_type} – ${t.result}</h3>
        <p class="meta">Prototype: ${prototypeName(t.prototype_id)} | ${new Date(t.executed_at).toLocaleString()}</p>
        <p>${t.report || ''}</p>
        <div class="actions">
          <button class="button" data-edit-test="${t.id}">Edit</button>
          <button class="button danger ${canDelete()? '': 'disabled'}" data-del-test="${t.id}">Delete</button>
        </div>
      </div>`).join('');
    wrap.querySelectorAll('[data-edit-test]').forEach(b=>b.onclick=()=>{ if(!guardAuth('edit tests')) return; openTestModal(db.tests.find(x=>x.id==b.dataset.editTest)); });
    wrap.querySelectorAll('[data-del-test]').forEach(b=>b.onclick=()=>{ if(!canDelete()) return; db.tests = db.tests.filter(x=>x.id!=b.dataset.delTest); save(db); renderAll(); });
  }

  function renderReport(){
    const select = $('#reportProjectSelect');
    const pid = Number(select.value);
    if(!pid){ $('#reportOutput').innerHTML = '<p>Select a project then click Generate Report.</p>'; return; }
    const p = db.projects.find(x=>x.id===pid);
    const sprints = db.sprints.filter(s=>s.project_id===pid);
    const protos = db.prototypes.filter(pr=>pr.project_id===pid);
    const tests = db.tests.filter(t=> protos.some(pr=>pr.id===t.prototype_id));

    const passRate = (()=>{
      const total = tests.length; if(!total) return 'N/A';
      const pass = tests.filter(t=>t.result==='PASS').length;
      return Math.round((pass/total)*100) + '%';
    })();

    $('#reportOutput').innerHTML = `
      <h3>${p.title}</h3>
      <p><strong>Status:</strong> ${p.status}</p>
      <p><strong>Problem:</strong> ${p.problem_statement}</p>
      <p><strong>Objectives:</strong> ${p.objectives || '-'} </p>
      <h4>Sprints</h4>
      <ul>${sprints.map(s=>`<li>${s.name}: ${s.start} → ${s.end} – ${s.goal}</li>`).join('')}</ul>
      <h4>Prototypes</h4>
      <ul>${protos.map(pr=>`<li>${pr.version} – ${new Date(pr.created_at).toLocaleDateString()}</li>`).join('')}</ul>
      <h4>Recent Tests</h4>
      <ul>${tests.slice(-5).map(t=>`<li>${t.test_type} – ${t.result} – ${new Date(t.executed_at).toLocaleString()}</li>`).join('')}</ul>
      <p><strong>Pass rate:</strong> ${passRate}</p>
    `;
  }

  function renderAll(){
    renderProjects();
    renderSprints();
    renderTasks();
    renderPrototypes();
    renderTests();
  }

  // ---------------- Name helpers ----------------
  function projectName(id){ const p = db.projects.find(x=>x.id===id); return p? p.title: 'Unknown'; }
  function sprintName(id){ const s = db.sprints.find(x=>x.id===id); return s? `${s.name} (${projectName(s.project_id)})`: 'Unknown'; }
  function prototypeName(id){ const p = db.prototypes.find(x=>x.id===id); return p? `${projectName(p.project_id)} – ${p.version}`: 'Unknown'; }
  function userName(id){ const u = db.users.find(x=>x.id===id); return u? u.name: '-'; }

  // ---------------- Modal engine ----------------
  const modal = $('#modal');
  $('#closeModal').onclick = ()=> modal.classList.add('hidden');

  function openModal(title, fields, onSubmit){
    $('#modalTitle').textContent = title;
    const form = $('#modalForm');
    form.innerHTML = fields.map(f=>{
      if(f.type==='row'){
        return `<div class="row">${f.children.map(c=>fieldHtml(c)).join('')}</div>`;
      }
      return fieldHtml(f);
    }).join('') + `
      <div class="actions">
        <button type="button" class="button" id="cancelModal">Cancel</button>
        <button type="submit" class="primary">Save</button>
      </div>`;
    $('#cancelModal').onclick = ()=> modal.classList.add('hidden');
    form.onsubmit = async (e)=>{ e.preventDefault(); const data = getFormData(form); await onSubmit(data); modal.classList.add('hidden'); };
    modal.classList.remove('hidden');
  }
  function fieldHtml(f){
    const value = f.value ?? '';
    const attrs = f.attrs || '';
    const opts = f.options || [];
    const help = f.help ? `<div class="meta">${f.help}</div>` : '';
    if(f.kind==='select'){
      return `<label>${f.label}<select name="${f.name}" ${attrs}>${opts.map(o=>`<option value="${o.value}" ${String(value)===String(o.value)?'selected':''}>${o.label}</option>`).join('')}</select>${help}</label>`;
    }
    if(f.kind==='textarea'){
      return `<label>${f.label}<textarea name="${f.name}" ${attrs}>${value}</textarea>${help}</label>`;
    }
    if(f.kind==='alert'){
      return `<div class="alert">${f.text}</div>`;
    }
    return `<label>${f.label}<input name="${f.name}" value="${value}" ${attrs} />${help}</label>`;
  }
  function getFormData(form){
    const data = {}; Array.from(form.elements).forEach(el=>{ if(el.name){ data[el.name] = el.value; } }); return data;
  }

  // ---------------- Auth Modals ----------------
  function openLoginModal(message){
    openModal('Login', [
      ...(message? [{kind:'alert', text: message}] : []),
      { label: 'Username', name: 'username', attrs: 'required' },
      { label: 'Password', name: 'password', attrs: 'type="password" required' }
    ], async (data)=>{
      const u = db.users.find(x=>x.username===data.username);
      if(!u){ return openLoginModal('User not found.'); }
      const testHash = await hashPassword(data.password, u.salt);
      if(testHash !== u.passwordHash){ return openLoginModal('Incorrect password.'); }
      setCurrentUser(u);
    });
  }

  function openRegisterModal(){
    openModal('Register', [
      { label: 'Full name', name: 'name', attrs: 'required' },
      { label: 'Username', name: 'username', attrs: 'required' },
      { kind:'select', label:'Role', name:'role', value:'RESEARCHER', options:[
        {value:'RESEARCHER', label:'Researcher'}, {value:'DEV', label:'Developer'}, {value:'MANAGER', label:'Manager'}
      ], help:'Use manager code to register as Manager.'},
      { label: 'Manager Code (if Manager)', name: 'manager_code', attrs: '' },
      { label: 'Password', name: 'password', attrs: 'type="password" required minlength="6"' },
      { label: 'Confirm Password', name: 'password2', attrs: 'type="password" required' }
    ], async (data)=>{
      if(db.users.find(x=>x.username===data.username)){
        return openRegisterModal(), openLoginModal('Username already exists.');
      }
      if(data.password !== data.password2){ return openRegisterModal(), openLoginModal('Passwords do not match.'); }
      if(data.role==='MANAGER' && data.manager_code !== 'MANAGER-2025'){
        return openRegisterModal(), openLoginModal('Invalid manager code.');
      }
      const salt = randomSalt();
      const passwordHash = await hashPassword(data.password, salt);
      const u = { id: nextId(db.users), username: data.username, name: data.name, role: data.role, salt, passwordHash };
      db.users.push(u); save(db);
      setCurrentUser(u);
    });
  }

  // ---------------- CRUD Modals (guarded) ----------------
  function openProjectModal(existing){
    if(!guardAuth(existing? 'edit this project': 'create a project')) return;
    openModal(existing? 'Edit Project':'New Project', [
      { label: 'Title', name: 'title', value: existing?.title, attrs: 'required' },
      { kind: 'textarea', label: 'Problem Statement', name: 'problem_statement', value: existing?.problem_statement },
      { kind: 'textarea', label: 'Objectives', name: 'objectives', value: existing?.objectives },
      { label: 'Start Date', name: 'start_date', value: existing?.start_date, attrs: 'type="date"' },
      { kind: 'select', label: 'Status', name: 'status', value: existing?.status || 'IDEA', options: [
        { value: 'IDEA', label: 'Idea' }, { value: 'ACTIVE', label: 'Active' }, { value: 'HOLD', label: 'On Hold' }, { value: 'DONE', label: 'Completed' }
      ]}
    ], async (data)=>{
      const user = getCurrentUser();
      if(existing){ Object.assign(existing, data); }
      else { db.projects.push({ id: nextId(db.projects), created_by: user?.id, ...data }); }
      save(db); renderAll();
    });
  }

  function openSprintModal(existing){
    if(!guardAuth(existing? 'edit this sprint': 'create a sprint')) return;
    openModal(existing? 'Edit Sprint':'New Sprint', [
      { kind:'select', label:'Project', name:'project_id', value: existing?.project_id, options: db.projects.map(p=>({ value:p.id, label:p.title })) },
      { label:'Name', name:'name', value: existing?.name },
      { type:'row', children:[
        { label:'Start', name:'start', value: existing?.start, attrs:'type="date"' },
        { label:'End', name:'end', value: existing?.end, attrs:'type="date"' }
      ]},
      { kind:'textarea', label:'Goal', name:'goal', value: existing?.goal }
    ], async (data)=>{
      data.project_id = Number(data.project_id);
      if(existing){ Object.assign(existing, data); }
      else { db.sprints.push({ id: nextId(db.sprints), ...data }); }
      save(db); renderAll();
    });
  }

  function openTaskModal(existing){
    if(!guardAuth(existing? 'edit this task': 'create a task')) return;
    openModal(existing? 'Edit Task':'New Task', [
      { kind:'select', label:'Sprint', name:'sprint_id', value: existing?.sprint_id, options: db.sprints.map(s=>({ value:s.id, label:sprintName(s.id) })) },
      { label:'Title', name:'title', value: existing?.title },
      { kind:'select', label:'Assignee', name:'assignee', value: existing?.assignee, options: db.users.map(u=>({ value:u.id, label:u.name })) },
      { kind:'select', label:'Status', name:'status', value: existing?.status||'TODO', options:[
        { value:'TODO', label:'To Do' }, { value:'DOING', label:'Doing' }, { value:'DONE', label:'Done' }
      ]},
      { label:'Estimate (points)', name:'estimate_points', value: existing?.estimate_points||1, attrs:'type="number" min="1"' }
    ], async (data)=>{
      data.sprint_id = Number(data.sprint_id); data.assignee = Number(data.assignee); data.estimate_points = Number(data.estimate_points);
      if(existing){ Object.assign(existing, data); }
      else { db.tasks.push({ id: nextId(db.tasks), ...data }); }
      save(db); renderAll();
    });
  }

  function openPrototypeModal(existing){
    if(!guardAuth(existing? 'edit this prototype': 'create a prototype')) return;
    openModal(existing? 'Edit Prototype':'New Prototype', [
      { kind:'select', label:'Project', name:'project_id', value: existing?.project_id, options: db.projects.map(p=>({ value:p.id, label:p.title })) },
      { label:'Version', name:'version', value: existing?.version },
      { kind:'textarea', label:'Notes', name:'notes', value: existing?.notes },
      { label:'Repository URL', name:'repo_url', value: existing?.repo_url }
    ], async (data)=>{
      data.project_id = Number(data.project_id);
      if(existing){ Object.assign(existing, data); }
      else { db.prototypes.push({ id: nextId(db.prototypes), created_at: new Date().toISOString(), ...data }); }
      save(db); renderAll();
    });
  }

  function openTestModal(existing){
    if(!guardAuth(existing? 'edit this test': 'create a test')) return;
    openModal(existing? 'Edit Test':'New Test', [
      { kind:'select', label:'Prototype', name:'prototype_id', value: existing?.prototype_id, options: db.prototypes.map(p=>({ value:p.id, label: prototypeName(p.id) })) },
      { kind:'select', label:'Type', name:'test_type', value: existing?.test_type||'UNIT', options:[
        { value:'UNIT', label:'Unit' }, { value:'INTEGRATION', label:'Integration' }, { value:'SYSTEM', label:'System' }
      ]},
      { kind:'select', label:'Result', name:'result', value: existing?.result||'PASS', options:[
        { value:'PASS', label:'Pass' }, { value:'FAIL', label:'Fail' }, { value:'PARTIAL', label:'Partial' }
      ]},
      { kind:'textarea', label:'Report', name:'report', value: existing?.report }
    ], async (data)=>{
      data.prototype_id = Number(data.prototype_id);
      if(existing){ Object.assign(existing, data); }
      else { db.tests.push({ id: nextId(db.tests), executed_at: new Date().toISOString(), ...data }); }
      save(db); renderAll();
    });
  }

  // ---------------- Bindings ----------------
  $('#addProjectBtn').onclick = ()=> openProjectModal();
  $('#addSprintBtn').onclick = ()=> openSprintModal();
  $('#addTaskBtn').onclick = ()=> openTaskModal();
  $('#addPrototypeBtn').onclick = ()=> openPrototypeModal();
  $('#addTestBtn').onclick = ()=> openTestModal();

  $('#sprintProjectFilter').onchange = renderSprints;
  $('#prototypeProjectFilter').onchange = renderPrototypes;
  $('#testPrototypeFilter').onchange = renderTests;
  $('#generateReportBtn').onclick = renderReport;

  // ---------------- Init ----------------
  function initFilters(){
    setOptions($('#sprintProjectFilter'), db.projects, p=>p.title);
    setOptions($('#prototypeProjectFilter'), db.projects, p=>p.title);
    $('#taskSprintFilter').innerHTML = '<option value="">All</option>' + db.sprints.map(s=>`<option value="${s.id}">${sprintName(s.id)}</option>`).join('');
    setOptions($('#reportProjectSelect'), db.projects, p=>p.title);
  }

  renderAuthControls();
  initFilters();
  renderAll();
})();
