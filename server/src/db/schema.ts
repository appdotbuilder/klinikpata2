
import { serial, text, pgTable, timestamp, numeric, integer, boolean, pgEnum, date } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const userRoleEnum = pgEnum('user_role', ['resepsionis', 'dokter']);
export const genderEnum = pgEnum('gender', ['laki-laki', 'perempuan']);
export const bloodTypeEnum = pgEnum('blood_type', ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']);
export const appointmentStatusEnum = pgEnum('appointment_status', ['menunggu', 'berlangsung', 'selesai', 'dibatalkan']);
export const paymentStatusEnum = pgEnum('payment_status', ['belum_bayar', 'lunas', 'sebagian']);
export const paymentMethodEnum = pgEnum('payment_method', ['cash', 'bank_transfer', 'card']);
export const prescriptionStatusEnum = pgEnum('prescription_status', ['pending', 'dispensed']);

// Users table
export const usersTable = pgTable('users', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  password: text('password').notNull(),
  full_name: text('full_name').notNull(),
  role: userRoleEnum('role').notNull(),
  is_active: boolean('is_active').default(true).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Patients table
export const patientsTable = pgTable('patients', {
  id: serial('id').primaryKey(),
  patient_code: text('patient_code').notNull().unique(),
  full_name: text('full_name').notNull(),
  date_of_birth: date('date_of_birth').notNull(),
  gender: genderEnum('gender').notNull(),
  phone_number: text('phone_number').notNull(),
  address: text('address').notNull(),
  blood_type: bloodTypeEnum('blood_type'),
  allergies: text('allergies'),
  medical_history: text('medical_history'),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Appointments table
export const appointmentsTable = pgTable('appointments', {
  id: serial('id').primaryKey(),
  patient_id: integer('patient_id').notNull().references(() => patientsTable.id),
  doctor_id: integer('doctor_id').notNull().references(() => usersTable.id),
  appointment_date: timestamp('appointment_date').notNull(),
  status: appointmentStatusEnum('status').default('menunggu').notNull(),
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Medical records table
export const medicalRecordsTable = pgTable('medical_records', {
  id: serial('id').primaryKey(),
  patient_id: integer('patient_id').notNull().references(() => patientsTable.id),
  doctor_id: integer('doctor_id').notNull().references(() => usersTable.id),
  appointment_id: integer('appointment_id').references(() => appointmentsTable.id),
  diagnosis: text('diagnosis').notNull(),
  symptoms: text('symptoms').notNull(),
  medical_actions: text('medical_actions').notNull(),
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Medicines table
export const medicinesTable = pgTable('medicines', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  unit: text('unit').notNull(),
  stock_quantity: integer('stock_quantity').default(0).notNull(),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Prescriptions table
export const prescriptionsTable = pgTable('prescriptions', {
  id: serial('id').primaryKey(),
  patient_id: integer('patient_id').notNull().references(() => patientsTable.id),
  doctor_id: integer('doctor_id').notNull().references(() => usersTable.id),
  medical_record_id: integer('medical_record_id').references(() => medicalRecordsTable.id),
  total_amount: numeric('total_amount', { precision: 10, scale: 2 }).default('0').notNull(),
  status: prescriptionStatusEnum('status').default('pending').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Prescription items table
export const prescriptionItemsTable = pgTable('prescription_items', {
  id: serial('id').primaryKey(),
  prescription_id: integer('prescription_id').notNull().references(() => prescriptionsTable.id),
  medicine_id: integer('medicine_id').notNull().references(() => medicinesTable.id),
  quantity: integer('quantity').notNull(),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  instructions: text('instructions'),
});

// Services table
export const servicesTable = pgTable('services', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  is_active: boolean('is_active').default(true).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Bills table
export const billsTable = pgTable('bills', {
  id: serial('id').primaryKey(),
  patient_id: integer('patient_id').notNull().references(() => patientsTable.id),
  appointment_id: integer('appointment_id').references(() => appointmentsTable.id),
  total_amount: numeric('total_amount', { precision: 10, scale: 2 }).default('0').notNull(),
  paid_amount: numeric('paid_amount', { precision: 10, scale: 2 }).default('0').notNull(),
  payment_status: paymentStatusEnum('payment_status').default('belum_bayar').notNull(),
  payment_method: paymentMethodEnum('payment_method'),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Bill items table
export const billItemsTable = pgTable('bill_items', {
  id: serial('id').primaryKey(),
  bill_id: integer('bill_id').notNull().references(() => billsTable.id),
  service_id: integer('service_id').references(() => servicesTable.id),
  prescription_id: integer('prescription_id').references(() => prescriptionsTable.id),
  description: text('description').notNull(),
  quantity: integer('quantity').notNull(),
  unit_price: numeric('unit_price', { precision: 10, scale: 2 }).notNull(),
  total_price: numeric('total_price', { precision: 10, scale: 2 }).notNull(),
});

// Product categories table
export const productCategoriesTable = pgTable('product_categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Non-medical products table
export const nonMedicalProductsTable = pgTable('non_medical_products', {
  id: serial('id').primaryKey(),
  category_id: integer('category_id').notNull().references(() => productCategoriesTable.id),
  name: text('name').notNull(),
  description: text('description'),
  stock_quantity: integer('stock_quantity').default(0).notNull(),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  is_active: boolean('is_active').default(true).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Sales table
export const salesTable = pgTable('sales', {
  id: serial('id').primaryKey(),
  customer_name: text('customer_name'),
  total_amount: numeric('total_amount', { precision: 10, scale: 2 }).default('0').notNull(),
  payment_amount: numeric('payment_amount', { precision: 10, scale: 2 }).notNull(),
  change_amount: numeric('change_amount', { precision: 10, scale: 2 }).default('0').notNull(),
  payment_method: paymentMethodEnum('payment_method').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Sale items table
export const saleItemsTable = pgTable('sale_items', {
  id: serial('id').primaryKey(),
  sale_id: integer('sale_id').notNull().references(() => salesTable.id),
  product_id: integer('product_id').notNull().references(() => nonMedicalProductsTable.id),
  quantity: integer('quantity').notNull(),
  unit_price: numeric('unit_price', { precision: 10, scale: 2 }).notNull(),
  total_price: numeric('total_price', { precision: 10, scale: 2 }).notNull(),
});

// Relations
export const usersRelations = relations(usersTable, ({ many }) => ({
  appointments: many(appointmentsTable),
  medicalRecords: many(medicalRecordsTable),
  prescriptions: many(prescriptionsTable),
}));

export const patientsRelations = relations(patientsTable, ({ many }) => ({
  appointments: many(appointmentsTable),
  medicalRecords: many(medicalRecordsTable),
  prescriptions: many(prescriptionsTable),
  bills: many(billsTable),
}));

export const appointmentsRelations = relations(appointmentsTable, ({ one, many }) => ({
  patient: one(patientsTable, {
    fields: [appointmentsTable.patient_id],
    references: [patientsTable.id],
  }),
  doctor: one(usersTable, {
    fields: [appointmentsTable.doctor_id],
    references: [usersTable.id],
  }),
  medicalRecords: many(medicalRecordsTable),
  bills: many(billsTable),
}));

export const medicalRecordsRelations = relations(medicalRecordsTable, ({ one, many }) => ({
  patient: one(patientsTable, {
    fields: [medicalRecordsTable.patient_id],
    references: [patientsTable.id],
  }),
  doctor: one(usersTable, {
    fields: [medicalRecordsTable.doctor_id],
    references: [usersTable.id],
  }),
  appointment: one(appointmentsTable, {
    fields: [medicalRecordsTable.appointment_id],
    references: [appointmentsTable.id],
  }),
  prescriptions: many(prescriptionsTable),
}));

export const medicinesRelations = relations(medicinesTable, ({ many }) => ({
  prescriptionItems: many(prescriptionItemsTable),
}));

export const prescriptionsRelations = relations(prescriptionsTable, ({ one, many }) => ({
  patient: one(patientsTable, {
    fields: [prescriptionsTable.patient_id],
    references: [patientsTable.id],
  }),
  doctor: one(usersTable, {
    fields: [prescriptionsTable.doctor_id],
    references: [usersTable.id],
  }),
  medicalRecord: one(medicalRecordsTable, {
    fields: [prescriptionsTable.medical_record_id],
    references: [medicalRecordsTable.id],
  }),
  items: many(prescriptionItemsTable),
  billItems: many(billItemsTable),
}));

export const prescriptionItemsRelations = relations(prescriptionItemsTable, ({ one }) => ({
  prescription: one(prescriptionsTable, {
    fields: [prescriptionItemsTable.prescription_id],
    references: [prescriptionsTable.id],
  }),
  medicine: one(medicinesTable, {
    fields: [prescriptionItemsTable.medicine_id],
    references: [medicinesTable.id],
  }),
}));

export const servicesRelations = relations(servicesTable, ({ many }) => ({
  billItems: many(billItemsTable),
}));

export const billsRelations = relations(billsTable, ({ one, many }) => ({
  patient: one(patientsTable, {
    fields: [billsTable.patient_id],
    references: [patientsTable.id],
  }),
  appointment: one(appointmentsTable, {
    fields: [billsTable.appointment_id],
    references: [appointmentsTable.id],
  }),
  items: many(billItemsTable),
}));

export const billItemsRelations = relations(billItemsTable, ({ one }) => ({
  bill: one(billsTable, {
    fields: [billItemsTable.bill_id],
    references: [billsTable.id],
  }),
  service: one(servicesTable, {
    fields: [billItemsTable.service_id],
    references: [servicesTable.id],
  }),
  prescription: one(prescriptionsTable, {
    fields: [billItemsTable.prescription_id],
    references: [prescriptionsTable.id],
  }),
}));

export const productCategoriesRelations = relations(productCategoriesTable, ({ many }) => ({
  products: many(nonMedicalProductsTable),
}));

export const nonMedicalProductsRelations = relations(nonMedicalProductsTable, ({ one, many }) => ({
  category: one(productCategoriesTable, {
    fields: [nonMedicalProductsTable.category_id],
    references: [productCategoriesTable.id],
  }),
  saleItems: many(saleItemsTable),
}));

export const salesRelations = relations(salesTable, ({ many }) => ({
  items: many(saleItemsTable),
}));

export const saleItemsRelations = relations(saleItemsTable, ({ one }) => ({
  sale: one(salesTable, {
    fields: [saleItemsTable.sale_id],
    references: [salesTable.id],
  }),
  product: one(nonMedicalProductsTable, {
    fields: [saleItemsTable.product_id],
    references: [nonMedicalProductsTable.id],
  }),
}));

// Export all tables
export const tables = {
  users: usersTable,
  patients: patientsTable,
  appointments: appointmentsTable,
  medicalRecords: medicalRecordsTable,
  medicines: medicinesTable,
  prescriptions: prescriptionsTable,
  prescriptionItems: prescriptionItemsTable,
  services: servicesTable,
  bills: billsTable,
  billItems: billItemsTable,
  productCategories: productCategoriesTable,
  nonMedicalProducts: nonMedicalProductsTable,
  sales: salesTable,
  saleItems: saleItemsTable,
};
