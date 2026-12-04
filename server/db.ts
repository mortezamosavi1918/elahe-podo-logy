import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  Appointment,
  AppointmentStatus,
  Branch,
  ClinicSettings,
  GalleryCategory,
  GalleryItem,
  PublicClinicPayload,
  ServiceItem,
} from '../src/types/clinic.ts';
import type { AdminCredentialRecord } from './auth.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'clinic.db');

export const DEFAULT_SETTINGS: ClinicSettings = {
  clinicName: 'کلینیک تخصصی پودولوژی الهه سعادت‌مندی',
  specialistName: 'الهه سعادت‌مندی',
  specialistTitle: 'پودولوژیست تخصصی (Podologist)',
  whatsappNumber: '989124120929',
  phoneNumber: '09124120929',
  instagramUrl: '',
  instagramDmUrl: '',
  aboutText:
    'کلینیک تخصصی پودولوژی الهه سعادت‌مندی با رویکرد علمی و استانداردهای استریل کلینیکی، خدمات تخصصی تشخیص و مراقبت از ناخن و پوست پا را در دو شعبه آیت‌الله کاشانی و پاسداران ارائه می‌دهد.',
  bookingSlots: ['10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00'],
  updatedAt: new Date().toISOString(),
};

export const DEFAULT_BRANCHES: Branch[] = [
  {
    id: 'kashani',
    name: 'کلینیک آیت‌الله کاشانی',
    areaLabel: 'غرب تهران · محدوده آیت‌الله کاشانی',
    exactAddress: '',
    workingHours: '',
    phoneNumber: '',
    googleMapsUrl: '',
    directionsUrl: '',
    isActive: true,
  },
  {
    id: 'pasdaran',
    name: 'کلینیک پاسداران',
    areaLabel: 'شمال شرق تهران · محدوده پاسداران',
    exactAddress: '',
    workingHours: '',
    phoneNumber: '',
    googleMapsUrl: '',
    directionsUrl: '',
    isActive: true,
  },
];

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'srv_ingrown_orthonyxia',
    title: 'درمان ناخن فرورفته و ارتونیکسی',
    category: 'درمان تخصصی ناخن',
    description:
      'اصلاح غیرجراحی انحنای ناخن و رفع التهاب گوشه‌های ناخن با سیستم‌های استاندارد ارتونیکسی بدون درد و نقاهت طولانی.',
    durationMinutes: 45,
    priceText: 'تعیین پس از ارزیابی حضوری',
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'srv_callus_corn',
    title: 'درمان میخچه، پینه و ترک‌های عمیق پاشنه',
    category: 'مراقبت پوست پا',
    description:
      'پاک‌سازی لایه‌ای و ایمن کراتوز، میخچه‌های فشاری و ترک‌های عمیق پاشنه با ابزارهای استریل و سرم‌های ترمیم‌کننده.',
    durationMinutes: 45,
    priceText: 'تعیین پس از ارزیابی حضوری',
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 'srv_diabetic_foot',
    title: 'مراقبت تخصصی و پیشگیرانه پای دیابتی',
    category: 'پودولوژی بالینی',
    description:
      'پایش دوره‌ای، کوتاهی ایمن ناخن و پیشگیری از زخم‌ها و فشارهای موضعی برای مراجعین دیابتی با پروتکل استریل بیمارستانی.',
    durationMinutes: 50,
    priceText: 'تعیین پس از ارزیابی حضوری',
    sortOrder: 3,
    isActive: true,
  },
  {
    id: 'srv_nail_reconstruction',
    title: 'بازسازی و مراقبت از ناخن‌های آسیب‌دیده و قارچی',
    category: 'ترمیم و بازسازی',
    description:
      'پاک‌سازی تخصصی ناخن‌های تغییرشکل‌یافته، ضخیم یا آسیب‌دیده و بازسازی زیبایی با مواد پزشکی استاندارد.',
    durationMinutes: 60,
    priceText: 'تعیین پس از ارزیابی حضوری',
    sortOrder: 4,
    isActive: true,
  },
  {
    id: 'srv_clinical_pedicure',
    title: 'پودولوژی و پدیکور درمانی استریل',
    category: 'سلامت و زیبایی پا',
    description:
      'مراقبت جامع از سلامت پوست و ناخن پا با تجهیزات اتوکلاوشده، بدون آسیب به بافت زنده و همراه با مشاوره مراقبت خانگی.',
    durationMinutes: 60,
    priceText: 'تعیین پس از ارزیابی حضوری',
    sortOrder: 5,
    isActive: true,
  },
];

export const DEFAULT_GALLERY: GalleryItem[] = [
  {
    id: 'gal_clinic_suite',
    title: 'فضای درمانی استریل و اختصاصی کلینیک',
    category: 'clinic',
    description: 'محیط آرام، مجهز و کاملاً استریل برای ارائه خدمات تخصصی پودولوژی در دو شعبه کلینیک.',
    beforeImageUrl: '',
    afterImageUrl: '',
    singleImageUrl: '/src/assets/images/hero_podology_clinic_1796405332502.jpg',
    consentConfirmed: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'gal_instruments_sterile',
    title: 'تجهیزات دقیق و ابزارهای استریل پودولوژی',
    category: 'clinic',
    description: 'استفاده از ابزارهای تخصصی و سرم‌های مراقبتی با بالاترین استاندارد بهداشت و استریلیزاسیون.',
    beforeImageUrl: '',
    afterImageUrl: '',
    singleImageUrl: '/src/assets/images/podology_instruments_gold_1796405332672.jpg',
    consentConfirmed: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'gal_clinical_care',
    title: 'نتیجه مراقبت تخصصی و ترمیم پوست پا',
    category: 'callus',
    description: 'بازگرداندن لطافت، سلامت و ظاهر طبیعی پوست پا پس از جلسات پودولوژی درمانی (قابل ثبت تصاویر قبل و بعد در پنل مدیر).',
    beforeImageUrl: '',
    afterImageUrl: '',
    singleImageUrl: '/src/assets/images/podology_healthy_care_1796405333390.jpg',
    consentConfirmed: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'gal_workstation',
    title: 'یونیت و میکروموتور تخصصی کلینیکی',
    category: 'ingrown',
    description: 'انجام درمان‌های دقیق ناخن فرورفته و ارتونیکسی بدون درد با تجهیزات تخصصی پودولوژی.',
    beforeImageUrl: '',
    afterImageUrl: '',
    singleImageUrl: '/src/assets/images/podology_suite_station_1796405333897.jpg',
    consentConfirmed: true,
    createdAt: new Date().toISOString(),
  },
];

export function sanitizeSafeUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/')
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export interface CreateAppointmentInput {
  patientName: string;
  patientPhone: string;
  branchId: string;
  serviceId: string;
  appointmentDate: string;
  appointmentTime: string;
  notes: string;
}

export class BookingConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BookingConflictError';
  }
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export interface ClinicDatabase {
  mode: 'sqlite' | 'supabase';
  init(): Promise<void>;
  getPublicPayload(): Promise<PublicClinicPayload>;
  getBookedSlots(branchId: string, date: string): Promise<string[]>;
  createAppointment(input: CreateAppointmentInput): Promise<Appointment>;
  getAllAppointments(): Promise<Appointment[]>;
  updateAppointmentStatus(id: string, status: AppointmentStatus): Promise<Appointment | null>;
  deleteAppointment(id: string): Promise<boolean>;
  updateSettings(patch: Partial<ClinicSettings>): Promise<ClinicSettings>;
  updateBranch(id: string, patch: Partial<Branch>): Promise<Branch | null>;
  getAllServices(): Promise<ServiceItem[]>;
  upsertService(item: Omit<ServiceItem, 'id'> & { id?: string }): Promise<ServiceItem>;
  deleteService(id: string): Promise<boolean>;
  createGalleryItem(item: Omit<GalleryItem, 'id' | 'createdAt'>): Promise<GalleryItem>;
  deleteGalleryItem(id: string): Promise<boolean>;
  getAdminCredential(): Promise<AdminCredentialRecord | null>;
  saveAdminCredential(record: AdminCredentialRecord): Promise<void>;
}

// ============================================================================
// SQLite Implementation (Zero-Config Built-in Node 22 node:sqlite)
// ============================================================================
class SqliteClinicDatabase implements ClinicDatabase {
  mode: 'sqlite' = 'sqlite';
  private db: DatabaseSync;

  constructor() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    this.db = new DatabaseSync(DB_PATH);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
  }

  async init(): Promise<void> {
    this.db.exec(`
      create table if not exists clinic_settings (
        id text primary key,
        clinic_name text not null,
        specialist_name text not null,
        specialist_title text not null,
        whatsapp_number text not null,
        phone_number text not null,
        instagram_url text not null,
        instagram_dm_url text not null,
        about_text text not null,
        booking_slots_json text not null,
        updated_at text not null
      );

      create table if not exists branches (
        id text primary key,
        name text not null,
        area_label text not null,
        exact_address text not null,
        working_hours text not null,
        phone_number text not null,
        google_maps_url text not null,
        directions_url text not null,
        is_active integer not null default 1
      );

      create table if not exists services (
        id text primary key,
        title text not null,
        category text not null,
        description text not null,
        duration_minutes integer not null,
        price_text text not null,
        sort_order integer not null,
        is_active integer not null default 1
      );

      create table if not exists gallery_items (
        id text primary key,
        title text not null,
        category text not null,
        description text not null,
        before_image_url text not null,
        after_image_url text not null,
        single_image_url text not null,
        consent_confirmed integer not null default 0,
        created_at text not null
      );

      create table if not exists appointments (
        id text primary key,
        tracking_code text not null unique,
        patient_name text not null,
        patient_phone text not null,
        branch_id text not null,
        branch_name text not null,
        service_id text not null,
        service_name text not null,
        appointment_date text not null,
        appointment_time text not null,
        notes text not null,
        status text not null,
        created_at text not null,
        updated_at text not null
      );

      create unique index if not exists idx_appointments_active_slot
        on appointments (branch_id, appointment_date, appointment_time)
        where status != 'cancelled';

      create table if not exists admin_credentials (
        id text primary key,
        email text not null,
        password_hash text not null,
        salt text not null,
        created_at text not null
      );
    `);

    const settingsCount = this.db.prepare('select count(*) as c from clinic_settings').get() as { c: number };
    if (settingsCount.c === 0) {
      this.db
        .prepare(
          `insert into clinic_settings (id, clinic_name, specialist_name, specialist_title, whatsapp_number, phone_number, instagram_url, instagram_dm_url, about_text, booking_slots_json, updated_at)
           values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          'main',
          DEFAULT_SETTINGS.clinicName,
          DEFAULT_SETTINGS.specialistName,
          DEFAULT_SETTINGS.specialistTitle,
          DEFAULT_SETTINGS.whatsappNumber,
          DEFAULT_SETTINGS.phoneNumber,
          DEFAULT_SETTINGS.instagramUrl,
          DEFAULT_SETTINGS.instagramDmUrl,
          DEFAULT_SETTINGS.aboutText,
          JSON.stringify(DEFAULT_SETTINGS.bookingSlots),
          DEFAULT_SETTINGS.updatedAt
        );
    }

    const branchCount = this.db.prepare('select count(*) as c from branches').get() as { c: number };
    if (branchCount.c === 0) {
      const stmt = this.db.prepare(
        `insert into branches (id, name, area_label, exact_address, working_hours, phone_number, google_maps_url, directions_url, is_active)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const b of DEFAULT_BRANCHES) {
        stmt.run(
          b.id,
          b.name,
          b.areaLabel,
          b.exactAddress,
          b.workingHours,
          b.phoneNumber,
          b.googleMapsUrl,
          b.directionsUrl,
          b.isActive ? 1 : 0
        );
      }
    }

    const serviceCount = this.db.prepare('select count(*) as c from services').get() as { c: number };
    if (serviceCount.c === 0) {
      const stmt = this.db.prepare(
        `insert into services (id, title, category, description, duration_minutes, price_text, sort_order, is_active)
         values (?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const s of DEFAULT_SERVICES) {
        stmt.run(
          s.id,
          s.title,
          s.category,
          s.description,
          s.durationMinutes,
          s.priceText,
          s.sortOrder,
          s.isActive ? 1 : 0
        );
      }
    }

    const galleryCount = this.db.prepare('select count(*) as c from gallery_items').get() as { c: number };
    if (galleryCount.c === 0) {
      const stmt = this.db.prepare(
        `insert into gallery_items (id, title, category, description, before_image_url, after_image_url, single_image_url, consent_confirmed, created_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const g of DEFAULT_GALLERY) {
        stmt.run(
          g.id,
          g.title,
          g.category,
          g.description,
          g.beforeImageUrl,
          g.afterImageUrl,
          g.singleImageUrl,
          g.consentConfirmed ? 1 : 0,
          g.createdAt
        );
      }
    }
  }

  private mapSettings(row: Record<string, unknown>): ClinicSettings {
    let slots = DEFAULT_SETTINGS.bookingSlots;
    try {
      const parsed = JSON.parse(String(row.booking_slots_json || '[]'));
      if (Array.isArray(parsed) && parsed.length > 0) {
        slots = parsed.map(String);
      }
    } catch {
      slots = DEFAULT_SETTINGS.bookingSlots;
    }
    return {
      clinicName: String(row.clinic_name),
      specialistName: String(row.specialist_name),
      specialistTitle: String(row.specialist_title),
      whatsappNumber: String(row.whatsapp_number),
      phoneNumber: String(row.phone_number),
      instagramUrl: String(row.instagram_url),
      instagramDmUrl: String(row.instagram_dm_url),
      aboutText: String(row.about_text),
      bookingSlots: slots,
      updatedAt: String(row.updated_at),
    };
  }

  private mapBranch(row: Record<string, unknown>): Branch {
    return {
      id: String(row.id),
      name: String(row.name),
      areaLabel: String(row.area_label),
      exactAddress: String(row.exact_address),
      workingHours: String(row.working_hours),
      phoneNumber: String(row.phone_number),
      googleMapsUrl: String(row.google_maps_url),
      directionsUrl: String(row.directions_url),
      isActive: Number(row.is_active) === 1,
    };
  }

  private mapService(row: Record<string, unknown>): ServiceItem {
    return {
      id: String(row.id),
      title: String(row.title),
      category: String(row.category),
      description: String(row.description),
      durationMinutes: Number(row.duration_minutes),
      priceText: String(row.price_text),
      sortOrder: Number(row.sort_order),
      isActive: Number(row.is_active) === 1,
    };
  }

  private mapGallery(row: Record<string, unknown>): GalleryItem {
    return {
      id: String(row.id),
      title: String(row.title),
      category: String(row.category) as GalleryCategory,
      description: String(row.description),
      beforeImageUrl: String(row.before_image_url),
      afterImageUrl: String(row.after_image_url),
      singleImageUrl: String(row.single_image_url),
      consentConfirmed: Number(row.consent_confirmed) === 1,
      createdAt: String(row.created_at),
    };
  }

  private mapAppointment(row: Record<string, unknown>): Appointment {
    return {
      id: String(row.id),
      trackingCode: String(row.tracking_code),
      patientName: String(row.patient_name),
      patientPhone: String(row.patient_phone),
      branchId: String(row.branch_id),
      branchName: String(row.branch_name),
      serviceId: String(row.service_id),
      serviceName: String(row.service_name),
      appointmentDate: String(row.appointment_date),
      appointmentTime: String(row.appointment_time),
      notes: String(row.notes),
      status: String(row.status) as AppointmentStatus,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  async getPublicPayload(): Promise<PublicClinicPayload> {
    const sRow = this.db.prepare("select * from clinic_settings where id = 'main'").get() as Record<string, unknown>;
    const bRows = this.db.prepare('select * from branches order by id asc').all() as Record<string, unknown>[];
    const srvRows = this.db
      .prepare('select * from services where is_active = 1 order by sort_order asc')
      .all() as Record<string, unknown>[];
    const galRows = this.db
      .prepare('select * from gallery_items order by created_at desc')
      .all() as Record<string, unknown>[];

    return {
      settings: this.mapSettings(sRow),
      branches: bRows.map((r) => this.mapBranch(r)),
      services: srvRows.map((r) => this.mapService(r)),
      gallery: galRows.map((r) => this.mapGallery(r)),
    };
  }

  async getBookedSlots(branchId: string, date: string): Promise<string[]> {
    const rows = this.db
      .prepare(
        `select appointment_time from appointments
         where branch_id = ? and appointment_date = ? and status != 'cancelled'`
      )
      .all(branchId, date) as { appointment_time: string }[];
    return rows.map((r) => r.appointment_time);
  }

  async createAppointment(input: CreateAppointmentInput): Promise<Appointment> {
    const branchRow = this.db.prepare('select * from branches where id = ?').get(input.branchId) as
      | Record<string, unknown>
      | undefined;
    if (!branchRow) {
      throw new ValidationError('شعبه انتخاب‌شده معتبر نیست.');
    }
    const branch = this.mapBranch(branchRow);

    const serviceRow = this.db
      .prepare('select * from services where id = ? and is_active = 1')
      .get(input.serviceId) as Record<string, unknown> | undefined;
    if (!serviceRow) {
      throw new ValidationError('خدمت انتخاب‌شده معتبر نیست.');
    }
    const service = this.mapService(serviceRow);

    const existingSlot = this.db
      .prepare(
        `select id from appointments
         where branch_id = ? and appointment_date = ? and appointment_time = ? and status != 'cancelled'`
      )
      .get(input.branchId, input.appointmentDate, input.appointmentTime);
    if (existingSlot) {
      throw new BookingConflictError('این ساعت در شعبه انتخابی قبلاً رزرو شده است. لطفاً زمان دیگری انتخاب کنید.');
    }

    const existingPatient = this.db
      .prepare(
        `select id from appointments
         where patient_phone = ? and branch_id = ? and appointment_date = ? and status != 'cancelled'`
      )
      .get(input.patientPhone, input.branchId, input.appointmentDate);
    if (existingPatient) {
      throw new BookingConflictError(
        'برای این شماره تماس در تاریخ و شعبه انتخاب‌شده قبلاً نوبت فعالی ثبت شده است.'
      );
    }

    const now = new Date().toISOString();
    const id = `apt_${crypto.randomUUID()}`;
    const trackingCode = `ES-${crypto.randomInt(10000, 99999)}`;

    try {
      this.db
        .prepare(
          `insert into appointments (id, tracking_code, patient_name, patient_phone, branch_id, branch_name, service_id, service_name, appointment_date, appointment_time, notes, status, created_at, updated_at)
           values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          id,
          trackingCode,
          input.patientName,
          input.patientPhone,
          branch.id,
          branch.name,
          service.id,
          service.title,
          input.appointmentDate,
          input.appointmentTime,
          input.notes,
          'pending',
          now,
          now
        );
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('UNIQUE')) {
        throw new BookingConflictError('این بازه زمانی هم‌اکنون رزرو شد. لطفاً ساعت دیگری انتخاب کنید.');
      }
      throw err;
    }

    const inserted = this.db.prepare('select * from appointments where id = ?').get(id) as Record<string, unknown>;
    return this.mapAppointment(inserted);
  }

  async getAllAppointments(): Promise<Appointment[]> {
    const rows = this.db
      .prepare('select * from appointments order by appointment_date desc, appointment_time asc, created_at desc')
      .all() as Record<string, unknown>[];
    return rows.map((r) => this.mapAppointment(r));
  }

  async updateAppointmentStatus(id: string, status: AppointmentStatus): Promise<Appointment | null> {
    const now = new Date().toISOString();
    const result = this.db
      .prepare('update appointments set status = ?, updated_at = ? where id = ?')
      .run(status, now, id);
    if (result.changes === 0) return null;
    const row = this.db.prepare('select * from appointments where id = ?').get(id) as Record<string, unknown>;
    return this.mapAppointment(row);
  }

  async deleteAppointment(id: string): Promise<boolean> {
    const result = this.db.prepare('delete from appointments where id = ?').run(id);
    return result.changes > 0;
  }

  async updateSettings(patch: Partial<ClinicSettings>): Promise<ClinicSettings> {
    const currentRow = this.db
      .prepare("select * from clinic_settings where id = 'main'")
      .get() as Record<string, unknown>;
    const current = this.mapSettings(currentRow);

    const next: ClinicSettings = {
      clinicName: (patch.clinicName ?? current.clinicName).trim().slice(0, 120) || current.clinicName,
      specialistName: (patch.specialistName ?? current.specialistName).trim().slice(0, 80) || current.specialistName,
      specialistTitle: (patch.specialistTitle ?? current.specialistTitle).trim().slice(0, 120) || current.specialistTitle,
      whatsappNumber: (patch.whatsappNumber ?? current.whatsappNumber).replace(/[^\d+]/g, '').slice(0, 20),
      phoneNumber: (patch.phoneNumber ?? current.phoneNumber).replace(/[^\d+\-\s]/g, '').slice(0, 25),
      instagramUrl: sanitizeSafeUrl(patch.instagramUrl ?? current.instagramUrl),
      instagramDmUrl: sanitizeSafeUrl(patch.instagramDmUrl ?? current.instagramDmUrl),
      aboutText: (patch.aboutText ?? current.aboutText).trim().slice(0, 1000),
      bookingSlots:
        Array.isArray(patch.bookingSlots) && patch.bookingSlots.length > 0
          ? patch.bookingSlots
              .map((s) => String(s).trim())
              .filter((s) => /^\d{2}:\d{2}$/.test(s))
              .slice(0, 24)
          : current.bookingSlots,
      updatedAt: new Date().toISOString(),
    };

    this.db
      .prepare(
        `update clinic_settings
         set clinic_name = ?, specialist_name = ?, specialist_title = ?, whatsapp_number = ?, phone_number = ?, instagram_url = ?, instagram_dm_url = ?, about_text = ?, booking_slots_json = ?, updated_at = ?
         where id = 'main'`
      )
      .run(
        next.clinicName,
        next.specialistName,
        next.specialistTitle,
        next.whatsappNumber,
        next.phoneNumber,
        next.instagramUrl,
        next.instagramDmUrl,
        next.aboutText,
        JSON.stringify(next.bookingSlots),
        next.updatedAt
      );

    return next;
  }

  async updateBranch(id: string, patch: Partial<Branch>): Promise<Branch | null> {
    const row = this.db.prepare('select * from branches where id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!row) return null;
    const current = this.mapBranch(row);
    const next: Branch = {
      id: current.id,
      name: (patch.name ?? current.name).trim().slice(0, 100) || current.name,
      areaLabel: (patch.areaLabel ?? current.areaLabel).trim().slice(0, 120) || current.areaLabel,
      exactAddress: (patch.exactAddress ?? current.exactAddress).trim().slice(0, 300),
      workingHours: (patch.workingHours ?? current.workingHours).trim().slice(0, 150),
      phoneNumber: (patch.phoneNumber ?? current.phoneNumber).replace(/[^\d+\-\s]/g, '').slice(0, 25),
      googleMapsUrl: sanitizeSafeUrl(patch.googleMapsUrl ?? current.googleMapsUrl),
      directionsUrl: sanitizeSafeUrl(patch.directionsUrl ?? current.directionsUrl),
      isActive: patch.isActive !== undefined ? Boolean(patch.isActive) : current.isActive,
    };

    this.db
      .prepare(
        `update branches
         set name = ?, area_label = ?, exact_address = ?, working_hours = ?, phone_number = ?, google_maps_url = ?, directions_url = ?, is_active = ?
         where id = ?`
      )
      .run(
        next.name,
        next.areaLabel,
        next.exactAddress,
        next.workingHours,
        next.phoneNumber,
        next.googleMapsUrl,
        next.directionsUrl,
        next.isActive ? 1 : 0,
        id
      );

    return next;
  }

  async getAllServices(): Promise<ServiceItem[]> {
    const rows = this.db.prepare('select * from services order by sort_order asc').all() as Record<
      string,
      unknown
    >[];
    return rows.map((r) => this.mapService(r));
  }

  async upsertService(item: Omit<ServiceItem, 'id'> & { id?: string }): Promise<ServiceItem> {
    const id = item.id && item.id.trim() ? item.id.trim() : `srv_${crypto.randomUUID().slice(0, 8)}`;
    const existing = this.db.prepare('select id from services where id = ?').get(id);
    const title = item.title.trim().slice(0, 120);
    const category = item.category.trim().slice(0, 80);
    const description = item.description.trim().slice(0, 500);
    const durationMinutes = Math.max(15, Math.min(240, Number(item.durationMinutes) || 45));
    const priceText = item.priceText.trim().slice(0, 80) || 'تعیین پس از ارزیابی حضوری';
    const sortOrder = Number(item.sortOrder) || 10;
    const isActive = item.isActive !== false;

    if (existing) {
      this.db
        .prepare(
          `update services
           set title = ?, category = ?, description = ?, duration_minutes = ?, price_text = ?, sort_order = ?, is_active = ?
           where id = ?`
        )
        .run(title, category, description, durationMinutes, priceText, sortOrder, isActive ? 1 : 0, id);
    } else {
      this.db
        .prepare(
          `insert into services (id, title, category, description, duration_minutes, price_text, sort_order, is_active)
           values (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(id, title, category, description, durationMinutes, priceText, sortOrder, isActive ? 1 : 0);
    }
    const row = this.db.prepare('select * from services where id = ?').get(id) as Record<string, unknown>;
    return this.mapService(row);
  }

  async deleteService(id: string): Promise<boolean> {
    const result = this.db.prepare('delete from services where id = ?').run(id);
    return result.changes > 0;
  }

  async createGalleryItem(item: Omit<GalleryItem, 'id' | 'createdAt'>): Promise<GalleryItem> {
    const id = `gal_${crypto.randomUUID().slice(0, 8)}`;
    const createdAt = new Date().toISOString();
    const beforeImageUrl = sanitizeSafeUrl(item.beforeImageUrl);
    const afterImageUrl = sanitizeSafeUrl(item.afterImageUrl);
    const singleImageUrl = sanitizeSafeUrl(item.singleImageUrl);

    if (!singleImageUrl && !(beforeImageUrl && afterImageUrl)) {
      throw new ValidationError('حداقل یک تصویر معتبر یا جفت تصویر قبل و بعد وارد کنید.');
    }

    this.db
      .prepare(
        `insert into gallery_items (id, title, category, description, before_image_url, after_image_url, single_image_url, consent_confirmed, created_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        item.title.trim().slice(0, 140),
        item.category,
        item.description.trim().slice(0, 400),
        beforeImageUrl,
        afterImageUrl,
        singleImageUrl,
        item.consentConfirmed ? 1 : 0,
        createdAt
      );

    const row = this.db.prepare('select * from gallery_items where id = ?').get(id) as Record<string, unknown>;
    return this.mapGallery(row);
  }

  async deleteGalleryItem(id: string): Promise<boolean> {
    const result = this.db.prepare('delete from gallery_items where id = ?').run(id);
    return result.changes > 0;
  }

  async getAdminCredential(): Promise<AdminCredentialRecord | null> {
    const row = this.db.prepare("select * from admin_credentials where id = 'primary'").get() as
      | Record<string, unknown>
      | undefined;
    if (!row) return null;
    return {
      email: String(row.email),
      passwordHash: String(row.password_hash),
      salt: String(row.salt),
      createdAt: String(row.created_at),
    };
  }

  async saveAdminCredential(record: AdminCredentialRecord): Promise<void> {
    this.db
      .prepare(
        `insert into admin_credentials (id, email, password_hash, salt, created_at)
         values ('primary', ?, ?, ?, ?)
         on conflict(id) do update set email = excluded.email, password_hash = excluded.password_hash, salt = excluded.salt`
      )
      .run(record.email, record.passwordHash, record.salt, record.createdAt);
  }
}

// ============================================================================
// Supabase PostgreSQL Implementation (Activated when SUPABASE_URL & KEY exist)
// ============================================================================
class SupabaseClinicDatabase implements ClinicDatabase {
  mode: 'supabase' = 'supabase';
  private client: SupabaseClient;

  constructor(url: string, serviceRoleKey: string) {
    this.client = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  async init(): Promise<void> {
    const { data: settings } = await this.client
      .from('clinic_settings')
      .select('id')
      .eq('id', 'main')
      .maybeSingle();

    if (!settings) {
      await this.client.from('clinic_settings').insert({
        id: 'main',
        clinic_name: DEFAULT_SETTINGS.clinicName,
        specialist_name: DEFAULT_SETTINGS.specialistName,
        specialist_title: DEFAULT_SETTINGS.specialistTitle,
        whatsapp_number: DEFAULT_SETTINGS.whatsappNumber,
        phone_number: DEFAULT_SETTINGS.phoneNumber,
        instagram_url: DEFAULT_SETTINGS.instagramUrl,
        instagram_dm_url: DEFAULT_SETTINGS.instagramDmUrl,
        about_text: DEFAULT_SETTINGS.aboutText,
        booking_slots: DEFAULT_SETTINGS.bookingSlots,
        updated_at: DEFAULT_SETTINGS.updatedAt,
      });
    }

    const { data: branches } = await this.client.from('branches').select('id');
    if (!branches || branches.length === 0) {
      await this.client.from('branches').insert(
        DEFAULT_BRANCHES.map((b) => ({
          id: b.id,
          name: b.name,
          area_label: b.areaLabel,
          exact_address: b.exactAddress,
          working_hours: b.workingHours,
          phone_number: b.phoneNumber,
          google_maps_url: b.googleMapsUrl,
          directions_url: b.directionsUrl,
          is_active: b.isActive,
        }))
      );
    }

    const { data: services } = await this.client.from('services').select('id');
    if (!services || services.length === 0) {
      await this.client.from('services').insert(
        DEFAULT_SERVICES.map((s) => ({
          id: s.id,
          title: s.title,
          category: s.category,
          description: s.description,
          duration_minutes: s.durationMinutes,
          price_text: s.priceText,
          sort_order: s.sortOrder,
          is_active: s.isActive,
        }))
      );
    }

    const { data: gallery } = await this.client.from('gallery_items').select('id');
    if (!gallery || gallery.length === 0) {
      await this.client.from('gallery_items').insert(
        DEFAULT_GALLERY.map((g) => ({
          id: g.id,
          title: g.title,
          category: g.category,
          description: g.description,
          before_image_url: g.beforeImageUrl,
          after_image_url: g.afterImageUrl,
          single_image_url: g.singleImageUrl,
          consent_confirmed: g.consentConfirmed,
          created_at: g.createdAt,
        }))
      );
    }
  }

  private mapSettings(r: Record<string, unknown>): ClinicSettings {
    return {
      clinicName: String(r.clinic_name),
      specialistName: String(r.specialist_name),
      specialistTitle: String(r.specialist_title),
      whatsappNumber: String(r.whatsapp_number),
      phoneNumber: String(r.phone_number),
      instagramUrl: String(r.instagram_url),
      instagramDmUrl: String(r.instagram_dm_url),
      aboutText: String(r.about_text),
      bookingSlots: Array.isArray(r.booking_slots) ? r.booking_slots.map(String) : DEFAULT_SETTINGS.bookingSlots,
      updatedAt: String(r.updated_at),
    };
  }

  private mapBranch(r: Record<string, unknown>): Branch {
    return {
      id: String(r.id),
      name: String(r.name),
      areaLabel: String(r.area_label),
      exactAddress: String(r.exact_address),
      workingHours: String(r.working_hours),
      phoneNumber: String(r.phone_number),
      googleMapsUrl: String(r.google_maps_url),
      directionsUrl: String(r.directions_url),
      isActive: Boolean(r.is_active),
    };
  }

  private mapService(r: Record<string, unknown>): ServiceItem {
    return {
      id: String(r.id),
      title: String(r.title),
      category: String(r.category),
      description: String(r.description),
      durationMinutes: Number(r.duration_minutes),
      priceText: String(r.price_text),
      sortOrder: Number(r.sort_order),
      isActive: Boolean(r.is_active),
    };
  }

  private mapGallery(r: Record<string, unknown>): GalleryItem {
    return {
      id: String(r.id),
      title: String(r.title),
      category: String(r.category) as GalleryCategory,
      description: String(r.description),
      beforeImageUrl: String(r.before_image_url),
      afterImageUrl: String(r.after_image_url),
      singleImageUrl: String(r.single_image_url),
      consentConfirmed: Boolean(r.consent_confirmed),
      createdAt: String(r.created_at),
    };
  }

  private mapAppointment(r: Record<string, unknown>): Appointment {
    return {
      id: String(r.id),
      trackingCode: String(r.tracking_code),
      patientName: String(r.patient_name),
      patientPhone: String(r.patient_phone),
      branchId: String(r.branch_id),
      branchName: String(r.branch_name),
      serviceId: String(r.service_id),
      serviceName: String(r.service_name),
      appointmentDate: String(r.appointment_date),
      appointmentTime: String(r.appointment_time),
      notes: String(r.notes),
      status: String(r.status) as AppointmentStatus,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  }

  async getPublicPayload(): Promise<PublicClinicPayload> {
    const [{ data: s }, { data: b }, { data: srv }, { data: gal }] = await Promise.all([
      this.client.from('clinic_settings').select('*').eq('id', 'main').single(),
      this.client.from('branches').select('*').order('id', { ascending: true }),
      this.client.from('services').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
      this.client.from('gallery_items').select('*').order('created_at', { ascending: false }),
    ]);

    return {
      settings: s ? this.mapSettings(s) : DEFAULT_SETTINGS,
      branches: (b || []).map((r) => this.mapBranch(r)),
      services: (srv || []).map((r) => this.mapService(r)),
      gallery: (gal || []).map((r) => this.mapGallery(r)),
    };
  }

  async getBookedSlots(branchId: string, date: string): Promise<string[]> {
    const { data } = await this.client
      .from('appointments')
      .select('appointment_time')
      .eq('branch_id', branchId)
      .eq('appointment_date', date)
      .neq('status', 'cancelled');
    return (data || []).map((r) => String(r.appointment_time));
  }

  async createAppointment(input: CreateAppointmentInput): Promise<Appointment> {
    const { data: branchRow } = await this.client
      .from('branches')
      .select('*')
      .eq('id', input.branchId)
      .maybeSingle();
    if (!branchRow) throw new ValidationError('شعبه انتخاب‌شده معتبر نیست.');

    const { data: serviceRow } = await this.client
      .from('services')
      .select('*')
      .eq('id', input.serviceId)
      .eq('is_active', true)
      .maybeSingle();
    if (!serviceRow) throw new ValidationError('خدمت انتخاب‌شده معتبر نیست.');

    const { data: slotCheck } = await this.client
      .from('appointments')
      .select('id')
      .eq('branch_id', input.branchId)
      .eq('appointment_date', input.appointmentDate)
      .eq('appointment_time', input.appointmentTime)
      .neq('status', 'cancelled')
      .maybeSingle();
    if (slotCheck) {
      throw new BookingConflictError('این ساعت در شعبه انتخابی قبلاً رزرو شده است. لطفاً زمان دیگری انتخاب کنید.');
    }

    const { data: phoneCheck } = await this.client
      .from('appointments')
      .select('id')
      .eq('patient_phone', input.patientPhone)
      .eq('branch_id', input.branchId)
      .eq('appointment_date', input.appointmentDate)
      .neq('status', 'cancelled')
      .maybeSingle();
    if (phoneCheck) {
      throw new BookingConflictError('برای این شماره تماس در تاریخ و شعبه انتخاب‌شده قبلاً نوبت فعالی ثبت شده است.');
    }

    const now = new Date().toISOString();
    const id = `apt_${crypto.randomUUID()}`;
    const trackingCode = `ES-${crypto.randomInt(10000, 99999)}`;

    const { data, error } = await this.client
      .from('appointments')
      .insert({
        id,
        tracking_code: trackingCode,
        patient_name: input.patientName,
        patient_phone: input.patientPhone,
        branch_id: branchRow.id,
        branch_name: branchRow.name,
        service_id: serviceRow.id,
        service_name: serviceRow.title,
        appointment_date: input.appointmentDate,
        appointment_time: input.appointmentTime,
        notes: input.notes,
        status: 'pending',
        created_at: now,
        updated_at: now,
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new BookingConflictError('این بازه زمانی هم‌اکنون رزرو شد. لطفاً ساعت دیگری انتخاب کنید.');
      }
      throw new Error(error.message);
    }

    return this.mapAppointment(data);
  }

  async getAllAppointments(): Promise<Appointment[]> {
    const { data } = await this.client
      .from('appointments')
      .select('*')
      .order('appointment_date', { ascending: false })
      .order('appointment_time', { ascending: true });
    return (data || []).map((r) => this.mapAppointment(r));
  }

  async updateAppointmentStatus(id: string, status: AppointmentStatus): Promise<Appointment | null> {
    const { data } = await this.client
      .from('appointments')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .maybeSingle();
    return data ? this.mapAppointment(data) : null;
  }

  async deleteAppointment(id: string): Promise<boolean> {
    const { error } = await this.client.from('appointments').delete().eq('id', id);
    return !error;
  }

  async updateSettings(patch: Partial<ClinicSettings>): Promise<ClinicSettings> {
    const { data: current } = await this.client.from('clinic_settings').select('*').eq('id', 'main').single();
    const mapped = current ? this.mapSettings(current) : DEFAULT_SETTINGS;
    const next: ClinicSettings = {
      clinicName: (patch.clinicName ?? mapped.clinicName).trim().slice(0, 120) || mapped.clinicName,
      specialistName: (patch.specialistName ?? mapped.specialistName).trim().slice(0, 80) || mapped.specialistName,
      specialistTitle: (patch.specialistTitle ?? mapped.specialistTitle).trim().slice(0, 120) || mapped.specialistTitle,
      whatsappNumber: (patch.whatsappNumber ?? mapped.whatsappNumber).replace(/[^\d+]/g, '').slice(0, 20),
      phoneNumber: (patch.phoneNumber ?? mapped.phoneNumber).replace(/[^\d+\-\s]/g, '').slice(0, 25),
      instagramUrl: sanitizeSafeUrl(patch.instagramUrl ?? mapped.instagramUrl),
      instagramDmUrl: sanitizeSafeUrl(patch.instagramDmUrl ?? mapped.instagramDmUrl),
      aboutText: (patch.aboutText ?? mapped.aboutText).trim().slice(0, 1000),
      bookingSlots:
        Array.isArray(patch.bookingSlots) && patch.bookingSlots.length > 0
          ? patch.bookingSlots
              .map((s) => String(s).trim())
              .filter((s) => /^\d{2}:\d{2}$/.test(s))
              .slice(0, 24)
          : mapped.bookingSlots,
      updatedAt: new Date().toISOString(),
    };

    await this.client
      .from('clinic_settings')
      .update({
        clinic_name: next.clinicName,
        specialist_name: next.specialistName,
        specialist_title: next.specialistTitle,
        whatsapp_number: next.whatsappNumber,
        phone_number: next.phoneNumber,
        instagram_url: next.instagramUrl,
        instagram_dm_url: next.instagramDmUrl,
        about_text: next.aboutText,
        booking_slots: next.bookingSlots,
        updated_at: next.updatedAt,
      })
      .eq('id', 'main');

    return next;
  }

  async updateBranch(id: string, patch: Partial<Branch>): Promise<Branch | null> {
    const { data: row } = await this.client.from('branches').select('*').eq('id', id).maybeSingle();
    if (!row) return null;
    const current = this.mapBranch(row);
    const next: Branch = {
      id: current.id,
      name: (patch.name ?? current.name).trim().slice(0, 100) || current.name,
      areaLabel: (patch.areaLabel ?? current.areaLabel).trim().slice(0, 120) || current.areaLabel,
      exactAddress: (patch.exactAddress ?? current.exactAddress).trim().slice(0, 300),
      workingHours: (patch.workingHours ?? current.workingHours).trim().slice(0, 150),
      phoneNumber: (patch.phoneNumber ?? current.phoneNumber).replace(/[^\d+\-\s]/g, '').slice(0, 25),
      googleMapsUrl: sanitizeSafeUrl(patch.googleMapsUrl ?? current.googleMapsUrl),
      directionsUrl: sanitizeSafeUrl(patch.directionsUrl ?? current.directionsUrl),
      isActive: patch.isActive !== undefined ? Boolean(patch.isActive) : current.isActive,
    };

    await this.client
      .from('branches')
      .update({
        name: next.name,
        area_label: next.areaLabel,
        exact_address: next.exactAddress,
        working_hours: next.workingHours,
        phone_number: next.phoneNumber,
        google_maps_url: next.googleMapsUrl,
        directions_url: next.directionsUrl,
        is_active: next.isActive,
      })
      .eq('id', id);

    return next;
  }

  async getAllServices(): Promise<ServiceItem[]> {
    const { data } = await this.client.from('services').select('*').order('sort_order', { ascending: true });
    return (data || []).map((r) => this.mapService(r));
  }

  async upsertService(item: Omit<ServiceItem, 'id'> & { id?: string }): Promise<ServiceItem> {
    const id = item.id && item.id.trim() ? item.id.trim() : `srv_${crypto.randomUUID().slice(0, 8)}`;
    const payload = {
      id,
      title: item.title.trim().slice(0, 120),
      category: item.category.trim().slice(0, 80),
      description: item.description.trim().slice(0, 500),
      duration_minutes: Math.max(15, Math.min(240, Number(item.durationMinutes) || 45)),
      price_text: item.priceText.trim().slice(0, 80) || 'تعیین پس از ارزیابی حضوری',
      sort_order: Number(item.sortOrder) || 10,
      is_active: item.isActive !== false,
    };
    const { data, error } = await this.client.from('services').upsert(payload).select().single();
    if (error) throw new Error(error.message);
    return this.mapService(data);
  }

  async deleteService(id: string): Promise<boolean> {
    const { error } = await this.client.from('services').delete().eq('id', id);
    return !error;
  }

  async createGalleryItem(item: Omit<GalleryItem, 'id' | 'createdAt'>): Promise<GalleryItem> {
    const id = `gal_${crypto.randomUUID().slice(0, 8)}`;
    const createdAt = new Date().toISOString();
    const beforeImageUrl = sanitizeSafeUrl(item.beforeImageUrl);
    const afterImageUrl = sanitizeSafeUrl(item.afterImageUrl);
    const singleImageUrl = sanitizeSafeUrl(item.singleImageUrl);

    if (!singleImageUrl && !(beforeImageUrl && afterImageUrl)) {
      throw new ValidationError('حداقل یک تصویر معتبر یا جفت تصویر قبل و بعد وارد کنید.');
    }

    const { data, error } = await this.client
      .from('gallery_items')
      .insert({
        id,
        title: item.title.trim().slice(0, 140),
        category: item.category,
        description: item.description.trim().slice(0, 400),
        before_image_url: beforeImageUrl,
        after_image_url: afterImageUrl,
        single_image_url: singleImageUrl,
        consent_confirmed: Boolean(item.consentConfirmed),
        created_at: createdAt,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return this.mapGallery(data);
  }

  async deleteGalleryItem(id: string): Promise<boolean> {
    const { error } = await this.client.from('gallery_items').delete().eq('id', id);
    return !error;
  }

  async getAdminCredential(): Promise<AdminCredentialRecord | null> {
    const { data } = await this.client.from('admin_credentials').select('*').eq('id', 'primary').maybeSingle();
    if (!data) return null;
    return {
      email: String(data.email),
      passwordHash: String(data.password_hash),
      salt: String(data.salt),
      createdAt: String(data.created_at),
    };
  }

  async saveAdminCredential(record: AdminCredentialRecord): Promise<void> {
    await this.client.from('admin_credentials').upsert({
      id: 'primary',
      email: record.email,
      password_hash: record.passwordHash,
      salt: record.salt,
      created_at: record.createdAt,
    });
  }
}

export function createClinicDatabase(): ClinicDatabase {
  const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
  const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (supabaseUrl && supabaseKey) {
    return new SupabaseClinicDatabase(supabaseUrl, supabaseKey);
  }
  return new SqliteClinicDatabase();
}
