export const API_BASE_URL = 'http://100.61.80.77:5000';

export interface ApiUser {
  user_id: number;
  username: string;
  firstname: string;
  lastname: string;
  email: string;
  phone: string;
  address?: string | null;
  province?: string | null;
  district?: string | null;
  city?: string | null;
  nic?: string | null;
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
  health: () => apiRequest<{ status: string; db: string }>('/api/health'),

  login: (identifier: string, password: string) =>
    apiRequest<{ token: string; user: ApiUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),

  sendOtp: (target: string | { phone?: string; email?: string }) => {
    const body = typeof target === 'string' ? { phone: target } : target;
    return apiRequest<{ sent: boolean; type?: string; target: string; expires_in: number }>(
      '/api/auth/send-otp',
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
    );
  },

  verifyOtp: (
    target: string | { phone?: string; email?: string },
    otp: string,
  ) => {
    const body =
      typeof target === 'string' ? { phone: target, otp } : { ...target, otp };
    return apiRequest<{ verified: boolean; target: string }>(
      '/api/auth/verify-otp',
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
    );
  },

  loginWithOtp: (identifier: string, otp: string) =>
    apiRequest<{ token: string; user: ApiUser }>('/api/auth/login-otp', {
      method: 'POST',
      body: JSON.stringify({ identifier, otp }),
    }),

  checkAvailability: (params: {
    username?: string;
    email?: string;
    phone?: string;
  }) => {
    const q = new URLSearchParams();
    if (params.username) q.set('username', params.username);
    if (params.email) q.set('email', params.email);
    if (params.phone) q.set('phone', params.phone);
    return apiRequest<{
      usernameAvailable: boolean | null;
      emailAvailable: boolean | null;
      phoneAvailable: boolean | null;
    }>(`/api/auth/check-availability?${q.toString()}`);
  },

  register: (payload: {
    username: string;
    firstname: string;
    lastname: string;
    email: string;
    phone: string;
    password: string;
    nic?: string;
    user_type?: string;
  }) =>
    apiRequest<{ token: string; user: ApiUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getPhones: () => apiRequest<{ phones: any[] }>('/api/phones'),

  updateProfile: (
    payload: {
      firstname?: string;
      lastname?: string;
      phone?: string;
      address?: string;
      province?: string;
      district?: string;
      city?: string;
      nic?: string;
    },
    token: string,
  ) =>
    apiRequest<{ user: ApiUser }>(
      '/api/users/me',
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      token,
    ),

  getPhoneBrands: (search?: string) => {
    const q = search ? `?search=${encodeURIComponent(search)}` : '';
    return apiRequest<{
      brands: { brand_id: number; name: string; is_popular: boolean }[];
    }>(`/api/phones/brands${q}`);
  },

  getPhoneModels: (brand: string, search?: string, limit = 60) => {
    const params = new URLSearchParams();
    if (brand) params.set('brand', brand);
    if (search) params.set('search', search);
    params.set('limit', String(limit));
    return apiRequest<{
      models: {
        model_id: number;
        name: string;
        released_year: number | null;
        is_popular: boolean;
        brand_name: string;
      }[];
    }>(`/api/phones/models?${params.toString()}`);
  },

  getMyAds: (token: string) =>
    apiRequest<{ ads: any[] }>('/api/phones/my-ads', {}, token),

  createPhoneAd: (payload: Record<string, any>, token: string) =>
    apiRequest<{ ad_id: number; title: string; imei_masked: string }>(
      '/api/phones',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token,
    ),

  generatePhoneDescription: (payload: Record<string, any>) =>
    apiRequest<{ description: string }>('/api/phones/generate-description', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  republishPhoneAd: (
    adId: string | number,
    payload: Record<string, any>,
    token: string,
  ) =>
    apiRequest<{ ad_id: number; ad_status: string }>(
      `/api/phones/${adId}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      token,
    ),

  updateAdStatus: (
    adId: string | number,
    ad_status: 'active' | 'deactive' | 'deleted',
    token: string,
    deactive_reason?: string,
  ) =>
    apiRequest(
      `/api/phones/${adId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ ad_status, deactive_reason }),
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

  getMyRequests: (token: string) =>
    apiRequest<{ requests: any[] }>('/api/requests/my', {}, token),

  updateRequest: (
    reqId: string | number,
    payload: Record<string, any>,
    token: string,
  ) =>
    apiRequest(
      `/api/requests/${reqId}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      token,
    ),

  updateRequestStatus: (
    reqId: string | number,
    status: 'open' | 'closed',
    token: string,
  ) =>
    apiRequest(
      `/api/requests/${reqId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      token,
    ),

  createRequest: (payload: Record<string, any>, token: string) =>
    apiRequest<{ request_id: number }>(
      '/api/requests',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token,
    ),

  getConversations: (token: string) =>
    apiRequest<{ conversations: any[] }>('/api/chat/conversations', {}, token),

  createConversation: (
    peer_username: string,
    context_title: string,
    token: string,
  ) =>
    apiRequest<{ conversation_id: number }>(
      '/api/chat/conversations',
      {
        method: 'POST',
        body: JSON.stringify({ peer_username, context_title }),
      },
      token,
    ),

  getMessages: (convId: string | number, token: string) =>
    apiRequest<{ messages: any[] }>(
      `/api/chat/conversations/${convId}/messages`,
      {},
      token,
    ),

  sendMessage: (convId: string | number, text: string, token: string) =>
    apiRequest(
      `/api/chat/conversations/${convId}/messages`,
      {
        method: 'POST',
        body: JSON.stringify({ text }),
      },
      token,
    ),

  deleteConversation: (convId: string | number, token: string) =>
    apiRequest(
      `/api/chat/conversations/${convId}`,
      { method: 'DELETE' },
      token,
    ),

  deleteMessage: (
    msgId: string | number,
    mode: 'me' | 'everyone',
    token: string,
  ) =>
    apiRequest(
      `/api/chat/messages/${msgId}?mode=${mode}`,
      { method: 'DELETE' },
      token,
    ),

  reactToMessage: (
    msgId: string | number,
    reaction: string | null,
    token: string,
  ) =>
    apiRequest(
      `/api/chat/messages/${msgId}/reaction`,
      {
        method: 'PATCH',
        body: JSON.stringify({ reaction }),
      },
      token,
    ),

  savePushToken: (push_token: string, token: string) =>
    apiRequest(
      '/api/auth/push-token',
      { method: 'POST', body: JSON.stringify({ push_token }) },
      token,
    ),

  forgotPassword: (email: string) =>
    apiRequest('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  resetPassword: (email: string, otp: string, newPassword: string) =>
    apiRequest('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, otp, newPassword }),
    }),

  presignUpload: (fileName: string, contentType: string, token: string) =>
    apiRequest<{ uploadUrl: string; publicUrl: string; key: string }>(
      '/api/upload/presign',
      {
        method: 'POST',
        body: JSON.stringify({ fileName, contentType }),
      },
      token,
    ),

  uploadImageToS3: async (localUri: string, token: string): Promise<string> => {
    const ext = localUri.split('.').pop()?.toLowerCase() || 'jpg';
    const contentType = ext === 'png' ? 'image/png' : 'image/jpeg';
    const fileName = `phone-${Date.now()}.${ext}`;
    const { uploadUrl, publicUrl } = await api.presignUpload(
      fileName,
      contentType,
      token,
    );

    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', uploadUrl);
      xhr.setRequestHeader('Content-Type', contentType);
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve();
        } else {
          reject(new Error(`S3 upload failed (${xhr.status})`));
        }
      };
      xhr.onerror = () => reject(new Error('S3 upload network error'));
      xhr.send({
        uri: localUri,
        type: contentType,
        name: fileName,
      } as any);
    });
    return publicUrl;
  },
};

