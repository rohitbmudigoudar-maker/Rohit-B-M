// Private Admin Dashboard Logic & API Connector

let authToken = localStorage.getItem('rohit_portfolio_admin_token') || null;
let currentContacts = [];
let currentViewingContact = null;
let currentPage = 1;
let currentLimit = 10;
let totalPages = 1;

const API_BASE = window.location.protocol === 'file:' ? 'http://localhost:5000' : '';

document.addEventListener('DOMContentLoaded', () => {
  if (typeof lucide !== 'undefined') lucide.createIcons();

  initEventListeners();
  checkAuth();
});

// Toast Helper
function showAdminToast(msg, isError = false) {
  const toast = document.getElementById('adminToast');
  const toastMsg = document.getElementById('adminToastMsg');
  const toastIcon = document.getElementById('adminToastIcon');
  if (!toast || !toastMsg) return;

  toastMsg.textContent = msg;
  toast.classList.remove('hidden', 'border-emerald-500/80', 'border-red-500/80');

  if (isError) {
    toast.classList.add('border-red-500/80');
    if (toastIcon) {
      toastIcon.setAttribute('data-lucide', 'alert-circle');
      toastIcon.classList.remove('text-emerald-400');
      toastIcon.classList.add('text-red-400');
    }
  } else {
    toast.classList.add('border-emerald-500/80');
    if (toastIcon) {
      toastIcon.setAttribute('data-lucide', 'check-circle');
      toastIcon.classList.remove('text-red-400');
      toastIcon.classList.add('text-emerald-400');
    }
  }

  if (typeof lucide !== 'undefined') lucide.createIcons();
  toast.classList.remove('hidden');

  setTimeout(() => {
    toast.classList.add('hidden');
  }, 4000);
}

// Authentication Check
async function checkAuth() {
  const loginView = document.getElementById('loginView');
  const dashboardView = document.getElementById('dashboardView');

  if (!authToken) {
    loginView.classList.remove('hidden');
    dashboardView.classList.add('hidden');
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });

    if (res.ok) {
      loginView.classList.add('hidden');
      dashboardView.classList.remove('hidden');
      fetchContacts();
    } else {
      logout();
    }
  } catch (err) {
    console.error('Auth verification error:', err);
    // Allow offline preview or prompt login
    loginView.classList.remove('hidden');
    dashboardView.classList.add('hidden');
  }
}

function logout() {
  localStorage.removeItem('rohit_portfolio_admin_token');
  authToken = null;
  document.getElementById('loginView').classList.remove('hidden');
  document.getElementById('dashboardView').classList.add('hidden');
  showAdminToast('Logged out successfully');
}

// Event Listeners Initialization
function initEventListeners() {
  // Login Form
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('adminEmail').value.trim();
      const password = document.getElementById('adminPassword').value;
      const alertBox = document.getElementById('loginAlert');
      const loginBtn = document.getElementById('loginBtn');

      loginBtn.disabled = true;
      loginBtn.innerHTML = `<span>Authenticating...</span>`;

      try {
        const res = await fetch(`${API_BASE}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });

        const data = await res.json();

        if (res.ok && data.success) {
          authToken = data.token;
          localStorage.setItem('rohit_portfolio_admin_token', authToken);
          showAdminToast('Welcome back, Admin!');
          checkAuth();
        } else {
          alertBox.classList.remove('hidden', 'bg-emerald-500/10', 'text-emerald-300', 'border-emerald-500/30');
          alertBox.classList.add('bg-red-500/10', 'text-red-300', 'border-red-500/30');
          alertBox.innerHTML = `❌ ${data.message || 'Invalid credentials'}`;
        }
      } catch (err) {
        alertBox.classList.remove('hidden');
        alertBox.classList.add('bg-red-500/10', 'text-red-300', 'border-red-500/30');
        alertBox.innerHTML = `⚠️ Cannot reach backend server at ${API_BASE}. Ensure Node server is running on port 5000.`;
      } finally {
        loginBtn.disabled = false;
        loginBtn.innerHTML = `<span>Authenticate & Access</span><i data-lucide="arrow-right" class="w-4 h-4"></i>`;
        if (typeof lucide !== 'undefined') lucide.createIcons();
      }
    });
  }

  // Logout Button
  document.getElementById('logoutBtn')?.addEventListener('click', logout);

  // Refresh Button
  document.getElementById('refreshBtn')?.addEventListener('click', () => {
    const icon = document.getElementById('refreshIcon');
    if (icon) icon.classList.add('animate-spin');
    fetchContacts().finally(() => {
      if (icon) icon.classList.remove('animate-spin');
    });
  });

  // Search and Filter triggers
  let searchTimeout = null;
  document.getElementById('searchInput')?.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      currentPage = 1;
      fetchContacts();
    }, 350);
  });

  document.getElementById('statusFilter')?.addEventListener('change', () => {
    currentPage = 1;
    fetchContacts();
  });

  document.getElementById('sortFilter')?.addEventListener('change', () => {
    currentPage = 1;
    fetchContacts();
  });

  // Pagination buttons
  document.getElementById('prevPageBtn')?.addEventListener('click', () => {
    if (currentPage > 1) {
      currentPage--;
      fetchContacts();
    }
  });

  document.getElementById('nextPageBtn')?.addEventListener('click', () => {
    if (currentPage < totalPages) {
      currentPage++;
      fetchContacts();
    }
  });

  // Export CSV button
  document.getElementById('exportCsvBtn')?.addEventListener('click', () => {
    const search = document.getElementById('searchInput').value.trim();
    const status = document.getElementById('statusFilter').value;
    const url = `${API_BASE}/api/admin/contacts/export/csv?search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}`;
    
    // Fetch with Auth header and download blob
    fetch(url, {
      headers: { Authorization: `Bearer ${authToken}` }
    })
      .then((res) => {
        if (!res.ok) throw new Error('CSV Export failed');
        return res.blob();
      })
      .then((blob) => {
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `rohit-portfolio-contacts-${Date.now()}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        showAdminToast('CSV downloaded successfully!');
      })
      .catch((err) => {
        showAdminToast('Failed to export CSV: ' + err.message, true);
      });
  });

  // Details Modal Close & Action handlers
  document.getElementById('closeModalBtn')?.addEventListener('click', closeDetailsModal);

  document.getElementById('saveChangesBtn')?.addEventListener('click', async () => {
    if (!currentViewingContact) return;

    const newStatus = document.getElementById('updateStatusSelect').value;
    const newNotes = document.getElementById('adminNotesInput').value.trim();

    try {
      const res = await fetch(`${API_BASE}/api/admin/contacts/${currentViewingContact._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ status: newStatus, adminNotes: newNotes })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showAdminToast('Submission updated successfully in MongoDB!');
        closeDetailsModal();
        fetchContacts();
      } else {
        showAdminToast(data.message || 'Update failed', true);
      }
    } catch (err) {
      showAdminToast('Failed to update: ' + err.message, true);
    }
  });

  document.getElementById('deleteContactBtn')?.addEventListener('click', async () => {
    if (!currentViewingContact) return;
    const confirmDelete = confirm(`Are you sure you want to permanently delete submission from "${currentViewingContact.fullName}"? This action cannot be undone.`);
    if (!confirmDelete) return;

    try {
      const res = await fetch(`${API_BASE}/api/admin/contacts/${currentViewingContact._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showAdminToast('Submission deleted permanently!');
        closeDetailsModal();
        fetchContacts();
      } else {
        showAdminToast(data.message || 'Delete failed', true);
      }
    } catch (err) {
      showAdminToast('Delete failed: ' + err.message, true);
    }
  });
}

// Fetch Contacts with Filters & Stats
async function fetchContacts() {
  const tableBody = document.getElementById('contactsTableBody');
  const search = document.getElementById('searchInput')?.value.trim() || '';
  const status = document.getElementById('statusFilter')?.value || 'All';
  const sort = document.getElementById('sortFilter')?.value || 'newest';

  // Render Loading Skeleton
  tableBody.innerHTML = `
    <tr>
      <td colspan="5" class="py-12 text-center text-slate-400">
        <div class="inline-flex items-center gap-2">
          <i data-lucide="loader-2" class="w-5 h-5 animate-spin text-emerald-400"></i>
          <span>Querying MongoDB database...</span>
        </div>
      </td>
    </tr>
  `;
  if (typeof lucide !== 'undefined') lucide.createIcons();

  try {
    const queryParams = new URLSearchParams({
      page: currentPage,
      limit: currentLimit,
      search,
      status,
      sort
    });

    const res = await fetch(`${API_BASE}/api/admin/contacts?${queryParams.toString()}`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });

    if (res.status === 401) {
      logout();
      return;
    }

    const json = await res.json();

    if (res.ok && json.success) {
      currentContacts = json.data;
      totalPages = json.pagination.totalPages;
      currentPage = json.pagination.page;

      updateStats(json.stats);
      updatePagination(json.pagination);
      renderTableRows(currentContacts);
    } else {
      tableBody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-red-400">Error: ${json.message || 'Failed to fetch contacts'}</td></tr>`;
    }
  } catch (err) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="5" class="py-10 text-center text-amber-400">
          <div class="space-y-1">
            <p class="font-semibold">⚠️ Cannot connect to Backend Server</p>
            <p class="text-xs text-slate-400">Make sure the backend is active at ${API_BASE || 'http://localhost:5000'}</p>
          </div>
        </td>
      </tr>
    `;
  }
}

// Update Top Statistics Cards
function updateStats(stats) {
  if (!stats) return;
  document.getElementById('statTotal').textContent = stats.total || 0;
  document.getElementById('statNew').textContent = stats.new || 0;
  document.getElementById('statRead').textContent = stats.read || 0;
  document.getElementById('statInProgress').textContent = stats.inProgress || 0;
  document.getElementById('statReplied').textContent = stats.replied || 0;
  document.getElementById('statClosed').textContent = stats.closed || 0;
}

// Helper to return status badge HTML
function getStatusBadge(status) {
  const styles = {
    'New': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    'Read': 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
    'In Progress': 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    'Replied': 'bg-teal-500/10 text-teal-400 border-teal-500/30',
    'Closed': 'bg-slate-500/10 text-slate-400 border-slate-500/30'
  };
  const cls = styles[status] || styles['New'];
  return `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-mono border ${cls}">${status}</span>`;
}

// Render Table Rows
function renderTableRows(contacts) {
  const tableBody = document.getElementById('contactsTableBody');

  if (!contacts || contacts.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="5" class="py-12 text-center text-slate-500">
          <i data-lucide="inbox" class="w-8 h-8 mx-auto text-slate-600 mb-2"></i>
          <p class="text-sm">No contact submissions found in database.</p>
        </td>
      </tr>
    `;
    if (typeof lucide !== 'undefined') lucide.createIcons();
    return;
  }

  tableBody.innerHTML = contacts.map((c) => {
    const formattedDate = new Date(c.createdAt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    return `
      <tr class="hover:bg-slate-800/40 transition-colors group cursor-pointer" onclick="openDetailsModal('${c._id}')">
        <td class="py-3 px-4 whitespace-nowrap">
          ${getStatusBadge(c.status)}
        </td>
        <td class="py-3 px-4">
          <div class="font-semibold text-white group-hover:text-emerald-400 transition-colors">${escapeHtml(c.fullName)}</div>
          <div class="text-xs text-slate-400 font-mono">${escapeHtml(c.email)} &bull; ${escapeHtml(c.phone)}</div>
        </td>
        <td class="py-3 px-4 max-w-xs truncate text-slate-300">
          ${escapeHtml(c.subject)}
        </td>
        <td class="py-3 px-4 hidden md:table-cell text-xs font-mono text-slate-400 whitespace-nowrap">
          ${formattedDate}
        </td>
        <td class="py-3 px-4 text-right whitespace-nowrap" onclick="event.stopPropagation()">
          <button onclick="openDetailsModal('${c._id}')" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-700 transition-colors">
            View
          </button>
        </td>
      </tr>
    `;
  }).join('');

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// Update Pagination Bar
function updatePagination(pagination) {
  const info = document.getElementById('paginationInfo');
  const prevBtn = document.getElementById('prevPageBtn');
  const nextBtn = document.getElementById('nextPageBtn');
  const curSpan = document.getElementById('currentPageSpan');

  if (info) {
    const start = (pagination.page - 1) * pagination.limit + 1;
    const end = Math.min(pagination.page * pagination.limit, pagination.totalContacts);
    info.textContent = pagination.totalContacts > 0
      ? `Showing ${start}-${end} of ${pagination.totalContacts} submissions`
      : `Showing 0 submissions`;
  }

  if (curSpan) curSpan.textContent = `${pagination.page} / ${pagination.totalPages}`;
  if (prevBtn) prevBtn.disabled = pagination.page <= 1;
  if (nextBtn) nextBtn.disabled = pagination.page >= pagination.totalPages;
}

// Open Details Modal
async function openDetailsModal(id) {
  const modal = document.getElementById('detailsModal');
  currentViewingContact = currentContacts.find((c) => c._id === id);

  try {
    const res = await fetch(`${API_BASE}/api/admin/contacts/${id}`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    if (res.ok) {
      const data = await res.json();
      currentViewingContact = data.data;
    }
  } catch (err) {
    console.warn('Failed to fetch full record, using local item', err);
  }

  if (!currentViewingContact) return;

  document.getElementById('modalId').textContent = `ID: ${currentViewingContact._id}`;
  document.getElementById('modalName').textContent = currentViewingContact.fullName;
  document.getElementById('modalStatusBadge').innerHTML = getStatusBadge(currentViewingContact.status);

  const emailEl = document.getElementById('modalEmail');
  emailEl.textContent = currentViewingContact.email;
  emailEl.href = `mailto:${currentViewingContact.email}`;

  const phoneEl = document.getElementById('modalPhone');
  phoneEl.textContent = currentViewingContact.phone;
  phoneEl.href = `tel:${currentViewingContact.phone}`;

  document.getElementById('modalDate').textContent = new Date(currentViewingContact.createdAt).toLocaleString();
  document.getElementById('modalSubject').textContent = currentViewingContact.subject;
  document.getElementById('modalMessage').textContent = currentViewingContact.message;

  // Communication buttons
  document.getElementById('replyEmailBtn').href = `mailto:${currentViewingContact.email}?subject=${encodeURIComponent('Re: ' + currentViewingContact.subject)}`;
  document.getElementById('callPhoneBtn').href = `tel:${currentViewingContact.phone}`;

  // Form controls
  document.getElementById('updateStatusSelect').value = currentViewingContact.status;
  document.getElementById('adminNotesInput').value = currentViewingContact.adminNotes || '';

  modal.classList.remove('hidden');
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function closeDetailsModal() {
  document.getElementById('detailsModal')?.classList.add('hidden');
  currentViewingContact = null;
}

// HTML Escaper for XSS safety
function escapeHtml(text) {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
