export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export type GalleryCategory =
  | 'ingrown'
  | 'callus'
  | 'diabetic'
  | 'reconstruction'
  | 'clinic';

export interface ClinicSettings {
  clinicName: string;
  specialistName: string;
  specialistTitle: string;
  whatsappNumber: string;
  phoneNumber: string;
  instagramUrl: string;
  instagramDmUrl: string;
  aboutText: string;
  bookingSlots: string[];
  updatedAt: string;
}

export interface Branch {
  id: 'kashani' | 'pasdaran' | string;
  name: string;
  areaLabel: string;
  exactAddress: string;
  workingHours: string;
  phoneNumber: string;
  googleMapsUrl: string;
  directionsUrl: string;
  isActive: boolean;
}

export interface ServiceItem {
  id: string;
  title: string;
  category: string;
  description: string;
  durationMinutes: number;
  priceText: string;
  sortOrder: number;
  isActive: boolean;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: GalleryCategory;
  description: string;
  beforeImageUrl: string;
  afterImageUrl: string;
  singleImageUrl: string;
  consentConfirmed: boolean;
  createdAt: string;
}

export interface Appointment {
  id: string;
  trackingCode: string;
  patientName: string;
  patientPhone: string;
  branchId: string;
  branchName: string;
  serviceId: string;
  serviceName: string;
  appointmentDate: string;
  appointmentTime: string;
  notes: string;
  status: AppointmentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PublicClinicPayload {
  settings: ClinicSettings;
  branches: Branch[];
  services: ServiceItem[];
  gallery: GalleryItem[];
}

export interface AdminAuthStatus {
  hasEnvAdmin: boolean;
  isClaimed: boolean;
  adminEmail: string | null;
}

export const GALLERY_CATEGORIES: { id: GalleryCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'همه نمونه‌کارها' },
  { id: 'ingrown', label: 'ناخن فرورفته و ارتونیکسی' },
  { id: 'callus', label: 'درمان پینه و میخچه' },
  { id: 'diabetic', label: 'مراقبت پای دیابتی' },
  { id: 'reconstruction', label: 'بازسازی و ترمیم ناخن' },
  { id: 'clinic', label: 'فضای کلینیک و تجهیزات' },
];
