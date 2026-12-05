export const PAMPO_AUTH_URL = (
  import.meta.env.VITE_PAMPO_AUTH_URL || 'https://auth.pampo.tech'
).replace(/\/$/, '');

const DEV_SESSION_STORAGE_KEY = 'fretflow_dev_auth_user';

export function isProductionPampoDomain() {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host === 'pampo.tech' || host.endsWith('.pampo.tech');
}

export function buildLoginUrl(returnTo) {
  const target =
    returnTo || (typeof window !== 'undefined' ? window.location.href : '/');
  return `${PAMPO_AUTH_URL}/login?redirect=${encodeURIComponent(target)}`;
}

export function getProfileUrl() {
  return `${PAMPO_AUTH_URL}/profile`;
}

export function getDevSessionUser() {
  try {
    const raw = sessionStorage.getItem(DEV_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.email ? parsed : null;
  } catch {
    return null;
  }
}

export function setDevSessionUser() {
  const devUser = {
    id: 'local-dev-user',
    name: 'Desenvolvedor Local',
    email: 'dev@pampo.tech',
    image: null,
  };
  try {
    sessionStorage.setItem(DEV_SESSION_STORAGE_KEY, JSON.stringify(devUser));
  } catch {
    // ignore storage errors
  }
  return devUser;
}

export async function fetchPampoSession() {
  const response = await fetch(`${PAMPO_AUTH_URL}/api/v1/session`, {
    method: 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
    },
  });

  if (response.status === 401) {
    return { status: 'unauthenticated', user: null, session: null };
  }

  if (!response.ok) {
    throw new Error(`Falha ao validar sessão (${response.status})`);
  }

  const data = await response.json();
  if (data?.authenticated && data?.user) {
    return {
      status: 'authenticated',
      user: data.user,
      session: data.session ?? null,
    };
  }

  return { status: 'unauthenticated', user: null, session: null };
}

export async function signOutPampoSession() {
  try {
    sessionStorage.removeItem(DEV_SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }

  try {
    await fetch(`${PAMPO_AUTH_URL}/api/auth/sign-out`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
  } catch {
    // Redirect even if network sign-out request fails
  }

  if (isProductionPampoDomain()) {
    window.location.replace(buildLoginUrl(`${window.location.origin}/`));
  } else {
    window.location.reload();
  }
}
