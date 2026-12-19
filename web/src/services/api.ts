export const API_BASE_URL = 'http://100.61.80.77:5000';

export interface ApiUser {
  user_id: number;
  username: string;
  firstname: string;
  lastname: string;
  email: string;
  phone: string;
  user_type: 'admin' | 'reseller' | 'topseller' | 'authorized' | 'workers';
  status: 'active' | 'inactive';
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data as T;
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  login: (identifier: string, password: string) =>
    apiRequest<{ token: string; user: ApiUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),

  register: (payload: Record<string, any>) =>
    apiRequest<{ token: string; user: ApiUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getPhones: () => apiRequest<{ phones: any[] }>('/api/phones'),

  createPhoneAd: (payload: Record<string, any>, token: string) =>
    apiRequest<{ ad_id: number; title: string; imei_masked: string }>(
      '/api/phones',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token,
    ),

  getAuctions: () => apiRequest<{ auctions: any[] }>('/api/auctions'),

  placeBid: (auctionId: string | number, amount: number, token: string) =>
    apiRequest(
      `/api/auctions/${auctionId}/bid`,
      {
        method: 'POST',
        body: JSON.stringify({ amount }),
      },
      token,
    ),

  getRequests: () => apiRequest<{ requests: any[] }>('/api/requests'),

  createRequest: (payload: Record<string, any>, token: string) =>
    apiRequest<{ request_id: number }>(
      '/api/requests',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token,
    ),
};

