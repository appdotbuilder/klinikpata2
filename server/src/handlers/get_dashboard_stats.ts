
import { db } from '../db';
import { patientsTable, appointmentsTable, billsTable, prescriptionsTable } from '../db/schema';
import { type DashboardStats } from '../schema';
import { count, sum, gte, eq, and } from 'drizzle-orm';

export async function getDashboardStats(): Promise<DashboardStats> {
  try {
    // Get today's date range (start of day)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Get tomorrow's date for upper bound
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Count patients created today
    const patientsToday = await db.select({ count: count() })
      .from(patientsTable)
      .where(gte(patientsTable.created_at, today))
      .execute();

    // Count upcoming appointments (today and future, status 'menunggu')
    const upcomingAppointments = await db.select({ count: count() })
      .from(appointmentsTable)
      .where(and(
        gte(appointmentsTable.appointment_date, today),
        eq(appointmentsTable.status, 'menunggu')
      ))
      .execute();

    // Calculate today's revenue from paid bills (lunas or sebagian)
    const todayRevenue = await db.select({ 
      total: sum(billsTable.paid_amount) 
    })
      .from(billsTable)
      .where(and(
        gte(billsTable.created_at, today),
        eq(billsTable.payment_status, 'lunas')
      ))
      .execute();

    // Count pending prescriptions
    const pendingPrescriptions = await db.select({ count: count() })
      .from(prescriptionsTable)
      .where(eq(prescriptionsTable.status, 'pending'))
      .execute();

    return {
      total_patients_today: patientsToday[0]?.count || 0,
      upcoming_appointments: upcomingAppointments[0]?.count || 0,
      today_revenue: todayRevenue[0]?.total ? parseFloat(todayRevenue[0].total) : 0,
      pending_prescriptions: pendingPrescriptions[0]?.count || 0
    };
  } catch (error) {
    console.error('Dashboard stats calculation failed:', error);
    throw error;
  }
}
