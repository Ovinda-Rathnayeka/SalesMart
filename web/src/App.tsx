import { useEffect, useState } from 'react';

const API_BASE = 'http://100.61.80.77:5000';

interface AdminAd {
  ad_id: number;
  title: string;
  brand_name: string;
  model: string;
  price: number;
  condition_type: string;
  storage_gb: number;
  color: string;
  ad_status: 'pending' | 'active' | 'rejected' | 'deactive' | 'deleted';
  reject_reason?: string | null;
  seller_name: string;
  seller_email: string;
  seller_phone: string;
  seller_city?: string | null;
  image_url?: string | null;
  created_at: string;
}

interface AdminRequest {
  request_id: number;
  title: string;
  category: string;
  budget: number;
  condition_pref: string;
  location: string;
  notes?: string | null;
  status: 'pending' | 'open' | 'rejected' | 'closed';
  reject_reason?: string | null;
  buyer_name: string;
  buyer_email: string;
  buyer_phone: string;
}

const parseImages = (raw?: string | null): string[] => {
  if (!raw) return [];
  if (raw.trim().startsWith('[')) {
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return arr.filter(Boolean);
    } catch {}
  }
  return [raw];
};

export function App() {
  const [section, setSection] = useState<'ads' | 'requests'>('ads');
  const [ads, setAds] = useState<AdminAd[]>([]);
  const [requests, setRequests] = useState<AdminRequest[]>([]);
  const [filter, setFilter] = useState<'pending' | 'active' | 'rejected' | ''>('pending');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');

  const [rejectTarget, setRejectTarget] = useState<AdminAd | null>(null);
  const [rejectReqTarget, setRejectReqTarget] = useState<AdminRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [previewAd, setPreviewAd] = useState<AdminAd | null>(null);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/requests/admin`);
      const data = await res.json();
      setRequests(data.requests || []);
    } catch {
      setToast('Failed to load buyer requests');
    } finally {
      setLoading(false);
    }
  };

  const handleReviewRequest = async (
    reqId: number,
    action: 'approve' | 'reject',
    reason?: string,
  ) => {
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/requests/admin/${reqId}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast(data.error || 'Action failed');
        return;
      }
      setToast(`Request #${reqId} ${action === 'approve' ? 'Approved' : 'Rejected'}`);
      setRejectReqTarget(null);
      setRejectReason('');
      loadRequests();
    } catch {
      setToast('Network error while reviewing request');
    } finally {
      setSubmitting(false);
    }
  };

  const loadAds = async (status = filter) => {
    setLoading(true);
    try {
      const q = status ? `?status=${status}` : '';
      const res = await fetch(`${API_BASE}/api/phones/admin/ads${q}`);
      const data = await res.json();
      setAds(data.ads || []);
    } catch {
      setToast('Failed to load ads from backend');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (section === 'ads') {
      loadAds(filter);
    } else {
      loadRequests();
    }
  }, [filter, section]);

  const handleReview = async (
    adId: number,
    action: 'approve' | 'reject',
    reason?: string,
  ) => {
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/phones/admin/ads/${adId}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast(data.error || 'Action failed');
        return;
      }
      setToast(
        `Ad #${adId} ${action === 'approve' ? 'Approved' : 'Rejected'} • Email: ${
          data.emailSent ? 'Sent' : 'Skipped'
        }, SMS: ${data.smsSent ? 'Sent' : 'Skipped'}`,
      );
      setRejectTarget(null);
      setRejectReason('');
      loadAds(filter);
    } catch {
      setToast('Network error while reviewing ad');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F8FAFC', fontFamily: 'system-ui, sans-serif' }}>
      <header
        style={{
          background: '#16A34A',
          color: '#FFFFFF',
          padding: '16px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>SalesMart Admin Panel</h1>
          <p style={{ margin: '2px 0 0', fontSize: 12, opacity: 0.9 }}>
            Ad Moderation • Approve or Reject with Email &amp; SMS Alerts
          </p>
        </div>
        <button
          onClick={() => loadAds(filter)}
          style={{
            background: '#FFFFFF',
            color: '#15803D',
            border: 'none',
            borderRadius: 8,
            padding: '8px 14px',
            fontWeight: 700,
            cursor: 'pointer',
          }}>
          Refresh
        </button>
      </header>

      <main style={{ maxWidth: 1000, margin: '24px auto', padding: '0 16px' }}>
        {toast && (
          <div
            style={{
              background: '#DCFCE7',
              color: '#15803D',
              padding: '10px 14px',
              borderRadius: 10,
              marginBottom: 16,
              fontWeight: 600,
              display: 'flex',
              justifyContent: 'space-between',
            }}>
            <span>{toast}</span>
            <button
              onClick={() => setToast('')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 800 }}>
              ✕
            </button>
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <button
            onClick={() => setSection('ads')}
            style={{
              padding: '9px 18px',
              borderRadius: 10,
              border: '1px solid #CBD5E1',
              background: section === 'ads' ? '#0F172A' : '#FFFFFF',
              color: section === 'ads' ? '#FFFFFF' : '#334155',
              fontWeight: 800,
              cursor: 'pointer',
            }}>
            Phone Ads
          </button>
          <button
            onClick={() => setSection('requests')}
            style={{
              padding: '9px 18px',
              borderRadius: 10,
              border: '1px solid #CBD5E1',
              background: section === 'requests' ? '#0F172A' : '#FFFFFF',
              color: section === 'requests' ? '#FFFFFF' : '#334155',
              fontWeight: 800,
              cursor: 'pointer',
            }}>
            Buyer Requests
          </button>
        </div>

        {section === 'requests' ? (
          <div style={{ display: 'grid', gap: 12 }}>
            {requests.length === 0 ? (
              <div style={{ background: '#FFFFFF', padding: 32, borderRadius: 12, textAlign: 'center', color: '#64748B', border: '1px solid #E2E8F0' }}>
                No buyer requests found.
              </div>
            ) : (
              requests.map(r => (
                <div
                  key={r.request_id}
                  style={{
                    background: '#FFFFFF',
                    borderRadius: 12,
                    padding: 16,
                    border: '1px solid #E2E8F0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 16,
                    flexWrap: 'wrap',
                  }}>
                  <div style={{ flex: 1, minWidth: 260 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: 16, color: '#0F172A' }}>{r.title}</strong>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background:
                            r.status === 'open'
                              ? '#DCFCE7'
                              : r.status === 'rejected'
                              ? '#FEE2E2'
                              : '#FEF3C7',
                          color:
                            r.status === 'open'
                              ? '#15803D'
                              : r.status === 'rejected'
                              ? '#B91C1C'
                              : '#B45309',
                        }}>
                        {r.status.toUpperCase()}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>
                      {r.category.toUpperCase()} • {r.condition_pref} • {r.location} •{' '}
                      <strong>Rs. {Number(r.budget).toLocaleString()}</strong>
                    </div>
                    <div style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>
                      Buyer: {r.buyer_name} ({r.buyer_phone} • {r.buyer_email})
                    </div>
                    {r.reject_reason && (
                      <div style={{ fontSize: 12, color: '#B91C1C', marginTop: 4, fontWeight: 600 }}>
                        Reject Reason: {r.reject_reason}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {r.status !== 'open' && (
                      <button
                        disabled={submitting}
                        onClick={() => handleReviewRequest(r.request_id, 'approve')}
                        style={{ background: '#16A34A', color: '#FFFFFF', border: 'none', borderRadius: 8, padding: '9px 16px', fontWeight: 700, cursor: 'pointer' }}>
                        Approve
                      </button>
                    )}
                    {r.status !== 'rejected' && (
                      <button
                        disabled={submitting}
                        onClick={() => {
                          setRejectReqTarget(r);
                          setRejectReason('');
                        }}
                        style={{ background: '#EF4444', color: '#FFFFFF', border: 'none', borderRadius: 8, padding: '9px 16px', fontWeight: 700, cursor: 'pointer' }}>
                        Reject
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
        <>
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          {(
            [
              { id: 'pending', label: 'Pending' },
              { id: 'active', label: 'Approved' },
              { id: 'rejected', label: 'Rejected' },
              { id: '', label: 'All Ads' },
            ] as const
          ).map(tab => (
            <button
              key={tab.label}
              onClick={() => setFilter(tab.id)}
              style={{
                padding: '8px 16px',
                borderRadius: 999,
                border: '1px solid #E2E8F0',
                background: filter === tab.id ? '#16A34A' : '#FFFFFF',
                color: filter === tab.id ? '#FFFFFF' : '#334155',
                fontWeight: 700,
                cursor: 'pointer',
              }}>
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <p style={{ color: '#64748B' }}>Loading ads...</p>
        ) : ads.length === 0 ? (
          <div
            style={{
              background: '#FFFFFF',
              padding: 32,
              borderRadius: 12,
              textAlign: 'center',
              color: '#64748B',
              border: '1px solid #E2E8F0',
            }}>
            No ads found in this category.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {ads.map(ad => (
              <div
                key={ad.ad_id}
                style={{
                  background: '#FFFFFF',
                  borderRadius: 12,
                  padding: 16,
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 16,
                  flexWrap: 'wrap',
                }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1, minWidth: 260 }}>
                  <img
                    src={
                      parseImages(ad.image_url)[0] ||
                      'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=300&q=80'
                    }
                    alt={ad.title}
                    style={{
                      width: 80,
                      height: 80,
                      borderRadius: 10,
                      objectFit: 'cover',
                      border: '1px solid #E2E8F0',
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: 16, color: '#0F172A' }}>{ad.title}</strong>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: 999,
                        background:
                          ad.ad_status === 'active'
                            ? '#DCFCE7'
                            : ad.ad_status === 'rejected'
                            ? '#FEE2E2'
                            : '#FEF3C7',
                        color:
                          ad.ad_status === 'active'
                            ? '#15803D'
                            : ad.ad_status === 'rejected'
                            ? '#B91C1C'
                            : '#B45309',
                      }}>
                      {ad.ad_status.toUpperCase()}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>
                    {ad.brand_name} • {ad.model} • {ad.storage_gb}GB • {ad.color} •{' '}
                    <strong>Rs. {Number(ad.price).toLocaleString()}</strong>
                  </div>
                  <div style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>
                    Seller: {ad.seller_name} ({ad.seller_phone} • {ad.seller_email})
                    {ad.seller_city ? ` • ${ad.seller_city}` : ''}
                  </div>
                  {ad.reject_reason && (
                    <div style={{ fontSize: 12, color: '#B91C1C', marginTop: 4, fontWeight: 600 }}>
                      Reject Reason: {ad.reject_reason}
                    </div>
                  )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button
                    title="View Ad Image"
                    onClick={() => setPreviewAd(ad)}
                    style={{
                      background: '#F1F5F9',
                      color: '#0F172A',
                      border: '1px solid #CBD5E1',
                      borderRadius: 8,
                      padding: '9px 12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                    }}>
                    👁 View
                  </button>
                  {ad.ad_status !== 'active' && (
                    <button
                      disabled={submitting}
                      onClick={() => handleReview(ad.ad_id, 'approve')}
                      style={{
                        background: '#16A34A',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: 8,
                        padding: '9px 16px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}>
                      Approve
                    </button>
                  )}
                  {ad.ad_status !== 'rejected' && (
                    <button
                      disabled={submitting}
                      onClick={() => {
                        setRejectTarget(ad);
                        setRejectReason('');
                      }}
                      style={{
                        background: '#EF4444',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: 8,
                        padding: '9px 16px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}>
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        </>
        )}
      </main>

      {previewAd && (
        <div
          onClick={() => setPreviewAd(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            zIndex: 50,
          }}>
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#FFFFFF',
              borderRadius: 14,
              padding: 16,
              maxWidth: 540,
              width: '100%',
            }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
              }}>
              <strong style={{ fontSize: 16, color: '#0F172A' }}>
                {previewAd.title}
              </strong>
              <button
                onClick={() => setPreviewAd(null)}
                style={{
                  background: '#F1F5F9',
                  border: 'none',
                  borderRadius: 8,
                  padding: '6px 10px',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}>
                ✕
              </button>
            </div>
            {parseImages(previewAd.image_url).length > 0 ? (
              <div style={{ display: 'grid', gap: 10, maxHeight: '70vh', overflowY: 'auto' }}>
                {parseImages(previewAd.image_url).map((url, idx) => (
                  <img
                    key={`${url}-${idx}`}
                    src={url}
                    alt={`${previewAd.title} ${idx + 1}`}
                    style={{
                      width: '100%',
                      maxHeight: '60vh',
                      objectFit: 'contain',
                      borderRadius: 10,
                      background: '#F8FAFC',
                    }}
                  />
                ))}
              </div>
            ) : (
              <p style={{ color: '#64748B', textAlign: 'center', padding: 24 }}>
                No image uploaded for this ad.
              </p>
            )}
          </div>
        </div>
      )}

      {(rejectTarget || rejectReqTarget) && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}>
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: 14,
              padding: 20,
              width: '100%',
              maxWidth: 420,
            }}>
            <h3 style={{ margin: '0 0 8px', color: '#0F172A' }}>
              Reject: {rejectTarget ? rejectTarget.title : rejectReqTarget?.title}
            </h3>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              placeholder="Enter reject reason..."
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: 10,
                borderRadius: 8,
                border: '1px solid #CBD5E1',
                fontSize: 13,
                marginBottom: 12,
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                onClick={() => {
                  setRejectTarget(null);
                  setRejectReqTarget(null);
                }}
                style={{
                  background: '#F1F5F9',
                  color: '#334155',
                  border: 'none',
                  borderRadius: 8,
                  padding: '8px 14px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}>
                Cancel
              </button>
              <button
                disabled={submitting || !rejectReason.trim()}
                onClick={() => {
                  if (rejectTarget) {
                    handleReview(rejectTarget.ad_id, 'reject', rejectReason.trim());
                  } else if (rejectReqTarget) {
                    handleReviewRequest(rejectReqTarget.request_id, 'reject', rejectReason.trim());
                  }
                }}
                style={{
                  background: '#EF4444',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: 8,
                  padding: '8px 16px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  opacity: submitting || !rejectReason.trim() ? 0.6 : 1,
                }}>
                {submitting ? 'Sending...' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
