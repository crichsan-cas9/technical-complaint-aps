import { APP_CONFIG, isApiConfigured } from '../config';
import type { ApiResult, Complaint, DashboardData } from '../types';

type JsonpResponse<T> = T;

function jsonp<T>(params: Record<string, string>): Promise<T> {
  if (!isApiConfigured()) return Promise.reject(new Error('Apps Script URL belum dikonfigurasi di src/config.ts'));
  return new Promise((resolve, reject) => {
    const callback = `tcms_cb_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const script = document.createElement('script');
    const timer = window.setTimeout(() => finish(new Error('Request timeout. Periksa deployment Apps Script.')), APP_CONFIG.requestTimeoutMs);
    const cleanup = () => { window.clearTimeout(timer); script.remove(); delete (window as any)[callback]; };
    const finish = (error?: Error, value?: T) => { cleanup(); error ? reject(error) : resolve(value as T); };
    (window as any)[callback] = (data: T) => finish(undefined, data);
    const query = new URLSearchParams({ ...params, callback, _ts: String(Date.now()) });
    script.onerror = () => finish(new Error('Gagal menghubungi Apps Script. Pastikan URL deployment benar dan akses Web App sesuai.'));
    script.src = `${APP_CONFIG.apiBaseUrl}?${query.toString()}`;
    document.body.appendChild(script);
  });
}

export const api = {
  ping: () => jsonp<{ok:boolean; app?:string; version?:string; error?:string}>({ action: 'ping' }),
  dashboard: () => jsonp<ApiResult<DashboardData>>({ action: 'dashboard' }),
  complaints: () => jsonp<ApiResult<Complaint[]>>({ action: 'list', entity: 'complaints' }),
  categories: () => jsonp<ApiResult<any[]>>({ action: 'list', entity: 'categories' }),
  customers: () => jsonp<ApiResult<any[]>>({ action: 'list', entity: 'customers' }),
  instruments: () => jsonp<ApiResult<any[]>>({ action: 'list', entity: 'instruments' }),
  serialNumbers: () => jsonp<ApiResult<any[]>>({ action: 'list', entity: 'serial_numbers' }),
  createComplaint: (data: Partial<Complaint>) => jsonp<ApiResult<Complaint>>({
    payload: JSON.stringify({ action: 'create', entity: 'complaints', data: { ...data, performedBy: 'Shared User' } }),
  }),
  updateComplaint: (id: string, data: Partial<Complaint>) => jsonp<ApiResult<Complaint>>({
    payload: JSON.stringify({ action: 'update', entity: 'complaints', id, data: { ...data, performedBy: 'Shared User' } }),
  }),
  deleteComplaint: (id: string) => jsonp<ApiResult<null>>({
    payload: JSON.stringify({ action: 'delete', entity: 'complaints', id, performedBy: 'Shared User' }),
  }),
};
