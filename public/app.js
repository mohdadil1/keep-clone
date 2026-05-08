const API = '/api';

let token = localStorage.getItem('token');

const authForm = document.getElementById('auth-form');
const registerButton = document.getElementById('register-button');
const logoutButton = document.getElementById('logout-button');
const authMessage = document.getElementById('auth-message');
const sessionStatus = document.getElementById('session-status');
const noteForm = document.getElementById('new-note');
const notesContainer = document.getElementById('notes');
const notesCount = document.getElementById('notes-count');
const emptyState = document.getElementById('empty-state');

function setMessage(message = '', isError = false) {
  authMessage.textContent = message;
  authMessage.classList.toggle('error', isError);
}

function setBusy(isBusy) {
  authForm.querySelectorAll('button, input').forEach((element) => {
    element.disabled = isBusy;
  });
}

function updateSession() {
  const signedIn = Boolean(token);

  sessionStatus.textContent = signedIn ? 'Signed in' : 'Signed out';
  logoutButton.classList.toggle('hidden', !signedIn);
  noteForm.querySelectorAll('input, textarea, button').forEach((element) => {
    element.disabled = !signedIn;
  });
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  if (token) {
    headers.authorization = token;
  }

  const res = await fetch(`${API}${path}`, {
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong');
  }

  return data;
}

async function register() {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  setBusy(true);
  setMessage('Creating your account...');

  try {
    await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });

    setMessage('Account created. Signing you in...');
    await login(email, password);
  } catch (err) {
    setMessage(err.message, true);
  } finally {
    setBusy(false);
  }
}

async function login(email, password) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });

  token = data.token;
  localStorage.setItem('token', token);
  updateSession();
  setMessage('You are signed in.');
  await loadNotes();
}

async function loadNotes() {
  if (!token) {
    showNotes([]);
    return;
  }

  try {
    const notes = await request('/notes');
    showNotes(notes);
  } catch (err) {
    if (err.message === 'Invalid token' || err.message === 'No token') {
      logout();
    }

    setMessage(err.message, true);
  }
}

function showNotes(notes) {
  notesContainer.innerHTML = '';
  notesCount.textContent = `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}`;
  emptyState.classList.toggle('hidden', notes.length > 0);

  notes.forEach(showNote);
}

function showNote(note) {
  const card = document.createElement('article');
  card.className = 'note-card';
  card.style.background = note.color || '#fff8b8';

  const header = document.createElement('header');
  const title = document.createElement('h3');
  const body = document.createElement('p');
  const actions = document.createElement('div');
  const pinButton = document.createElement('button');
  const deleteButton = document.createElement('button');

  title.textContent = note.title || 'Untitled';
  body.textContent = note.body || '';

  actions.className = 'note-actions';
  pinButton.type = 'button';
  pinButton.textContent = note.pinned ? 'Unpin' : 'Pin';
  pinButton.addEventListener('click', () => togglePin(note));

  deleteButton.type = 'button';
  deleteButton.textContent = 'Delete';
  deleteButton.className = 'danger-button';
  deleteButton.addEventListener('click', () => deleteNote(note._id));

  header.appendChild(title);
  actions.append(pinButton, deleteButton);
  card.append(header, body, actions);
  notesContainer.appendChild(card);
}

async function togglePin(note) {
  await request(`/notes/${note._id}`, {
    method: 'PUT',
    body: JSON.stringify({ pinned: !note.pinned })
  });

  loadNotes();
}

async function deleteNote(id) {
  await request(`/notes/${id}`, {
    method: 'DELETE'
  });

  loadNotes();
}

function logout() {
  token = null;
  localStorage.removeItem('token');
  updateSession();
  showNotes([]);
  setMessage('Signed out.');
}

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  setBusy(true);
  setMessage('Signing you in...');

  try {
    await login(email, password);
  } catch (err) {
    setMessage(err.message, true);
  } finally {
    setBusy(false);
  }
});

registerButton.addEventListener('click', register);
logoutButton.addEventListener('click', logout);

noteForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const formData = new FormData(noteForm);

  try {
    await request('/notes', {
      method: 'POST',
      body: JSON.stringify({
        title: formData.get('title').trim(),
        body: formData.get('body').trim(),
        color: formData.get('color')
      })
    });

    noteForm.reset();
    document.getElementById('color').value = '#fff8b8';
    setMessage('Note added.');
    loadNotes();
  } catch (err) {
    setMessage(err.message, true);
  }
});

updateSession();
loadNotes();
