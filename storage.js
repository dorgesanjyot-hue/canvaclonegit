const USERS_KEY = 'canvaclone_users';
const SESSION_KEY = 'canvaclone_session';
const DESIGNS_KEY = 'canvaclone_designs';

const readJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

export const ensureDemoUser = () => {
  const users = readJson(USERS_KEY, []);
  const exists = users.some((u) => u.email === 'demo@canvaclone.com');
  if (!exists) {
    users.push({
      id: 'demo-user-1',
      name: 'Demo Designer',
      email: 'demo@canvaclone.com',
      password: 'password123',
      createdAt: new Date().toISOString(),
    });
    writeJson(USERS_KEY, users);
  }
};

export const getCurrentUser = () => {
  return readJson(SESSION_KEY, null);
};

export const registerUser = ({ name, email, password }) => {
  const cleanEmail = email.trim().toLowerCase();
  const users = readJson(USERS_KEY, []);

  if (users.some((u) => u.email === cleanEmail)) {
    return { ok: false, error: 'An account with this email already exists.' };
  }

  const newUser = {
    id: `user-${Date.now()}`,
    name: name.trim(),
    email: cleanEmail,
    password,
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  writeJson(USERS_KEY, users);

  const sessionUser = { id: newUser.id, name: newUser.name, email: newUser.email };
  writeJson(SESSION_KEY, sessionUser);
  return { ok: true, user: sessionUser };
};

export const loginUser = ({ email, password }) => {
  ensureDemoUser();
  const cleanEmail = email.trim().toLowerCase();
  const users = readJson(USERS_KEY, []);
  const matched = users.find((u) => u.email === cleanEmail && u.password === password);

  if (!matched) {
    return { ok: false, error: 'Invalid email or password.' };
  }

  const sessionUser = { id: matched.id, name: matched.name, email: matched.email };
  writeJson(SESSION_KEY, sessionUser);
  return { ok: true, user: sessionUser };
};

export const logoutUser = () => {
  localStorage.removeItem(SESSION_KEY);
};

export const getUserDesigns = (userId) => {
  if (!userId) return [];
  const all = readJson(DESIGNS_KEY, []);
  return all
    .filter((d) => d.userId === userId)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
};

export const getDesignById = (designId) => {
  const all = readJson(DESIGNS_KEY, []);
  return all.find((d) => d.id === designId) || null;
};

export const saveUserDesign = ({
  id,
  userId,
  title,
  width,
  height,
  json,
  thumbnail,
  slides = null,
  isPresentation = false,
}) => {
  const all = readJson(DESIGNS_KEY, []);
  const now = new Date().toISOString();

  if (id) {
    const idx = all.findIndex((d) => d.id === id && d.userId === userId);
    if (idx !== -1) {
      all[idx] = {
        ...all[idx],
        title,
        width,
        height,
        json,
        thumbnail,
        slides,
        isPresentation,
        updatedAt: now,
      };
      if (!writeJson(DESIGNS_KEY, all)) {
        return { ok: false, error: 'Storage full! Try removing large uploaded images.' };
      }
      return { ok: true, design: all[idx] };
    }
  }

  const created = {
    id: `design-${Date.now()}`,
    userId,
    title: title || 'Untitled Design',
    width,
    height,
    json,
    thumbnail,
    slides,
    isPresentation,
    createdAt: now,
    updatedAt: now,
  };
  all.push(created);
  if (!writeJson(DESIGNS_KEY, all)) {
    return { ok: false, error: 'Storage full! Try removing large uploaded images.' };
  }
  return { ok: true, design: created };
};

export const deleteUserDesign = (designId, userId) => {
  const all = readJson(DESIGNS_KEY, []);
  const filtered = all.filter((d) => !(d.id === designId && d.userId === userId));
  writeJson(DESIGNS_KEY, filtered);
};
