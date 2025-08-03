
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { patientsTable, usersTable, appointmentsTable, billsTable, prescriptionsTable } from '../db/schema';
import { getDashboardStats } from '../handlers/get_dashboard_stats';

describe('getDashboardStats', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return zero stats when no data exists', async () => {
    const stats = await getDashboardStats();

    expect(stats.total_patients_today).toEqual(0);
    expect(stats.upcoming_appointments).toEqual(0);
    expect(stats.today_revenue).toEqual(0);
    expect(stats.pending_prescriptions).toEqual(0);
  });

  it('should count patients created today', async () => {
    // Create test patients
    await db.insert(patientsTable).values([
      {
        patient_code: 'P001',
        full_name: 'Patient One',
        date_of_birth: '1990-01-01',
        gender: 'laki-laki',
        phone_number: '123456789',
        address: 'Address 1'
      },
      {
        patient_code: 'P002',
        full_name: 'Patient Two', 
        date_of_birth: '1985-05-15',
        gender: 'perempuan',
        phone_number: '987654321',
        address: 'Address 2'
      }
    ]).execute();

    const stats = await getDashboardStats();

    expect(stats.total_patients_today).toEqual(2);
  });

  it('should count upcoming appointments with menunggu status', async () => {
    // Create test patient and doctor
    const patients = await db.insert(patientsTable).values({
      patient_code: 'P001',
      full_name: 'Test Patient',
      date_of_birth: '1990-01-01',
      gender: 'laki-laki',
      phone_number: '123456789',
      address: 'Test Address'
    }).returning().execute();

    const doctors = await db.insert(usersTable).values({
      username: 'doctor1',
      password: 'password',
      full_name: 'Dr. Test',
      role: 'dokter'
    }).returning().execute();

    // Create appointments - some menunggu, some completed
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    await db.insert(appointmentsTable).values([
      {
        patient_id: patients[0].id,
        doctor_id: doctors[0].id,
        appointment_date: tomorrow,
        status: 'menunggu'
      },
      {
        patient_id: patients[0].id,
        doctor_id: doctors[0].id,
        appointment_date: tomorrow,
        status: 'selesai'
      },
      {
        patient_id: patients[0].id,
        doctor_id: doctors[0].id,
        appointment_date: new Date(),
        status: 'menunggu'
      }
    ]).execute();

    const stats = await getDashboardStats();

    expect(stats.upcoming_appointments).toEqual(2); // 2 menunggu appointments (today + future)
  });

  it('should calculate today revenue from paid bills', async () => {
    // Create test patient
    const patients = await db.insert(patientsTable).values({
      patient_code: 'P001',
      full_name: 'Test Patient',
      date_of_birth: '1990-01-01',
      gender: 'laki-laki',
      phone_number: '123456789',
      address: 'Test Address'
    }).returning().execute();

    // Create bills with different payment statuses
    await db.insert(billsTable).values([
      {
        patient_id: patients[0].id,
        total_amount: '150000',
        paid_amount: '150000',
        payment_status: 'lunas',
        payment_method: 'cash'
      },
      {
        patient_id: patients[0].id,
        total_amount: '200000',
        paid_amount: '100000',
        payment_status: 'sebagian',
        payment_method: 'cash'
      },
      {
        patient_id: patients[0].id,
        total_amount: '75000',
        paid_amount: '0',
        payment_status: 'belum_bayar'
      }
    ]).execute();

    const stats = await getDashboardStats();

    expect(stats.today_revenue).toEqual(150000); // Only fully paid bills count
  });

  it('should count pending prescriptions', async () => {
    // Create test patient and doctor
    const patients = await db.insert(patientsTable).values({
      patient_code: 'P001',
      full_name: 'Test Patient',
      date_of_birth: '1990-01-01',
      gender: 'laki-laki',
      phone_number: '123456789',
      address: 'Test Address'
    }).returning().execute();

    const doctors = await db.insert(usersTable).values({
      username: 'doctor1',
      password: 'password',
      full_name: 'Dr. Test',
      role: 'dokter'
    }).returning().execute();

    // Create prescriptions with different statuses
    await db.insert(prescriptionsTable).values([
      {
        patient_id: patients[0].id,
        doctor_id: doctors[0].id,
        status: 'pending'
      },
      {
        patient_id: patients[0].id,
        doctor_id: doctors[0].id,
        status: 'pending'
      },
      {
        patient_id: patients[0].id,
        doctor_id: doctors[0].id,
        status: 'dispensed'
      }
    ]).execute();

    const stats = await getDashboardStats();

    expect(stats.pending_prescriptions).toEqual(2);
  });

  it('should return all stats correctly with mixed data', async () => {
    // Create comprehensive test data
    const patients = await db.insert(patientsTable).values({
      patient_code: 'P001',
      full_name: 'Test Patient',
      date_of_birth: '1990-01-01',
      gender: 'laki-laki',
      phone_number: '123456789',
      address: 'Test Address'
    }).returning().execute();

    const doctors = await db.insert(usersTable).values({
      username: 'doctor1',
      password: 'password',
      full_name: 'Dr. Test',
      role: 'dokter'
    }).returning().execute();

    // Create future appointment
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    await db.insert(appointmentsTable).values({
      patient_id: patients[0].id,
      doctor_id: doctors[0].id,
      appointment_date: tomorrow,
      status: 'menunggu'
    }).execute();

    // Create paid bill
    await db.insert(billsTable).values({
      patient_id: patients[0].id,
      total_amount: '100000',
      paid_amount: '100000',
      payment_status: 'lunas',
      payment_method: 'cash'
    }).execute();

    // Create pending prescription
    await db.insert(prescriptionsTable).values({
      patient_id: patients[0].id,
      doctor_id: doctors[0].id,
      status: 'pending'
    }).execute();

    const stats = await getDashboardStats();

    expect(stats.total_patients_today).toEqual(1);
    expect(stats.upcoming_appointments).toEqual(1);
    expect(stats.today_revenue).toEqual(100000);
    expect(stats.pending_prescriptions).toEqual(1);
  });
});
