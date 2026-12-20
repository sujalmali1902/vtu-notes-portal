const API_URL = '/api/materials';

// DOM Elements
const browseTabBtn = document.getElementById('browseTabBtn');
const uploadTabBtn = document.getElementById('uploadTabBtn');
const browseSection = document.getElementById('browseSection');
const uploadSection = document.getElementById('uploadSection');
const cancelUploadBtn = document.getElementById('cancelUploadBtn');
const uploadForm = document.getElementById('uploadForm');
const submitBtn = document.getElementById('submitBtn');
const fileInput = document.getElementById('fileInput');
const fileNameDisplay = document.getElementById('fileNameDisplay');
const materialsGrid = document.getElementById('materialsGrid');
const emptyState = document.getElementById('emptyState');
const resultsCount = document.getElementById('resultsCount');

const searchInput = document.getElementById('searchInput');
const filterBranch = document.getElementById('filterBranch');
const filterSem = document.getElementById('filterSem');
const filterType = document.getElementById('filterType');

let cachedMaterials = [];

// Tab Switching
function showBrowse() {
  browseSection.classList.remove('hidden');
  uploadSection.classList.add('hidden');
  browseTabBtn.classList.add('active');
  fetchMaterials();
}

function showUpload() {
  uploadSection.classList.remove('hidden');
  browseSection.classList.add('hidden');
  browseTabBtn.classList.remove('active');
}

browseTabBtn.addEventListener('click', showBrowse);
uploadTabBtn.addEventListener('click', showUpload);
cancelUploadBtn.addEventListener('click', showBrowse);

// File input preview text
fileInput.addEventListener('change', () => {
  if (fileInput.files.length > 0) {
    const f = fileInput.files[0];
    fileNameDisplay.textContent = `Selected: ${f.name} (${formatBytes(f.size)})`;
  } else {
    fileNameDisplay.textContent = 'Click to choose a file or drag and drop here';
  }
});

// Upload Form Submit (sends to backend)
uploadForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const file = fileInput.files[0];
  if (!file) return showToast('Please select a file to upload.');

  const formData = new FormData();
  formData.append('title', document.getElementById('subjectTitle').value.trim());
  formData.append('code', document.getElementById('subjectCode').value.trim());
  formData.append('branch', document.getElementById('branch').value);
  formData.append('semester', document.getElementById('semester').value);
  formData.append('type', document.getElementById('materialType').value);
  formData.append('scheme', document.getElementById('scheme').value);
  formData.append('file', file);

  submitBtn.disabled = true;
  submitBtn.textContent = 'Uploading...';

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      body: formData
    });

    if (!res.ok) throw new Error('Upload failed');

    uploadForm.reset();
    fileNameDisplay.textContent = 'Click to choose a file or drag and drop here';
    showToast('Study material uploaded and shared!');
    showBrowse();
  } catch (err) {
    showToast('Error uploading file. Is the server running?');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Upload & Save';
  }
});

// Fetch all materials from backend
async function fetchMaterials() {
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error('Failed to load');
    cachedMaterials = await res.json();
    applyFilters();
  } catch (err) {
    resultsCount.textContent = 'Could not connect to server. Run "npm start" in terminal.';
    materialsGrid.innerHTML = '';
  }
}

// Filter client-side from fetched server list
function applyFilters() {
  const query = searchInput.value.toLowerCase().trim();
  const branch = filterBranch.value;
  const sem = filterSem.value;
  const type = filterType.value;

  const filtered = cachedMaterials.filter((item) => {
    const matchQuery =
      !query ||
      item.title.toLowerCase().includes(query) ||
      item.code.toLowerCase().includes(query);
    const matchBranch = branch === 'ALL' || item.branch === branch;
    const matchSem = sem === 'ALL' || item.semester === sem;
    const matchType = type === 'ALL' || item.type === type;
    return matchQuery && matchBranch && matchSem && matchType;
  });

  renderGrid(filtered);
}

function renderGrid(items) {
  materialsGrid.innerHTML = '';
  resultsCount.textContent = `${items.length} material${items.length === 1 ? '' : 's'} available`;

  if (items.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');

  items.forEach((item) => {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <div>
        <div class="card-tags">
          <span class="tag">${escapeHTML(item.branch)}</span>
          <span class="tag">Sem ${escapeHTML(item.semester)}</span>
          <span class="tag gray">${escapeHTML(item.type)}</span>
          <span class="tag gray">${escapeHTML(item.scheme)}</span>
        </div>
        <h3>${escapeHTML(item.title)}</h3>
        <div class="code">${escapeHTML(item.code)} • ${escapeHTML(item.fileName)}</div>
      </div>
      <div>
        <div class="card-meta">
          <span>Size: ${formatBytes(item.fileSize)}</span>
          <span>Added: ${escapeHTML(item.uploadedAt)}</span>
        </div>
        <div class="card-actions">
          <a class="pill-btn primary" style="text-align:center;text-decoration:none;" href="${item.fileUrl}" download="${escapeHTML(item.fileName)}">Download</a>
          <button class="pill-btn danger" onclick="deleteMaterial('${item.id}')">Delete</button>
        </div>
      </div>
    `;
    materialsGrid.appendChild(card);
  });
}

// Delete File from backend
window.deleteMaterial = async function (id) {
  if (!confirm('Are you sure you want to delete this material for everyone?')) return;
  try {
    const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Delete failed');
    showToast('Material deleted.');
    fetchMaterials();
  } catch {
    showToast('Error deleting material.');
  }
};

// Live Filter Listeners
[searchInput, filterBranch, filterSem, filterType].forEach((el) => {
  el.addEventListener('input', applyFilters);
  el.addEventListener('change', applyFilters);
});

// Utilities
function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 3000);
}

// Start App
fetchMaterials();