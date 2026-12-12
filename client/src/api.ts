const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:4000/api';

let refreshInFlight: Promise<string | null> | null = null;

async function request(path: string, options: RequestInit = {}): Promise<any> {
  const url = `${API_BASE}${path}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (res.status === 401 && !path.includes('/auth/refresh')) {
    const refreshed = await attemptRefresh();
    if (refreshed) {
      return request(path, options);
    }
    throw new Error('No autenticado');
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(body || res.statusText);
  }

  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    return res.json();
  }
  return res.text();
}

async function attemptRefresh(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight.then((t) => t !== null);
  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.ok ? 'ok' : null;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight.then((t) => t !== null);
}

export { request, API_BASE };
