// ──────────────────────────────────────────────
// FURKO — Auth Service (real API)
// POST /api/v1/auth/login  →  { success, data: { token, user } }
// ──────────────────────────────────────────────

const API_BASE = '/api/v1';

/**
 * Logs in a staff/admin user.
 * @param {string} email
 * @param {string} password
 * @param {boolean} remember
 * @returns {Promise<{ user: object }>}
 */
export async function login(email, password, remember = false) {
  const cleanEmail = email.trim().toLowerCase();
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: cleanEmail, password }),
  });

  const json = await res.json();

  if (!res.ok) {
    throw new Error(json.error || json.message || 'Invalid email or password.');
  }

  const { user, token } = json.data;

  // Store session based on Remember Me preference
  if (remember) {
    localStorage.setItem('furko_token', token);
    localStorage.setItem('furko_user', JSON.stringify(user));
    localStorage.setItem('furko_remembered_email', cleanEmail);
    sessionStorage.removeItem('furko_token');
    sessionStorage.removeItem('furko_user');
  } else {
    sessionStorage.setItem('furko_token', token);
    sessionStorage.setItem('furko_user', JSON.stringify(user));
    localStorage.removeItem('furko_token');
    localStorage.removeItem('furko_user');
    localStorage.removeItem('furko_remembered_email');
  }

  return { user };
}

export async function logout() {
  sessionStorage.removeItem('furko_token');
  sessionStorage.removeItem('furko_user');
  localStorage.removeItem('furko_token');
  localStorage.removeItem('furko_user');
}

export function getStoredUser() {
  try {
    const raw = sessionStorage.getItem('furko_user') || localStorage.getItem('furko_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getStoredToken() {
  return sessionStorage.getItem('furko_token') || localStorage.getItem('furko_token') || null;
}

export function getRememberedEmail() {
  return localStorage.getItem('furko_remembered_email') || '';
}

export function isRemembered() {
  return Boolean(localStorage.getItem('furko_remembered_email'));
}

/**
 * Initiates password recovery by sending a 6-digit OTP code to the email.
 * @param {string} email
 */
export async function requestPasswordReset(email) {
  const res = await fetch(`${API_BASE}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || json.message || 'Failed to initiate password reset.');
  }
  return json;
}

/**
 * Resets the password using the 6-digit recovery code.
 * @param {{ email: string, code: string, new_password: string }} params
 */
export async function resetPassword({ email, code, new_password }) {
  const res = await fetch(`${API_BASE}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      code: String(code).trim(),
      new_password,
    }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || json.message || 'Failed to reset password.');
  }
  return json;
}

export function hasPermission(permission) {
  const user = getStoredUser();
  if (!user) return false;
  if (user.role === 'admin') return true;
  return Array.isArray(user.permissions) && user.permissions.includes(permission);
}

export function isInstitutionSuperAdmin() {
  const user = getStoredUser();
  return user?.role === 'institution_super_admin' || user?.role === 'admin';
}

export function isInstitutionStaff() {
  const user = getStoredUser();
  return user?.role === 'institution_staff' || user?.role === 'staff';
}

export function isBranchManager() {
  const user = getStoredUser();
  return user?.role === 'branch_manager';
}
