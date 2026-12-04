import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  extractBearerToken,
  getEnvAdminConfig,
  hashPassword,
  issueSessionToken,
  requireAdminAuth,
  revokeSessionToken,
  safeCompareStrings,
  verifyPassword,
} from './server/auth.ts';
import { BookingConflictError, createClinicDatabase, ValidationError } from './server/db.ts';
import type { AppointmentStatus, GalleryCategory } from './src/types/clinic.ts';
import { isValidIranMobile, normalizeIranMobile } from './src/utils/jalali.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const UPLOADS_DIR = path.resolve(process.cwd(), 'data', 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_STATUSES: AppointmentStatus[] = ['pending', 'confirmed', 'completed', 'cancelled'];
const ALLOWED_GALLERY_CATEGORIES: GalleryCategory[] = [
  'ingrown',
  'callus',
  'diabetic',
  'reconstruction',
  'clinic',
];

async function startServer() {
  const db = createClinicDatabase();
  await db.init();

  const app = express();
  app.use(express.json({ limit: '6mb' }));

  // Serve uploaded gallery images safely
  app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d', index: false }));

  // ---------------------------------------------------------------------------
  // Public Clinic Endpoints (No Customer PII Exposed)
  // ---------------------------------------------------------------------------
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, database: db.mode });
  });

  app.get('/api/clinic', async (_req, res) => {
    try {
      const payload = await db.getPublicPayload();
      res.json(payload);
    } catch (err) {
      console.error('GET /api/clinic failed:', err);
      res.status(500).json({ error: 'خطا در دریافت اطلاعات کلینیک.' });
    }
  });

  app.get('/api/availability', async (req, res) => {
    try {
      const branchId = String(req.query.branchId || '').trim();
      const date = String(req.query.date || '').trim();
      if (!branchId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        res.status(400).json({ error: 'شناسه شعبه یا تاریخ نامعتبر است.' });
        return;
      }
      const bookedTimes = await db.getBookedSlots(branchId, date);
      res.json({ bookedTimes });
    } catch (err) {
      console.error('GET /api/availability failed:', err);
      res.status(500).json({ error: 'خطا در بررسی زمان‌های آزاد.' });
    }
  });

  app.post('/api/appointments', async (req, res) => {
    try {
      const patientName = String(req.body?.patientName || '').trim();
      const rawPhone = String(req.body?.patientPhone || '').trim();
      const branchId = String(req.body?.branchId || '').trim();
      const serviceId = String(req.body?.serviceId || '').trim();
      const appointmentDate = String(req.body?.appointmentDate || '').trim();
      const appointmentTime = String(req.body?.appointmentTime || '').trim();
      const notes = String(req.body?.notes || '').trim().slice(0, 400);

      if (patientName.length < 3 || patientName.length > 80) {
        res.status(400).json({ error: 'لطفاً نام و نام خانوادگی معتبر وارد کنید (حداقل ۳ کاراکتر).' });
        return;
      }

      const normalizedPhone = normalizeIranMobile(rawPhone);
      if (!isValidIranMobile(normalizedPhone)) {
        res.status(400).json({ error: 'شماره موبایل معتبر وارد کنید (مثال: 09123456789).' });
        return;
      }

      if (!/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)) {
        res.status(400).json({ error: 'تاریخ نوبت معتبر نیست.' });
        return;
      }

      const todayIso = new Date().toISOString().slice(0, 10);
      if (appointmentDate < todayIso) {
        res.status(400).json({ error: 'امکان ثبت نوبت برای تاریخ‌های گذشته وجود ندارد.' });
        return;
      }

      if (!/^\d{2}:\d{2}$/.test(appointmentTime)) {
        res.status(400).json({ error: 'ساعت نوبت معتبر نیست.' });
        return;
      }

      const created = await db.createAppointment({
        patientName,
        patientPhone: normalizedPhone,
        branchId,
        serviceId,
        appointmentDate,
        appointmentTime,
        notes,
      });

      res.status(201).json({
        appointment: {
          id: created.id,
          trackingCode: created.trackingCode,
          branchName: created.branchName,
          serviceName: created.serviceName,
          appointmentDate: created.appointmentDate,
          appointmentTime: created.appointmentTime,
          status: created.status,
        },
      });
    } catch (err) {
      if (err instanceof BookingConflictError) {
        res.status(409).json({ error: err.message });
        return;
      }
      if (err instanceof ValidationError) {
        res.status(400).json({ error: err.message });
        return;
      }
      console.error('POST /api/appointments failed:', err);
      res.status(500).json({ error: 'خطا در ثبت نوبت. لطفاً دوباره تلاش کنید.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Admin Authentication Routes
  // ---------------------------------------------------------------------------
  app.get('/api/admin/auth/status', async (_req, res) => {
    try {
      const envAdmin = getEnvAdminConfig();
      const stored = await db.getAdminCredential();
      res.json({
        hasEnvAdmin: Boolean(envAdmin),
        isClaimed: Boolean(stored),
        adminEmail: envAdmin ? envAdmin.email : stored ? stored.email : null,
      });
    } catch (err) {
      console.error('GET /api/admin/auth/status failed:', err);
      res.status(500).json({ error: 'خطا در بررسی وضعیت احراز هویت مدیر.' });
    }
  });

  app.post('/api/admin/bootstrap', async (req, res) => {
    try {
      const envAdmin = getEnvAdminConfig();
      if (envAdmin) {
        res.status(403).json({
          error: 'حساب مدیر از طریق متغیرهای محیطی سرور پیکربندی شده است.',
        });
        return;
      }

      const existing = await db.getAdminCredential();
      if (existing) {
        res.status(403).json({
          error: 'حساب مدیر قبلاً ثبت شده است. لطفاً با ایمیل و رمز عبور وارد شوید.',
        });
        return;
      }

      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'لطفاً یک ایمیل معتبر وارد کنید.' });
        return;
      }
      if (password.length < 8 || password.length > 128) {
        res.status(400).json({ error: 'رمز عبور مدیر باید حداقل ۸ کاراکتر باشد.' });
        return;
      }

      const { hash, salt } = hashPassword(password);
      await db.saveAdminCredential({
        email,
        passwordHash: hash,
        salt,
        createdAt: new Date().toISOString(),
      });

      const token = issueSessionToken(email);
      res.status(201).json({ token, email });
    } catch (err) {
      console.error('POST /api/admin/bootstrap failed:', err);
      res.status(500).json({ error: 'خطا در ایجاد حساب مدیر.' });
    }
  });

  app.post('/api/admin/login', async (req, res) => {
    try {
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');
      if (!email || !password) {
        res.status(400).json({ error: 'ایمیل و رمز عبور الزامی است.' });
        return;
      }

      const envAdmin = getEnvAdminConfig();
      if (envAdmin) {
        const emailMatch = safeCompareStrings(email, envAdmin.email);
        const passMatch = safeCompareStrings(password, envAdmin.passcode);
        if (!emailMatch || !passMatch) {
          res.status(401).json({ error: 'ایمیل یا رمز عبور مدیر نادرست است.' });
          return;
        }
        const token = issueSessionToken(envAdmin.email);
        res.json({ token, email: envAdmin.email });
        return;
      }

      const stored = await db.getAdminCredential();
      if (!stored) {
        res.status(400).json({ error: 'هنوز حساب مدیری تعریف نشده است. ابتدا رمز مدیر را تنظیم کنید.' });
        return;
      }

      const emailMatch = safeCompareStrings(email, stored.email.toLowerCase());
      const passMatch = verifyPassword(password, stored.passwordHash, stored.salt);
      if (!emailMatch || !passMatch) {
        res.status(401).json({ error: 'ایمیل یا رمز عبور مدیر نادرست است.' });
        return;
      }

      const token = issueSessionToken(stored.email);
      res.json({ token, email: stored.email });
    } catch (err) {
      console.error('POST /api/admin/login failed:', err);
      res.status(500).json({ error: 'خطا در ورود به پنل مدیریت.' });
    }
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) revokeSessionToken(token);
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // Protected Admin Endpoints (Strict Bearer Auth Required)
  // ---------------------------------------------------------------------------
  app.get('/api/admin/dashboard', requireAdminAuth, async (_req, res) => {
    try {
      const [publicData, appointments, services] = await Promise.all([
        db.getPublicPayload(),
        db.getAllAppointments(),
        db.getAllServices(),
      ]);
      res.json({
        databaseMode: db.mode,
        settings: publicData.settings,
        branches: publicData.branches,
        services,
        gallery: publicData.gallery,
        appointments,
      });
    } catch (err) {
      console.error('GET /api/admin/dashboard failed:', err);
      res.status(500).json({ error: 'خطا در بارگذاری داشبورد مدیریت.' });
    }
  });

  app.patch('/api/admin/appointments/:id', requireAdminAuth, async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      const status = String(req.body?.status || '').trim() as AppointmentStatus;
      if (!ALLOWED_STATUSES.includes(status)) {
        res.status(400).json({ error: 'وضعیت نوبت نامعتبر است.' });
        return;
      }
      const updated = await db.updateAppointmentStatus(id, status);
      if (!updated) {
        res.status(404).json({ error: 'نوبت مورد نظر یافت نشد.' });
        return;
      }
      res.json({ appointment: updated });
    } catch (err) {
      console.error('PATCH /api/admin/appointments failed:', err);
      res.status(500).json({ error: 'خطا در به‌روزرسانی وضعیت نوبت.' });
    }
  });

  app.delete('/api/admin/appointments/:id', requireAdminAuth, async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      const deleted = await db.deleteAppointment(id);
      if (!deleted) {
        res.status(404).json({ error: 'نوبت مورد نظر یافت نشد.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      console.error('DELETE /api/admin/appointments failed:', err);
      res.status(500).json({ error: 'خطا در حذف نوبت.' });
    }
  });

  app.put('/api/admin/settings', requireAdminAuth, async (req, res) => {
    try {
      const settings = await db.updateSettings(req.body || {});
      res.json({ settings });
    } catch (err) {
      console.error('PUT /api/admin/settings failed:', err);
      res.status(500).json({ error: 'خطا در ذخیره تنظیمات کلینیک.' });
    }
  });

  app.put('/api/admin/branches/:id', requireAdminAuth, async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      const updated = await db.updateBranch(id, req.body || {});
      if (!updated) {
        res.status(404).json({ error: 'شعبه یافت نشد.' });
        return;
      }
      res.json({ branch: updated });
    } catch (err) {
      console.error('PUT /api/admin/branches failed:', err);
      res.status(500).json({ error: 'خطا در ذخیره اطلاعات شعبه.' });
    }
  });

  app.post('/api/admin/services', requireAdminAuth, async (req, res) => {
    try {
      const title = String(req.body?.title || '').trim();
      const category = String(req.body?.category || '').trim();
      const description = String(req.body?.description || '').trim();
      if (!title || !category || !description) {
        res.status(400).json({ error: 'عنوان، دسته‌بندی و توضیحات خدمت الزامی است.' });
        return;
      }
      const service = await db.upsertService({
        id: req.body?.id ? String(req.body.id) : undefined,
        title,
        category,
        description,
        durationMinutes: Number(req.body?.durationMinutes) || 45,
        priceText: String(req.body?.priceText || 'تعیین پس از ارزیابی حضوری'),
        sortOrder: Number(req.body?.sortOrder) || 10,
        isActive: req.body?.isActive !== false,
      });
      res.json({ service });
    } catch (err) {
      console.error('POST /api/admin/services failed:', err);
      res.status(500).json({ error: 'خطا در ذخیره خدمت.' });
    }
  });

  app.delete('/api/admin/services/:id', requireAdminAuth, async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      const ok = await db.deleteService(id);
      if (!ok) {
        res.status(404).json({ error: 'خدمت یافت نشد.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      console.error('DELETE /api/admin/services failed:', err);
      res.status(500).json({ error: 'خطا در حذف خدمت.' });
    }
  });

  app.post('/api/admin/upload', requireAdminAuth, async (req, res) => {
    try {
      const dataUrl = String(req.body?.dataUrl || '');
      const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        res.status(400).json({ error: 'فرمت تصویر نامعتبر است. فقط JPG، PNG یا WebP مجاز است.' });
        return;
      }

      const mime = match[1];
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
        res.status(400).json({ error: 'حجم تصویر باید کمتر از ۴ مگابایت باشد.' });
        return;
      }

      const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
      const filename = `case_${Date.now()}_${crypto.randomBytes(8).toString('hex')}.${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, filename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'مسیر فایل نامعتبر است.' });
        return;
      }

      fs.writeFileSync(targetPath, buffer);
      res.status(201).json({ url: `/uploads/${filename}` });
    } catch (err) {
      console.error('POST /api/admin/upload failed:', err);
      res.status(500).json({ error: 'خطا در بارگذاری تصویر.' });
    }
  });

  app.post('/api/admin/gallery', requireAdminAuth, async (req, res) => {
    try {
      const title = String(req.body?.title || '').trim();
      const category = String(req.body?.category || 'clinic').trim() as GalleryCategory;
      const description = String(req.body?.description || '').trim();
      const beforeImageUrl = String(req.body?.beforeImageUrl || '').trim();
      const afterImageUrl = String(req.body?.afterImageUrl || '').trim();
      const singleImageUrl = String(req.body?.singleImageUrl || '').trim();
      const consentConfirmed = Boolean(req.body?.consentConfirmed);

      if (!title) {
        res.status(400).json({ error: 'عنوان نمونه‌کار الزامی است.' });
        return;
      }
      if (!ALLOWED_GALLERY_CATEGORIES.includes(category)) {
        res.status(400).json({ error: 'دسته‌بندی نمونه‌کار نامعتبر است.' });
        return;
      }
      if (!consentConfirmed) {
        res.status(400).json({ error: 'تأیید رضایت مراجعه‌کننده برای انتشار تصویر الزامی است.' });
        return;
      }

      const item = await db.createGalleryItem({
        title,
        category,
        description,
        beforeImageUrl,
        afterImageUrl,
        singleImageUrl,
        consentConfirmed,
      });
      res.status(201).json({ item });
    } catch (err) {
      if (err instanceof ValidationError) {
        res.status(400).json({ error: err.message });
        return;
      }
      console.error('POST /api/admin/gallery failed:', err);
      res.status(500).json({ error: 'خطا در ثبت تصویر در گالری.' });
    }
  });

  app.delete('/api/admin/gallery/:id', requireAdminAuth, async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      const ok = await db.deleteGalleryItem(id);
      if (!ok) {
        res.status(404).json({ error: 'آیتم گالری یافت نشد.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      console.error('DELETE /api/admin/gallery failed:', err);
      res.status(500).json({ error: 'خطا در حذف تصویر گالری.' });
    }
  });

  const httpServer = http.createServer(app);

  // ---------------------------------------------------------------------------
  // Vite Middleware (Dev) or Static Dist Serving (Production)
  // ---------------------------------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Clinic server running on http://localhost:${PORT} [db=${db.mode}]`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
