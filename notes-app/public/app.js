const uploadForm = document.getElementById('upload-form');
const noteType = document.getElementById('note-type');
const fileField = document.getElementById('file-field');
const linkField = document.getElementById('link-field');
const noteFile = document.getElementById('note-file');
const noteLink = document.getElementById('note-link');
const notesList = document.getElementById('notes-list');
const searchInput = document.getElementById('search-input');
const filterSubject = document.getElementById('filter-subject');
const filterSemester = document.getElementById('filter-semester');
const noteSubject = document.getElementById('note-subject');
const noteSemester = document.getElementById('note-semester');
const noteRole = document.getElementById('note-role');
const noteTitle = document.getElementById('note-title');
const uploadStatus = document.getElementById('upload-status');
const noteCardTemplate = document.getElementById('note-card-template');

async function fetchNotes() {
  const query = new URLSearchParams();
  if (searchInput.value) query.append('search', searchInput.value);
  if (filterSubject.value) query.append('subject', filterSubject.value);
  if (filterSemester.value) query.append('semester', filterSemester.value);

  try {
    const response = await fetch(`/api/notes?${query}`);
    if (!response.ok) throw new Error('Failed to fetch notes');
    return await response.json();
  } catch (error) {
    console.error('Error fetching notes:', error);
    return [];
  }
}

async function buildSubjectFilter() {
  try {
    const response = await fetch('/api/notes/subjects');
    if (!response.ok) throw new Error('Failed to fetch subjects');
    const subjects = await response.json();
    filterSubject.innerHTML =
      '<option value="">All subjects</option>' +
      subjects.map((subject) => `<option value="${subject}">${subject}</option>`).join('');
  } catch (error) {
    console.error('Error building subject filter:', error);
  }
}

function openLink(href) {
  const link = document.createElement('a');
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => document.body.removeChild(link), 100);
}

async function renderNotes() {
  const notes = await fetchNotes();

  if (notes.length === 0) {
    notesList.innerHTML = '<p class="no-results">No notes found. Upload a note or adjust the filters.</p>';
    return;
  }

  notesList.innerHTML = '';
  notes.forEach((note) => {
    // Properly clone the template
    const cardFragment = noteCardTemplate.content.cloneNode(true);
    const article = cardFragment.querySelector('article');
    
    // Update all text content
    const date = new Date(note.createdAt).toLocaleDateString();
    const labelEl = cardFragment.querySelector('.note-label');
    const titleEl = cardFragment.querySelector('.note-title');
    const roleEl = cardFragment.querySelector('.role-pill');
    const metaEl = cardFragment.querySelector('.note-meta');
    const subtextEl = cardFragment.querySelector('.note-subtext');
    
    labelEl.textContent = note.type === 'pdf' ? 'PDF' : 'Link';
    titleEl.textContent = note.title;
    roleEl.textContent = note.role;
    metaEl.textContent = `${note.subject} • ${note.semester}`;
    subtextEl.textContent = `Uploaded by ${note.uploader} on ${date}`;

    // Store all data on the article element
    article.dataset.id = note._id;
    article.dataset.type = note.type;
    article.dataset.url = note.url || '';
    article.dataset.filePath = note.filePath || '';

    const viewButton = cardFragment.querySelector('.view-button');
    const downloadButton = cardFragment.querySelector('.download-button');
    const deleteButton = cardFragment.querySelector('.delete-button');

    // View button handler
    if (viewButton) {
      viewButton.addEventListener('click', (e) => {
        e.preventDefault();
        const type = article.dataset.type;
        const url = article.dataset.url;
        const filePath = article.dataset.filePath;

        if (type === 'link' && url) {
          openLink(url);
        } else if (type === 'pdf' && filePath) {
          // Extract filename from path
          const filename = filePath.includes('\\') ? filePath.split('\\').pop() : filePath.split('/').pop();
          openLink(`/uploads/${filename}`);
        } else {
          alert('Unable to open note');
        }
      });
    }

    // Download button handler
    if (downloadButton) {
      downloadButton.addEventListener('click', (e) => {
        e.preventDefault();
        const id = article.dataset.id;
        const type = article.dataset.type;
        const url = article.dataset.url;

        if (type === 'link' && url) {
          openLink(url);
        } else if (type === 'pdf' && id) {
          window.location.href = `/api/notes/${id}/download`;
        } else {
          alert('Unable to download note');
        }
      });
    }

// Delete button handler
    if (deleteButton) {
      deleteButton.addEventListener('click', async (e) => {
        e.preventDefault();

        const id = article.dataset.id;

        if (!id) return;
        if (!confirm('Are you sure you want to delete this note?')) return;

        // Prevent double-delete (disable during request)
        deleteButton.disabled = true;
        const originalText = deleteButton.textContent;
        deleteButton.textContent = 'Deleting...';

        try {
          const response = await fetch(`/api/notes/${id}`, {
            method: 'DELETE',
          });

          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Delete failed');
          }

          showStatus('Note deleted successfully!', 'success');
          await renderNotes();
        } catch (error) {
          console.error('Delete error:', error);
          showStatus(`Error: ${error.message}`, 'error');
        } finally {
          deleteButton.disabled = false;
          deleteButton.textContent = originalText || 'Delete';
        }
      });
    }



    notesList.appendChild(cardFragment);
  });
}

function showStatus(message, type) {
  uploadStatus.textContent = message;
  uploadStatus.className = type;
  setTimeout(() => {
    uploadStatus.className = '';
  }, 3000);
}

function setNoteInputs() {
  if (noteType.value === 'pdf') {
    fileField.classList.remove('hidden');
    linkField.classList.add('hidden');
    noteLink.value = '';
  } else {
    fileField.classList.add('hidden');
    linkField.classList.remove('hidden');
    noteFile.value = '';
  }
}

// File input display handler
noteFile.addEventListener('change', (e) => {
  const fileName = document.getElementById('file-name');
  if (noteFile.files.length > 0) {
    fileName.textContent = '✓ ' + noteFile.files[0].name;
    fileName.classList.add('show');
  } else {
    fileName.textContent = '';
    fileName.classList.remove('show');
  }
});

// Link input display handler
noteLink.addEventListener('input', (e) => {
  const linkName = document.getElementById('link-name');
  if (noteLink.value.trim()) {
    linkName.textContent = '✓ ' + noteLink.value.trim();
    linkName.classList.add('show');
  } else {
    linkName.textContent = '';
    linkName.classList.remove('show');
  }
});

noteType.addEventListener('change', setNoteInputs);
searchInput.addEventListener('input', renderNotes);
filterSubject.addEventListener('change', renderNotes);
filterSemester.addEventListener('change', renderNotes);

uploadForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const title = noteTitle.value.trim();
  const subject = noteSubject.value.trim();
  const semester = noteSemester.value;
  const role = noteRole.value;
  const type = noteType.value;

  if (!title || !subject || !semester || !role) {
    showStatus('Please fill in all required fields.', 'error');
    return;
  }

  const formData = new FormData();
  formData.append('title', title);
  formData.append('subject', subject);
  formData.append('semester', semester);
  formData.append('role', role);
  formData.append('type', type);
  formData.append('uploader', role);

  if (type === 'pdf') {
    const file = noteFile.files[0];
    if (!file) {
      showStatus('Please choose a PDF file to upload.', 'error');
      return;
    }
    formData.append('file', file);
  } else {
    const url = noteLink.value.trim();
    if (!url) {
      showStatus('Please enter a valid URL.', 'error');
      return;
    }
    formData.append('url', url);
  }

  try {
    const response = await fetch('/api/notes/upload', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Upload failed');
    }

    showStatus('Note uploaded successfully!', 'success');
    uploadForm.reset();
    document.getElementById('file-name').textContent = '';
    document.getElementById('file-name').classList.remove('show');
    document.getElementById('link-name').textContent = '';
    document.getElementById('link-name').classList.remove('show');
    setNoteInputs();
    await buildSubjectFilter();
    await renderNotes();
  } catch (error) {
    console.error('Upload error:', error);
    showStatus(`Error: ${error.message}`, 'error');
  }
});

async function initialize() {
  setNoteInputs();
  await buildSubjectFilter();
  await renderNotes();
}

initialize();
