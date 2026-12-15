const profileKey = 'accountProfile';

export function saveSession({ token, user }) {
  const { firstName, lastName, email } = user || {};
  localStorage.setItem(profileKey, JSON.stringify({ firstName, lastName, email }));
  localStorage.setItem('token', token);
}

export function getProfile() {
  try {
    return JSON.parse(localStorage.getItem(profileKey)) || {};
  } catch {
    return {};
  }
}

export function clearSession() {
  localStorage.removeItem(profileKey);
  localStorage.removeItem('token');
}
