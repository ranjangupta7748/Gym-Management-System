/**
 * FITZONE Standalone Admin Dashboard Controller (frontend/js/app.js)
 */
(() => {
  let currentView = 'dashboard';
  let cachedPlans = [];
  let cachedTrainers = [];
  let cachedMembers = [];

  const el = (id) => document.getElementById(id);

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function statusClass(status) {
    if (status === 'Active' || status === 'Completed') return 'status-active';
    if (status === 'Expired' || status === 'Refunded') return 'status-expired';
    return 'status-frozen';
  }

  function openModal(title, htmlContent) {
    el('modal-title').textContent = title;
    el('modal-body').innerHTML = htmlContent;
    el('modal-overlay').classList.remove('hidden');
  }

  function closeModal() {
    el('modal-overlay').classList.add('hidden');
    el('modal-body').innerHTML = '';
  }

  el('modal-close').addEventListener('click', closeModal);

  el('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = el('login-error');
    errEl.classList.add('hidden');
    try {
      const res = await FitZoneAPI.login(el('login-username').value.trim(), el('login-password').value);
      FitZoneAPI.setToken(res.token);
      el('admin-name').textContent = res.admin.full_name;
      el('admin-role').textContent = res.admin.role;
      el('login-view').classList.add('hidden');
      el('app-shell').classList.remove('hidden');
      await loadView('dashboard');
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });

  el('logout-btn').addEventListener('click', () => {
    FitZoneAPI.setToken(null);
    el('app-shell').classList.add('hidden');
    el('login-view').classList.remove('hidden');
  });

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-item').forEach((n) => n.classList.remove('active'));
      btn.classList.add('active');
      loadView(btn.dataset.view);
    });
  });

  el('topbar-primary-btn').addEventListener('click', () => {
    if (currentView === 'trainers') showAddTrainerModal();
    else if (currentView === 'plans') showRenewModal();
    else if (currentView === 'payments') showPaymentModal();
    else showAddMemberModal();
  });

  async function loadView(view) {
    currentView = view;
    const labels = {
      dashboard: ['Overview', 'Add Member'],
      members: ['Members Directory', 'Add Member'],
      trainers: ['Trainers Roster', 'Add Trainer'],
      plans: ['Plans & Renewal', 'Renew Membership'],
      payments: ['Payments Ledger', 'Record Payment'],
      attendance: ['Daily Attendance', 'Add Member'],
      reports: ['Reports & DBMS Analytics', 'Add Member'],
    };
    const [title, cta] = labels[view] || ['Overview', 'Add Member'];
    el('topbar-section').textContent = title;
    el('topbar-primary-btn').textContent = cta;

    const main = el('main-content');
    main.innerHTML = '<div class="surface muted">Loading data from MySQL...</div>';

    try {
      if (view === 'dashboard') await renderDashboard(main);
      else if (view === 'members') await renderMembers(main);
      else if (view === 'trainers') await renderTrainers(main);
      else if (view === 'plans') await renderPlans(main);
      else if (view === 'payments') await renderPayments(main);
      else if (view === 'attendance') await renderAttendance(main);
      else if (view === 'reports') await renderReports(main);
    } catch (err) {
      main.innerHTML = `<div class="surface form-error">${escapeHtml(err.message)}</div>`;
    }
  }

  async function renderDashboard(container) {
    const data = await FitZoneAPI.getDashboard();
    const k = data.kpis || {};
    container.innerHTML = `
      <div class="kpi-grid">
        <div class="surface">
          <div class="kpi-label">Total Members</div>
          <div class="kpi-value mono">${escapeHtml(k.total_members ?? 0)}</div>
          <div class="kpi-sub">Registered profiles</div>
        </div>
        <div class="surface">
          <div class="kpi-label">Active Members</div>
          <div class="kpi-value mono">${escapeHtml(k.active_members ?? 0)}</div>
          <div class="kpi-sub">${escapeHtml(k.expiring_soon ?? 0)} expiring in 7 days</div>
        </div>
        <div class="surface">
          <div class="kpi-label">Active Trainers</div>
          <div class="kpi-value mono">${escapeHtml(k.active_trainers ?? 0)}</div>
          <div class="kpi-sub">Certified coaching staff</div>
        </div>
        <div class="surface">
          <div class="kpi-label">Monthly Revenue</div>
          <div class="kpi-value mono">$${Number(k.monthly_revenue || 0).toFixed(2)}</div>
          <div class="kpi-sub">${escapeHtml(k.today_checkins ?? 0)} check-ins today</div>
        </div>
      </div>

      <div class="split-2">
        <div class="surface">
          <h3>Expiring Soon (View: vw_active_members_directory)</h3>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Code</th><th>Member</th><th>Plan</th><th>Expiry</th><th class="text-right">Days Left</th></tr></thead>
              <tbody>
                ${(data.expiring_soon || []).map((m) => `
                  <tr>
                    <td class="mono">${escapeHtml(m.member_code)}</td>
                    <td>${escapeHtml(m.full_name)}</td>
                    <td>${escapeHtml(m.plan_name)}</td>
                    <td class="mono">${escapeHtml(m.expiry_date)}</td>
                    <td class="text-right mono">${escapeHtml(m.days_remaining)}d</td>
                  </tr>
                `).join('') || '<tr><td colspan="5" class="muted">No memberships expiring in 14 days.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
        <div class="surface">
          <h3>Trigger Audit Trail</h3>
          <div class="stack-md">
            ${(data.audit_trail || []).map((a) => `
              <div>
                <div><strong>${escapeHtml(a.table_name)}</strong> · ${escapeHtml(a.action_type)}</div>
                <div class="muted">${escapeHtml(a.summary)}</div>
              </div>
            `).join('') || '<div class="muted">No trigger events recorded yet.</div>'}
          </div>
        </div>
      </div>
    `;
  }

  async function renderMembers(container) {
    const [{ members }, { plans }, { trainers }] = await Promise.all([
      FitZoneAPI.getMembers(),
      FitZoneAPI.getPlans(),
      FitZoneAPI.getTrainers(),
    ]);
    cachedMembers = members;
    cachedPlans = plans;
    cachedTrainers = trainers;

    container.innerHTML = `
      <div class="surface">
        <div class="toolbar">
          <input id="member-search" type="search" placeholder="Search name, code, email, phone..." style="min-width: 280px" />
          <select id="member-status-filter">
            <option value="all">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Expired">Expired</option>
            <option value="Frozen">Frozen</option>
          </select>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Code</th><th>Member</th><th>Plan</th><th>Trainer</th><th>Expiry</th><th>Status</th><th class="text-right">Actions</th></tr>
            </thead>
            <tbody id="members-tbody"></tbody>
          </table>
        </div>
      </div>
    `;

    const paintRows = (rows) => {
      el('members-tbody').innerHTML = rows.map((m) => `
        <tr>
          <td class="mono">${escapeHtml(m.member_code)}</td>
          <td><div>${escapeHtml(m.full_name)}</div><div class="muted">${escapeHtml(m.email)}</div></td>
          <td>${escapeHtml(m.plan_name)}</td>
          <td>${escapeHtml(m.trainer_name)}</td>
          <td class="mono">${escapeHtml(m.expiry_date)}</td>
          <td class="${statusClass(m.status)}">${escapeHtml(m.status)}</td>
          <td class="text-right">
            <button class="btn btn-danger btn-sm" data-del-member="${escapeHtml(m.member_id)}">Delete</button>
          </td>
        </tr>
      `).join('') || '<tr><td colspan="7" class="muted">No members match the search criteria.</td></tr>';

      el('members-tbody').querySelectorAll('[data-del-member]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          await FitZoneAPI.deleteMember(btn.dataset.delMember);
          loadView('members');
        });
      });
    };

    paintRows(members);

    const refreshSearch = async () => {
      const q = el('member-search').value;
      const st = el('member-status-filter').value;
      const res = await FitZoneAPI.getMembers(q, st);
      paintRows(res.members || []);
    };
    el('member-search').addEventListener('input', refreshSearch);
    el('member-status-filter').addEventListener('change', refreshSearch);
  }

  async function renderTrainers(container) {
    const { trainers } = await FitZoneAPI.getTrainers();
    cachedTrainers = trainers;
    container.innerHTML = `
      <div class="surface table-wrap">
        <table>
          <thead><tr><th>Coach</th><th>Specialty</th><th>Cert</th><th>Clients</th><th class="text-right">Salary</th><th>Status</th><th class="text-right">Action</th></tr></thead>
          <tbody>
            ${trainers.map((t) => `
              <tr>
                <td><div>${escapeHtml(t.full_name)}</div><div class="muted">${escapeHtml(t.email)}</div></td>
                <td>${escapeHtml(t.specialty)}</td>
                <td>${escapeHtml(t.certification)}</td>
                <td class="mono">${escapeHtml(t.active_clients)}</td>
                <td class="text-right mono">$${Number(t.monthly_salary).toFixed(2)}</td>
                <td class="${statusClass(t.status)}">${escapeHtml(t.status)}</td>
                <td class="text-right"><button class="btn btn-danger btn-sm" data-del-tr="${escapeHtml(t.trainer_id)}">Remove</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    container.querySelectorAll('[data-del-tr]').forEach((b) => {
      b.addEventListener('click', async () => {
        await FitZoneAPI.deleteTrainer(b.dataset.delTr);
        loadView('trainers');
      });
    });
  }

  async function renderPlans(container) {
    const [{ plans }, { members }] = await Promise.all([FitZoneAPI.getPlans(), FitZoneAPI.getMembers()]);
    cachedPlans = plans;
    cachedMembers = members;
    container.innerHTML = `
      <div class="kpi-grid">
        ${plans.map((p) => `
          <div class="surface">
            <div class="kpi-label">${escapeHtml(p.duration_days)} Days</div>
            <div class="kpi-value mono">$${Number(p.price).toFixed(0)}</div>
            <h3>${escapeHtml(p.plan_name)}</h3>
            <p class="muted">${escapeHtml(p.description)}</p>
            <div class="kpi-sub mono">${escapeHtml(p.active_subscribers)} active · $${Number(p.total_revenue).toFixed(0)} total</div>
          </div>
        `).join('')}
      </div>
    `;
  }

  async function renderPayments(container) {
    const { payments } = await FitZoneAPI.getPayments();
    container.innerHTML = `
      <div class="surface table-wrap">
        <table>
          <thead><tr><th>Invoice</th><th>Member</th><th>Plan</th><th>Method</th><th>Date</th><th class="text-right">Amount</th><th>Status</th></tr></thead>
          <tbody>
            ${payments.map((p) => `
              <tr>
                <td class="mono">${escapeHtml(p.invoice_no)}</td>
                <td>${escapeHtml(p.member_name)} (${escapeHtml(p.member_code)})</td>
                <td>${escapeHtml(p.plan_name)}</td>
                <td>${escapeHtml(p.payment_method)}</td>
                <td class="mono">${escapeHtml(p.payment_date)}</td>
                <td class="text-right mono">$${Number(p.amount).toFixed(2)}</td>
                <td class="${statusClass(p.payment_status)}">${escapeHtml(p.payment_status)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  async function renderAttendance(container) {
    const today = new Date().toISOString().slice(0, 10);
    const [{ attendance }, { members }] = await Promise.all([
      FitZoneAPI.getAttendance(today),
      FitZoneAPI.getMembers('', 'Active'),
    ]);
    container.innerHTML = `
      <div class="surface" style="margin-bottom:20px">
        <form id="checkin-form" class="toolbar" style="margin-bottom:0">
          <select id="checkin-member" required>
            ${members.map((m) => `<option value="${escapeHtml(m.member_id)}">${escapeHtml(m.member_code)} — ${escapeHtml(m.full_name)}</option>`).join('')}
          </select>
          <select id="checkin-zone">
            <option value="Main Floor">Main Floor</option>
            <option value="Free Weights">Free Weights</option>
            <option value="Power Racks">Power Racks</option>
            <option value="HIIT Studio">HIIT Studio</option>
          </select>
          <button type="submit" class="btn btn-primary">Check In / Out</button>
        </form>
      </div>
      <div class="surface table-wrap">
        <table>
          <thead><tr><th>Code</th><th>Member</th><th>Zone</th><th>Check In</th><th>Check Out</th><th class="text-right">Minutes</th></tr></thead>
          <tbody>
            ${attendance.map((a) => `
              <tr>
                <td class="mono">${escapeHtml(a.member_code)}</td>
                <td>${escapeHtml(a.member_name)}</td>
                <td>${escapeHtml(a.workout_zone)}</td>
                <td class="mono">${escapeHtml(a.check_in_time)}</td>
                <td class="mono">${escapeHtml(a.check_out_time || 'In Gym')}</td>
                <td class="text-right mono">${escapeHtml(a.duration_minutes ?? 0)}</td>
              </tr>
            `).join('') || '<tr><td colspan="6" class="muted">No attendance records for today.</td></tr>'}
          </tbody>
        </table>
      </div>
    `;
    el('checkin-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      await FitZoneAPI.markAttendance({
        member_id: Number(el('checkin-member').value),
        workout_zone: el('checkin-zone').value,
      });
      loadView('attendance');
    });
  }

  async function renderReports(container) {
    const r = await FitZoneAPI.getReports();
    container.innerHTML = `
      <div class="split-2">
        <div class="surface">
          <h3>Aggregate Revenue by Method (GROUP BY)</h3>
          <table>
            <thead><tr><th>Method</th><th class="text-right">Invoices</th><th class="text-right">Total</th><th class="text-right">Average</th></tr></thead>
            <tbody>
              ${(r.payment_method_summary || []).map((row) => `
                <tr>
                  <td>${escapeHtml(row.payment_method)}</td>
                  <td class="text-right mono">${escapeHtml(row.tx_count)}</td>
                  <td class="text-right mono">$${Number(row.total_amount).toFixed(2)}</td>
                  <td class="text-right mono">$${Number(row.avg_amount).toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div class="surface">
          <h3>High-Value Members (Nested Subquery &gt; AVG)</h3>
          <table>
            <thead><tr><th>Code</th><th>Member</th><th>Plan</th><th class="text-right">Total Spent</th></tr></thead>
            <tbody>
              ${(r.high_value_members || []).map((m) => `
                <tr>
                  <td class="mono">${escapeHtml(m.member_code)}</td>
                  <td>${escapeHtml(m.full_name)}</td>
                  <td>${escapeHtml(m.plan_name)}</td>
                  <td class="text-right mono">$${Number(m.total_spent).toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  async function showAddMemberModal() {
    if (!cachedPlans.length) cachedPlans = (await FitZoneAPI.getPlans()).plans || [];
    if (!cachedTrainers.length) cachedTrainers = (await FitZoneAPI.getTrainers()).trainers || [];
    openModal('Register New Member', `
      <form id="add-member-form" class="stack-md">
        <div class="field"><label>Full Name</label><input name="full_name" required /></div>
        <div class="field"><label>Email</label><input name="email" type="email" required /></div>
        <div class="field"><label>Phone</label><input name="phone" required /></div>
        <div class="field"><label>Age</label><input name="age" type="number" min="14" max="100" value="25" required /></div>
        <div class="field"><label>Gender</label><select name="gender"><option>Male</option><option>Female</option><option>Non-Binary</option></select></div>
        <div class="field"><label>Plan</label><select name="plan_id">${cachedPlans.map((p) => `<option value="${escapeHtml(p.plan_id)}">${escapeHtml(p.plan_name)} ($${escapeHtml(p.price)})</option>`).join('')}</select></div>
        <div class="field"><label>Trainer</label><select name="trainer_id"><option value="">Unassigned</option>${cachedTrainers.map((t) => `<option value="${escapeHtml(t.trainer_id)}">${escapeHtml(t.full_name)}</option>`).join('')}</select></div>
        <div class="field"><label>Payment Method</label><select name="payment_method"><option>Card</option><option>UPI</option><option>Cash</option><option>Bank Transfer</option></select></div>
        <button type="submit" class="btn btn-primary btn-full">Enroll Member</button>
      </form>
    `);
    el('add-member-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      await FitZoneAPI.createMember(Object.fromEntries(fd.entries()));
      closeModal();
      loadView('members');
    });
  }

  function showAddTrainerModal() {
    openModal('Add Trainer', `
      <form id="add-trainer-form" class="stack-md">
        <div class="field"><label>Full Name</label><input name="full_name" required /></div>
        <div class="field"><label>Email</label><input name="email" type="email" required /></div>
        <div class="field"><label>Phone</label><input name="phone" required /></div>
        <div class="field"><label>Specialty</label><input name="specialty" required /></div>
        <div class="field"><label>Certification</label><input name="certification" required /></div>
        <div class="field"><label>Monthly Salary</label><input name="monthly_salary" type="number" min="0" value="4000" required /></div>
        <button type="submit" class="btn btn-primary btn-full">Save Trainer</button>
      </form>
    `);
    el('add-trainer-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      await FitZoneAPI.createTrainer(Object.fromEntries(new FormData(e.target).entries()));
      closeModal();
      loadView('trainers');
    });
  }

  async function showRenewModal() {
    if (!cachedMembers.length) cachedMembers = (await FitZoneAPI.getMembers()).members || [];
    if (!cachedPlans.length) cachedPlans = (await FitZoneAPI.getPlans()).plans || [];
    openModal('Renew Membership (Stored Procedure)', `
      <form id="renew-form" class="stack-md">
        <div class="field"><label>Member</label><select name="member_id">${cachedMembers.map((m) => `<option value="${escapeHtml(m.member_id)}">${escapeHtml(m.member_code)} — ${escapeHtml(m.full_name)}</option>`).join('')}</select></div>
        <div class="field"><label>Plan</label><select name="plan_id">${cachedPlans.map((p) => `<option value="${escapeHtml(p.plan_id)}">${escapeHtml(p.plan_name)} ($${escapeHtml(p.price)})</option>`).join('')}</select></div>
        <div class="field"><label>Payment Method</label><select name="payment_method"><option>Card</option><option>UPI</option><option>Cash</option><option>Bank Transfer</option></select></div>
        <button type="submit" class="btn btn-primary btn-full">Process Renewal</button>
      </form>
    `);
    el('renew-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      await FitZoneAPI.renewPlan(Object.fromEntries(new FormData(e.target).entries()));
      closeModal();
      loadView('plans');
    });
  }

  async function showPaymentModal() {
    await showRenewModal();
  }
})();
