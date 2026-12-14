import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  BookingRecord,
  CalendarSlot,
  CustomerRecord,
  OwnerProfile,
  PurchaseExpense,
  SalaryExpense,
  StaffProfile,
  StudioSettings,
} from '../types/erp';

const RAW_SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const SUPABASE_URL = RAW_SUPABASE_URL.replace(/\/rest\/v1\/?.*$/i, '').replace(/\/+$/, '');
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

let client: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return (
    Boolean(SUPABASE_URL) &&
    Boolean(SUPABASE_ANON_KEY) &&
    !SUPABASE_URL.includes('YOUR_PROJECT_REF') &&
    !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY')
  );
}

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return client;
}

export async function uploadFileToSupabaseStorage(
  file: File,
  folder: 'owner' | 'staff'
): Promise<{ url: string; fileName: string } | null> {
  const sb = getSupabase();
  if (!sb) return null;

  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${folder}/${Date.now()}_${cleanName}`;

  const { error } = await sb.storage.from('studio-docs').upload(path, file, {
    cacheControl: '3600',
    upsert: true,
    contentType: file.type || undefined,
  });

  if (error) {
    throw new Error(`Supabase upload failed: ${error.message}`);
  }

  const { data } = sb.storage.from('studio-docs').getPublicUrl(path);
  return { url: data.publicUrl, fileName: file.name };
}

export async function fetchAllFromSupabase(): Promise<{
  bookings: BookingRecord[];
  customers: CustomerRecord[];
  salaries: SalaryExpense[];
  purchases: PurchaseExpense[];
  staffProfiles: StaffProfile[];
  ownerProfile: OwnerProfile | null;
  settings: StudioSettings | null;
  calendarSlots: CalendarSlot[];
} | null> {
  const sb = getSupabase();
  if (!sb) return null;

  try {
    const [bRes, cRes, salRes, purRes, stRes, ownRes, setRes, calRes] =
      await Promise.all([
        sb.from('bookings').select('*').order('created_at', { ascending: false }),
        sb.from('customers').select('*').order('created_at', { ascending: false }),
        sb.from('salaries').select('*').order('created_at', { ascending: false }),
        sb.from('purchases').select('*').order('created_at', { ascending: false }),
        sb.from('staff_profiles').select('*').order('created_at', { ascending: true }),
        sb.from('owner_profile').select('*').eq('id', 1).maybeSingle(),
        sb.from('studio_settings').select('*').eq('id', 1).maybeSingle(),
        sb.from('calendar_slots').select('*').order('date', { ascending: true }),
      ]);

    const bookings: BookingRecord[] = (bRes.data || []).map((r) => ({
      id: r.id,
      client: r.client,
      mobile: r.mobile,
      eventDate: r.event_date,
      package: r.package,
      amount: Number(r.amount || 0),
      advance: Number(r.advance || 0),
      advDate: r.adv_date,
      s1Dt: r.s1_dt,
      s1Svc: r.s1_svc,
      paid1: Number(r.paid1 || 0),
      s2Dt: r.s2_dt,
      s2Svc: r.s2_svc,
      paid2: Number(r.paid2 || 0),
      s3Dt: r.s3_dt,
      s3Svc: r.s3_svc,
      paid3: Number(r.paid3 || 0),
      pending: Number(r.pending || 0),
      status: r.status,
    }));

    const customers: CustomerRecord[] = (cRes.data || []).map((r) => ({
      id: r.id,
      date: r.date,
      client: r.client,
      mobile: r.mobile,
      service: r.service,
      staff: r.staff,
      total: Number(r.total || 0),
      paid: Number(r.paid || 0),
      s1Dt: r.s1_dt,
      s1Amt: Number(r.s1_amt || 0),
      s2Dt: r.s2_dt,
      s2Amt: Number(r.s2_amt || 0),
      pending: Number(r.pending || 0),
      status: r.status,
      source: 'local',
    }));

    const salaries: SalaryExpense[] = (salRes.data || []).map((r) => ({
      id: r.id,
      date: r.date,
      month: r.month,
      staff: r.staff,
      amount: Number(r.amount || 0),
      mode: r.mode,
      notes: r.notes,
    }));

    const purchases: PurchaseExpense[] = (purRes.data || []).map((r) => ({
      id: r.id,
      date: r.date,
      item: r.item,
      cost: Number(r.cost || 0),
      supplier: r.supplier,
      qty: r.qty,
      notes: r.notes,
    }));

    const staffProfiles: StaffProfile[] = (stRes.data || []).map((r) => ({
      id: Number(r.id),
      name: r.name,
      role: r.role,
      phone: r.phone,
      aadhaarNo: r.aadhaar_no || '',
      aadhaarDoc: r.aadhaar_doc_url || '',
      aadhaarDocName: r.aadhaar_doc_name || '',
      photo: r.photo_url || '',
      details: r.details || '',
    }));

    const ownerProfile: OwnerProfile | null = ownRes.data
      ? {
          ownerName: ownRes.data.owner_name || '',
          studioName: ownRes.data.studio_name || '',
          phone: ownRes.data.phone || '',
          address: ownRes.data.address || '',
          aadhaarNo: ownRes.data.aadhaar_no || '',
          photo: ownRes.data.photo_url || '',
          aadhaarDoc: ownRes.data.aadhaar_doc_url || '',
          aadhaarDocName: ownRes.data.aadhaar_doc_name || '',
        }
      : null;

    const settings: StudioSettings | null = setRes.data
      ? {
          studioName: setRes.data.studio_name || '',
          ownerName: setRes.data.owner_name || '',
          mobile: setRes.data.mobile || '',
          address: setRes.data.address || '',
          tax: setRes.data.tax || '0',
          currency: setRes.data.currency || '₹',
          dark: Boolean(setRes.data.dark),
          backup: Boolean(setRes.data.backup),
          employee: Boolean(setRes.data.employee),
        }
      : null;

    const calendarSlots: CalendarSlot[] = (calRes.data || []).map((r) => ({
      id: r.id,
      date: r.date,
      time: r.time,
      customer: r.customer,
      mobile: r.mobile,
      service: r.service,
      staff: r.staff,
      status: r.status === 'Completed' ? 'Completed' : 'Upcoming',
    }));

    return {
      bookings,
      customers,
      salaries,
      purchases,
      staffProfiles,
      ownerProfile,
      settings,
      calendarSlots,
    };
  } catch {
    return null;
  }
}

export async function syncBookingsToSupabase(list: BookingRecord[]): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  try {
    const ids = list.map((b) => b.id);
    if (list.length > 0) {
      await sb.from('bookings').upsert(
        list.map((b) => ({
          id: b.id,
          client: b.client,
          mobile: b.mobile,
          event_date: b.eventDate,
          package: b.package,
          amount: b.amount,
          advance: b.advance,
          adv_date: b.advDate,
          s1_dt: b.s1Dt,
          s1_svc: b.s1Svc,
          paid1: b.paid1,
          s2_dt: b.s2Dt,
          s2_svc: b.s2Svc,
          paid2: b.paid2,
          s3_dt: b.s3Dt,
          s3_svc: b.s3Svc,
          paid3: b.paid3,
          pending: b.pending,
          status: b.status,
        }))
      );
    }
    const { data: existing } = await sb.from('bookings').select('id');
    const toDelete = (existing || []).map((r) => r.id).filter((id) => !ids.includes(id));
    if (toDelete.length > 0) {
      await sb.from('bookings').delete().in('id', toDelete);
    }
  } catch {
    // Keep localStorage intact on network failure
  }
}

export async function syncCustomersToSupabase(list: CustomerRecord[]): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  try {
    const ids = list.map((c) => c.id);
    if (list.length > 0) {
      await sb.from('customers').upsert(
        list.map((c) => ({
          id: c.id,
          date: c.date,
          client: c.client,
          mobile: c.mobile,
          service: c.service,
          staff: c.staff,
          total: c.total,
          paid: c.paid,
          s1_dt: c.s1Dt,
          s1_amt: c.s1Amt,
          s2_dt: c.s2Dt,
          s2_amt: c.s2Amt,
          pending: c.pending,
          status: c.status,
        }))
      );
    }
    const { data: existing } = await sb.from('customers').select('id');
    const toDelete = (existing || []).map((r) => r.id).filter((id) => !ids.includes(id));
    if (toDelete.length > 0) {
      await sb.from('customers').delete().in('id', toDelete);
    }
  } catch {
    // Keep localStorage intact
  }
}

export async function syncSalariesToSupabase(list: SalaryExpense[]): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  try {
    const ids = list.map((s) => s.id);
    if (list.length > 0) {
      await sb.from('salaries').upsert(
        list.map((s) => ({
          id: s.id,
          date: s.date,
          month: s.month,
          staff: s.staff,
          amount: s.amount,
          mode: s.mode,
          notes: s.notes,
        }))
      );
    }
    const { data: existing } = await sb.from('salaries').select('id');
    const toDelete = (existing || []).map((r) => r.id).filter((id) => !ids.includes(id));
    if (toDelete.length > 0) {
      await sb.from('salaries').delete().in('id', toDelete);
    }
  } catch {
    // Keep localStorage intact
  }
}

export async function syncPurchasesToSupabase(list: PurchaseExpense[]): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  try {
    const ids = list.map((p) => p.id);
    if (list.length > 0) {
      await sb.from('purchases').upsert(
        list.map((p) => ({
          id: p.id,
          date: p.date,
          item: p.item,
          cost: p.cost,
          supplier: p.supplier,
          qty: p.qty,
          notes: p.notes,
        }))
      );
    }
    const { data: existing } = await sb.from('purchases').select('id');
    const toDelete = (existing || []).map((r) => r.id).filter((id) => !ids.includes(id));
    if (toDelete.length > 0) {
      await sb.from('purchases').delete().in('id', toDelete);
    }
  } catch {
    // Keep localStorage intact
  }
}

export async function syncStaffToSupabase(list: StaffProfile[]): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  try {
    const ids = list.map((s) => s.id);
    if (list.length > 0) {
      await sb.from('staff_profiles').upsert(
        list.map((s) => ({
          id: s.id,
          name: s.name,
          role: s.role,
          phone: s.phone,
          aadhaar_no: s.aadhaarNo || '',
          aadhaar_doc_url: s.aadhaarDoc || '',
          aadhaar_doc_name: s.aadhaarDocName || '',
          photo_url: s.photo || '',
          details: s.details || '',
        }))
      );
    }
    const { data: existing } = await sb.from('staff_profiles').select('id');
    const toDelete = (existing || [])
      .map((r) => Number(r.id))
      .filter((id) => !ids.includes(id));
    if (toDelete.length > 0) {
      await sb.from('staff_profiles').delete().in('id', toDelete);
    }
  } catch {
    // Keep localStorage intact
  }
}

export async function syncOwnerToSupabase(profile: OwnerProfile): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  try {
    await sb.from('owner_profile').upsert({
      id: 1,
      owner_name: profile.ownerName,
      studio_name: profile.studioName,
      phone: profile.phone,
      address: profile.address,
      aadhaar_no: profile.aadhaarNo,
      photo_url: profile.photo,
      aadhaar_doc_url: profile.aadhaarDoc,
      aadhaar_doc_name: profile.aadhaarDocName,
      updated_at: new Date().toISOString(),
    });
  } catch {
    // Keep localStorage intact
  }
}

export async function syncSettingsToSupabase(settings: StudioSettings): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  try {
    await sb.from('studio_settings').upsert({
      id: 1,
      studio_name: settings.studioName,
      owner_name: settings.ownerName,
      mobile: settings.mobile,
      address: settings.address,
      tax: settings.tax,
      currency: settings.currency,
      dark: settings.dark,
      backup: settings.backup,
      employee: settings.employee,
      updated_at: new Date().toISOString(),
    });
  } catch {
    // Keep localStorage intact
  }
}

export async function syncCalendarToSupabase(list: CalendarSlot[]): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  try {
    const ids = list.map((s) => s.id);
    if (list.length > 0) {
      await sb.from('calendar_slots').upsert(
        list.map((s) => ({
          id: s.id,
          date: s.date,
          time: s.time,
          customer: s.customer,
          mobile: s.mobile,
          service: s.service,
          staff: s.staff,
          status: s.status,
        }))
      );
    }
    const { data: existing } = await sb.from('calendar_slots').select('id');
    const toDelete = (existing || []).map((r) => r.id).filter((id) => !ids.includes(id));
    if (toDelete.length > 0) {
      await sb.from('calendar_slots').delete().in('id', toDelete);
    }
  } catch {
    // Keep localStorage intact
  }
}
