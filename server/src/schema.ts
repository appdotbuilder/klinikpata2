
import { z } from 'zod';

// User schemas
export const userRoleEnum = z.enum(['resepsionis', 'dokter']);
export type UserRole = z.infer<typeof userRoleEnum>;

export const userSchema = z.object({
  id: z.number(),
  username: z.string(),
  password: z.string(),
  full_name: z.string(),
  role: userRoleEnum,
  is_active: z.boolean(),
  created_at: z.coerce.date()
});

export type User = z.infer<typeof userSchema>;

export const loginInputSchema = z.object({
  username: z.string(),
  password: z.string()
});

export type LoginInput = z.infer<typeof loginInputSchema>;

export const createUserInputSchema = z.object({
  username: z.string(),
  password: z.string(),
  full_name: z.string(),
  role: userRoleEnum
});

export type CreateUserInput = z.infer<typeof createUserInputSchema>;

// Patient schemas
export const genderEnum = z.enum(['laki-laki', 'perempuan']);
export type Gender = z.infer<typeof genderEnum>;

export const bloodTypeEnum = z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']);
export type BloodType = z.infer<typeof bloodTypeEnum>;

export const patientSchema = z.object({
  id: z.number(),
  patient_code: z.string(),
  full_name: z.string(),
  date_of_birth: z.coerce.date(),
  gender: genderEnum,
  phone_number: z.string(),
  address: z.string(),
  blood_type: bloodTypeEnum.nullable(),
  allergies: z.string().nullable(),
  medical_history: z.string().nullable(),
  created_at: z.coerce.date()
});

export type Patient = z.infer<typeof patientSchema>;

export const createPatientInputSchema = z.object({
  full_name: z.string(),
  date_of_birth: z.coerce.date(),
  gender: genderEnum,
  phone_number: z.string(),
  address: z.string(),
  blood_type: bloodTypeEnum.nullable(),
  allergies: z.string().nullable(),
  medical_history: z.string().nullable()
});

export type CreatePatientInput = z.infer<typeof createPatientInputSchema>;

export const updatePatientInputSchema = z.object({
  id: z.number(),
  full_name: z.string().optional(),
  date_of_birth: z.coerce.date().optional(),
  gender: genderEnum.optional(),
  phone_number: z.string().optional(),
  address: z.string().optional(),
  blood_type: bloodTypeEnum.nullable().optional(),
  allergies: z.string().nullable().optional(),
  medical_history: z.string().nullable().optional()
});

export type UpdatePatientInput = z.infer<typeof updatePatientInputSchema>;

// Appointment schemas
export const appointmentStatusEnum = z.enum(['menunggu', 'berlangsung', 'selesai', 'dibatalkan']);
export type AppointmentStatus = z.infer<typeof appointmentStatusEnum>;

export const appointmentSchema = z.object({
  id: z.number(),
  patient_id: z.number(),
  doctor_id: z.number(),
  appointment_date: z.coerce.date(),
  status: appointmentStatusEnum,
  notes: z.string().nullable(),
  created_at: z.coerce.date()
});

export type Appointment = z.infer<typeof appointmentSchema>;

export const createAppointmentInputSchema = z.object({
  patient_id: z.number(),
  doctor_id: z.number(),
  appointment_date: z.coerce.date(),
  notes: z.string().nullable()
});

export type CreateAppointmentInput = z.infer<typeof createAppointmentInputSchema>;

export const updateAppointmentInputSchema = z.object({
  id: z.number(),
  appointment_date: z.coerce.date().optional(),
  status: appointmentStatusEnum.optional(),
  notes: z.string().nullable().optional()
});

export type UpdateAppointmentInput = z.infer<typeof updateAppointmentInputSchema>;

// Medical record schemas
export const medicalRecordSchema = z.object({
  id: z.number(),
  patient_id: z.number(),
  doctor_id: z.number(),
  appointment_id: z.number().nullable(),
  diagnosis: z.string(),
  symptoms: z.string(),
  medical_actions: z.string(),
  notes: z.string().nullable(),
  created_at: z.coerce.date()
});

export type MedicalRecord = z.infer<typeof medicalRecordSchema>;

export const createMedicalRecordInputSchema = z.object({
  patient_id: z.number(),
  doctor_id: z.number(),
  appointment_id: z.number().nullable(),
  diagnosis: z.string(),
  symptoms: z.string(),
  medical_actions: z.string(),
  notes: z.string().nullable()
});

export type CreateMedicalRecordInput = z.infer<typeof createMedicalRecordInputSchema>;

// Medicine schemas
export const medicineSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  unit: z.string(),
  stock_quantity: z.number().int().nonnegative(),
  price: z.number().positive(),
  created_at: z.coerce.date()
});

export type Medicine = z.infer<typeof medicineSchema>;

export const createMedicineInputSchema = z.object({
  name: z.string(),
  description: z.string().nullable(),
  unit: z.string(),
  stock_quantity: z.number().int().nonnegative(),
  price: z.number().positive()
});

export type CreateMedicineInput = z.infer<typeof createMedicineInputSchema>;

export const updateMedicineInputSchema = z.object({
  id: z.number(),
  name: z.string().optional(),
  description: z.string().nullable().optional(),
  unit: z.string().optional(),
  stock_quantity: z.number().int().nonnegative().optional(),
  price: z.number().positive().optional()
});

export type UpdateMedicineInput = z.infer<typeof updateMedicineInputSchema>;

// Prescription schemas
export const prescriptionSchema = z.object({
  id: z.number(),
  patient_id: z.number(),
  doctor_id: z.number(),
  medical_record_id: z.number().nullable(),
  total_amount: z.number().nonnegative(),
  status: z.enum(['pending', 'dispensed']),
  created_at: z.coerce.date()
});

export type Prescription = z.infer<typeof prescriptionSchema>;

export const prescriptionItemSchema = z.object({
  id: z.number(),
  prescription_id: z.number(),
  medicine_id: z.number(),
  quantity: z.number().int().positive(),
  price: z.number().positive(),
  instructions: z.string().nullable()
});

export type PrescriptionItem = z.infer<typeof prescriptionItemSchema>;

export const createPrescriptionInputSchema = z.object({
  patient_id: z.number(),
  doctor_id: z.number(),
  medical_record_id: z.number().nullable(),
  items: z.array(z.object({
    medicine_id: z.number(),
    quantity: z.number().int().positive(),
    instructions: z.string().nullable()
  }))
});

export type CreatePrescriptionInput = z.infer<typeof createPrescriptionInputSchema>;

// Service schemas
export const serviceSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  price: z.number().positive(),
  is_active: z.boolean(),
  created_at: z.coerce.date()
});

export type Service = z.infer<typeof serviceSchema>;

export const createServiceInputSchema = z.object({
  name: z.string(),
  description: z.string().nullable(),
  price: z.number().positive()
});

export type CreateServiceInput = z.infer<typeof createServiceInputSchema>;

export const updateServiceInputSchema = z.object({
  id: z.number(),
  name: z.string().optional(),
  description: z.string().nullable().optional(),
  price: z.number().positive().optional(),
  is_active: z.boolean().optional()
});

export type UpdateServiceInput = z.infer<typeof updateServiceInputSchema>;

// Bill schemas
export const paymentStatusEnum = z.enum(['belum_bayar', 'lunas', 'sebagian']);
export type PaymentStatus = z.infer<typeof paymentStatusEnum>;

export const paymentMethodEnum = z.enum(['cash', 'bank_transfer', 'card']);
export type PaymentMethod = z.infer<typeof paymentMethodEnum>;

export const billSchema = z.object({
  id: z.number(),
  patient_id: z.number(),
  appointment_id: z.number().nullable(),
  total_amount: z.number().nonnegative(),
  paid_amount: z.number().nonnegative(),
  payment_status: paymentStatusEnum,
  payment_method: paymentMethodEnum.nullable(),
  created_at: z.coerce.date()
});

export type Bill = z.infer<typeof billSchema>;

export const billItemSchema = z.object({
  id: z.number(),
  bill_id: z.number(),
  service_id: z.number().nullable(),
  prescription_id: z.number().nullable(),
  description: z.string(),
  quantity: z.number().int().positive(),
  unit_price: z.number().positive(),
  total_price: z.number().positive()
});

export type BillItem = z.infer<typeof billItemSchema>;

export const createBillInputSchema = z.object({
  patient_id: z.number(),
  appointment_id: z.number().nullable(),
  items: z.array(z.object({
    service_id: z.number().nullable(),
    prescription_id: z.number().nullable(),
    description: z.string(),
    quantity: z.number().int().positive(),
    unit_price: z.number().positive()
  }))
});

export type CreateBillInput = z.infer<typeof createBillInputSchema>;

export const processPaymentInputSchema = z.object({
  bill_id: z.number(),
  payment_amount: z.number().positive(),
  payment_method: paymentMethodEnum
});

export type ProcessPaymentInput = z.infer<typeof processPaymentInputSchema>;

// Non-medical product schemas
export const productCategorySchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  created_at: z.coerce.date()
});

export type ProductCategory = z.infer<typeof productCategorySchema>;

export const nonMedicalProductSchema = z.object({
  id: z.number(),
  category_id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  stock_quantity: z.number().int().nonnegative(),
  price: z.number().positive(),
  is_active: z.boolean(),
  created_at: z.coerce.date()
});

export type NonMedicalProduct = z.infer<typeof nonMedicalProductSchema>;

export const createNonMedicalProductInputSchema = z.object({
  category_id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  stock_quantity: z.number().int().nonnegative(),
  price: z.number().positive()
});

export type CreateNonMedicalProductInput = z.infer<typeof createNonMedicalProductInputSchema>;

// Sales schemas
export const saleSchema = z.object({
  id: z.number(),
  customer_name: z.string().nullable(),
  total_amount: z.number().nonnegative(),
  payment_amount: z.number().nonnegative(),
  change_amount: z.number().nonnegative(),
  payment_method: paymentMethodEnum,
  created_at: z.coerce.date()
});

export type Sale = z.infer<typeof saleSchema>;

export const saleItemSchema = z.object({
  id: z.number(),
  sale_id: z.number(),
  product_id: z.number(),
  quantity: z.number().int().positive(),
  unit_price: z.number().positive(),
  total_price: z.number().positive()
});

export type SaleItem = z.infer<typeof saleItemSchema>;

export const createSaleInputSchema = z.object({
  customer_name: z.string().nullable(),
  payment_amount: z.number().nonnegative(),
  payment_method: paymentMethodEnum,
  items: z.array(z.object({
    product_id: z.number(),
    quantity: z.number().int().positive()
  }))
});

export type CreateSaleInput = z.infer<typeof createSaleInputSchema>;

// Dashboard schemas
export const dashboardStatsSchema = z.object({
  total_patients_today: z.number().int().nonnegative(),
  upcoming_appointments: z.number().int().nonnegative(),
  today_revenue: z.number().nonnegative(),
  pending_prescriptions: z.number().int().nonnegative()
});

export type DashboardStats = z.infer<typeof dashboardStatsSchema>;
