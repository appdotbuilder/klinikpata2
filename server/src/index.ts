
import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import {
  loginInputSchema,
  createUserInputSchema,
  createPatientInputSchema,
  updatePatientInputSchema,
  createAppointmentInputSchema,
  updateAppointmentInputSchema,
  createMedicalRecordInputSchema,
  createMedicineInputSchema,
  updateMedicineInputSchema,
  createPrescriptionInputSchema,
  createServiceInputSchema,
  updateServiceInputSchema,
  createBillInputSchema,
  processPaymentInputSchema,
  createNonMedicalProductInputSchema,
  createSaleInputSchema
} from './schema';

// Import handlers
import { login } from './handlers/login';
import { createUser } from './handlers/create_user';
import { getUsers } from './handlers/get_users';
import { createPatient } from './handlers/create_patient';
import { getPatients } from './handlers/get_patients';
import { getPatientById } from './handlers/get_patient_by_id';
import { updatePatient } from './handlers/update_patient';
import { deletePatient } from './handlers/delete_patient';
import { createAppointment } from './handlers/create_appointment';
import { getAppointments } from './handlers/get_appointments';
import { updateAppointment } from './handlers/update_appointment';
import { createMedicalRecord } from './handlers/create_medical_record';
import { getMedicalRecords } from './handlers/get_medical_records';
import { createMedicine } from './handlers/create_medicine';
import { getMedicines } from './handlers/get_medicines';
import { updateMedicine } from './handlers/update_medicine';
import { createPrescription } from './handlers/create_prescription';
import { getPrescriptions } from './handlers/get_prescriptions';
import { dispensePrescription } from './handlers/dispense_prescription';
import { createService } from './handlers/create_service';
import { getServices } from './handlers/get_services';
import { updateService } from './handlers/update_service';
import { createBill } from './handlers/create_bill';
import { getBills } from './handlers/get_bills';
import { processPayment } from './handlers/process_payment';
import { createProductCategory } from './handlers/create_product_category';
import { getProductCategories } from './handlers/get_product_categories';
import { createNonMedicalProduct } from './handlers/create_non_medical_product';
import { getNonMedicalProducts } from './handlers/get_non_medical_products';
import { updateNonMedicalProduct } from './handlers/update_non_medical_product';
import { createSale } from './handlers/create_sale';
import { getSales } from './handlers/get_sales';
import { getDashboardStats } from './handlers/get_dashboard_stats';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Authentication
  login: publicProcedure
    .input(loginInputSchema)
    .mutation(({ input }) => login(input)),

  // User management
  createUser: publicProcedure
    .input(createUserInputSchema)
    .mutation(({ input }) => createUser(input)),
  getUsers: publicProcedure
    .query(() => getUsers()),

  // Patient management
  createPatient: publicProcedure
    .input(createPatientInputSchema)
    .mutation(({ input }) => createPatient(input)),
  getPatients: publicProcedure
    .query(() => getPatients()),
  getPatientById: publicProcedure
    .input(z.number())
    .query(({ input }) => getPatientById(input)),
  updatePatient: publicProcedure
    .input(updatePatientInputSchema)
    .mutation(({ input }) => updatePatient(input)),
  deletePatient: publicProcedure
    .input(z.number())
    .mutation(({ input }) => deletePatient(input)),

  // Appointment management
  createAppointment: publicProcedure
    .input(createAppointmentInputSchema)
    .mutation(({ input }) => createAppointment(input)),
  getAppointments: publicProcedure
    .query(() => getAppointments()),
  updateAppointment: publicProcedure
    .input(updateAppointmentInputSchema)
    .mutation(({ input }) => updateAppointment(input)),

  // Medical records
  createMedicalRecord: publicProcedure
    .input(createMedicalRecordInputSchema)
    .mutation(({ input }) => createMedicalRecord(input)),
  getMedicalRecords: publicProcedure
    .input(z.number().optional())
    .query(({ input }) => getMedicalRecords(input)),

  // Medicine management
  createMedicine: publicProcedure
    .input(createMedicineInputSchema)
    .mutation(({ input }) => createMedicine(input)),
  getMedicines: publicProcedure
    .query(() => getMedicines()),
  updateMedicine: publicProcedure
    .input(updateMedicineInputSchema)
    .mutation(({ input }) => updateMedicine(input)),

  // Prescription management
  createPrescription: publicProcedure
    .input(createPrescriptionInputSchema)
    .mutation(({ input }) => createPrescription(input)),
  getPrescriptions: publicProcedure
    .input(z.string().optional())
    .query(({ input }) => getPrescriptions(input)),
  dispensePrescription: publicProcedure
    .input(z.number())
    .mutation(({ input }) => dispensePrescription(input)),

  // Service management
  createService: publicProcedure
    .input(createServiceInputSchema)
    .mutation(({ input }) => createService(input)),
  getServices: publicProcedure
    .input(z.boolean().optional())
    .query(({ input }) => getServices(input)),
  updateService: publicProcedure
    .input(updateServiceInputSchema)
    .mutation(({ input }) => updateService(input)),

  // Bill and payment management
  createBill: publicProcedure
    .input(createBillInputSchema)
    .mutation(({ input }) => createBill(input)),
  getBills: publicProcedure
    .input(z.number().optional())
    .query(({ input }) => getBills(input)),
  processPayment: publicProcedure
    .input(processPaymentInputSchema)
    .mutation(({ input }) => processPayment(input)),

  // Product category management
  createProductCategory: publicProcedure
    .input(z.object({ name: z.string(), description: z.string().nullable() }))
    .mutation(({ input }) => createProductCategory(input)),
  getProductCategories: publicProcedure
    .query(() => getProductCategories()),

  // Non-medical product management
  createNonMedicalProduct: publicProcedure
    .input(createNonMedicalProductInputSchema)
    .mutation(({ input }) => createNonMedicalProduct(input)),
  getNonMedicalProducts: publicProcedure
    .input(z.number().optional())
    .query(({ input }) => getNonMedicalProducts(input)),
  updateNonMedicalProduct: publicProcedure
    .input(z.object({
      id: z.number(),
      name: z.string().optional(),
      description: z.string().nullable().optional(),
      stock_quantity: z.number().int().nonnegative().optional(),
      price: z.number().positive().optional(),
      is_active: z.boolean().optional()
    }))
    .mutation(({ input }) => updateNonMedicalProduct(input)),

  // Sales management
  createSale: publicProcedure
    .input(createSaleInputSchema)
    .mutation(({ input }) => createSale(input)),
  getSales: publicProcedure
    .input(z.object({
      startDate: z.coerce.date().optional(),
      endDate: z.coerce.date().optional()
    }).optional())
    .query(({ input }) => getSales(input?.startDate, input?.endDate)),

  // Dashboard
  getDashboardStats: publicProcedure
    .query(() => getDashboardStats()),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`Klinik PaTa2 TRPC server listening at port: ${port}`);
}

start();
