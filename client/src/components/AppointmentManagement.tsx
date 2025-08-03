
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { trpc } from '@/utils/trpc';
import { useState, useEffect, useCallback } from 'react';
import type { Appointment, CreateAppointmentInput, UpdateAppointmentInput, User, Patient, AppointmentStatus } from '../../../server/src/schema';

interface AppointmentManagementProps {
  currentUser: User;
  readOnly?: boolean;
}

export function AppointmentManagement({ currentUser, readOnly = false }: AppointmentManagementProps) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | 'all'>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  
  const [formData, setFormData] = useState<CreateAppointmentInput>({
    patient_id: 0,
    doctor_id: currentUser.role === 'dokter' ? currentUser.id : 0,
    appointment_date: new Date(),
    notes: null
  });

  const loadData = useCallback(async () => {
    try {
      const [appointmentsResult, patientsResult, usersResult] = await Promise.all([
        trpc.getAppointments.query(),
        trpc.getPatients.query(),
        trpc.getUsers.query()
      ]);
      
      setAppointments(appointmentsResult);
      setPatients(patientsResult);
      setDoctors(usersResult.filter((user: User) => user.role === 'dokter'));
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetForm = () => {
    setFormData({
      patient_id: 0,
      doctor_id: currentUser.role === 'dokter' ? currentUser.id : 0,
      appointment_date: new Date(),
      notes: null
    });
    setEditingAppointment(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      if (editingAppointment) {
        // Update appointment
        const updateData: UpdateAppointmentInput = {
          id: editingAppointment.id,
          appointment_date: formData.appointment_date,
          notes: formData.notes
        };
        const updatedAppointment = await trpc.updateAppointment.mutate(updateData);
        setAppointments((prev: Appointment[]) => 
          prev.map((a: Appointment) => a.id === editingAppointment.id ? updatedAppointment : a)
        );
      } else {
        // Create new appointment
        const newAppointment = await trpc.createAppointment.mutate(formData);
        setAppointments((prev: Appointment[]) => [...prev, newAppointment]);
      }
      
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Failed to save appointment:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (appointment: Appointment) => {
    setEditingAppointment(appointment);
    setFormData({
      patient_id: appointment.patient_id,
      doctor_id: appointment.doctor_id,
      appointment_date: appointment.appointment_date,
      notes: appointment.notes
    });
    setIsDialogOpen(true);
  };

  const handleStatusUpdate = async (appointmentId: number, newStatus: AppointmentStatus) => {
    try {
      const updateData: UpdateAppointmentInput = {
        id: appointmentId,
        status: newStatus
      };
      const updatedAppointment = await trpc.updateAppointment.mutate(updateData);
      setAppointments((prev: Appointment[]) => 
        prev.map((a: Appointment) => a.id === appointmentId ? updatedAppointment : a)
      );
    } catch (error) {
      console.error('Failed to update appointment status:', error);
    }
  };

  const getPatientName = (patientId: number) => {
    const patient = patients.find((p: Patient) => p.id === patientId);
    return patient?.full_name || 'Unknown Patient';
  };

  const getDoctorName = (doctorId: number) => {
    const doctor = doctors.find((d: User) => d.id === doctorId);
    return doctor?.full_name || 'Unknown Doctor';
  };

  const getStatusBadge = (status: AppointmentStatus) => {
    const statusConfig = {
      menunggu: { label: 'Menunggu', variant: 'secondary' as const, emoji: '⏳' },
      berlangsung: { label: 'Berlangsung', variant: 'default' as const, emoji: '🏥' },
      selesai: { label: 'Selesai', variant: 'outline' as const, emoji: '✅' },
      dibatalkan: { label: 'Dibatalkan', variant: 'destructive' as const, emoji: '❌' }
    };
    
    const config = statusConfig[status];
    return (
      <Badge variant={config.variant}>
        {config.emoji} {config.label}
      </Badge>
    );
  };

  const filteredAppointments = appointments.filter((appointment: Appointment) => {
    const patientName = getPatientName(appointment.patient_id).toLowerCase();
    const doctorName = getDoctorName(appointment.doctor_id).toLowerCase();
    const matchesSearch = patientName.includes(searchTerm.toLowerCase()) ||
                         doctorName.includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || appointment.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const statusOptions: { value: AppointmentStatus | 'all'; label: string }[] = [
    { value: 'all', label: 'Semua Status' },
    { value: 'menunggu', label: 'Menunggu' },
    { value: 'berlangsung', label: 'Berlangsung' },
    { value: 'selesai', label: 'Selesai' },
    { value: 'dibatalkan', label: 'Dibatalkan' }
  ];

  const appointmentStatusOptions: { value: AppointmentStatus; label: string }[] = [
    { value: 'menunggu', label: 'Menunggu' },
    { value: 'berlangsung', label: 'Berlangsung' },
    { value: 'selesai', label: 'Selesai' },
    { value: 'dibatalkan', label: 'Dibatalkan' }
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>📅 Manajemen Janji Temu</CardTitle>
              <CardDescription>
                Kelola jadwal janji temu pasien {readOnly ? '(Hanya Baca)' : ''}
              </CardDescription>
            </div>
            {!readOnly && (
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button onClick={resetForm}>+ Buat Janji Temu</Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>
                      {editingAppointment ? 'Edit Janji Temu' : 'Buat Janji Temu Baru'}
                    </DialogTitle>
                    <DialogDescription>
                      {editingAppointment ? 'Perbarui informasi janji temu' : 'Jadwalkan janji temu baru'}
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Pasien *</label>
                      <Select
                        value={formData.patient_id.toString()}
                        onValueChange={(value: string) =>
                          setFormData((prev: CreateAppointmentInput) => ({ 
                            ...prev, 
                            patient_id: parseInt(value) 
                          }))
                        }
                        disabled={!!editingAppointment}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih pasien" />
                        </SelectTrigger>
                        <SelectContent>
                          {patients.map((patient: Patient) => (
                            <SelectItem key={patient.id} value={patient.id.toString()}>
                              {patient.full_name} ({patient.patient_code})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Dokter *</label>
                      <Select
                        value={formData.doctor_id.toString()}
                        onValueChange={(value: string) =>
                          setFormData((prev: CreateAppointmentInput) => ({ 
                            ...prev, 
                            doctor_id: parseInt(value) 
                          }))
                        }
                        disabled={currentUser.role === 'dokter' || !!editingAppointment}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih dokter" />
                        </SelectTrigger>
                        <SelectContent>
                          {doctors.map((doctor: User) => (
                            <SelectItem key={doctor.id} value={doctor.id.toString()}>
                              Dr. {doctor.full_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Tanggal & Waktu *</label>
                      <Input
                        type="datetime-local"
                        value={formData.appointment_date.toISOString().slice(0, 16)}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData((prev: CreateAppointmentInput) => ({ 
                            ...prev, 
                            appointment_date: new Date(e.target.value) 
                          }))
                        }
                        required
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Catatan</label>
                      <Textarea
                        value={formData.notes || ''}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                          setFormData((prev: CreateAppointmentInput) => ({ 
                            ...prev, 
                            notes: e.target.value || null 
                          }))
                        }
                        placeholder="Catatan tambahan (opsional)"
                        rows={3}
                      />
                    </div>
                    
                    <DialogFooter>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsDialogOpen(false)}
                      >
                        Batal
                      </Button>
                      <Button type="submit" disabled={isLoading}>
                        {isLoading ? 'Menyimpan...' : (editingAppointment ? 'Perbarui' : 'Simpan')}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4 mb-6">
            <Input
              placeholder="Cari janji temu (pasien, dokter)..."
              value={searchTerm}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
              className="max-w-sm"
            />
            <Select
              value={statusFilter}
              onValueChange={(value: AppointmentStatus | 'all') => setStatusFilter(value)}
            >
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-sm text-gray-500">
              {filteredAppointments.length} dari {appointments.length} janji temu
            </span>
          </div>

          {filteredAppointments.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">
                {appointments.length === 0 ? 'Belum ada janji temu.' : 'Tidak ada janji temu yang sesuai filter.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredAppointments.map((appointment: Appointment) => (
                <Card key={appointment.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          {getStatusBadge(appointment.status)}
                          <span className="text-sm text-gray-500">
                            #{appointment.id}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <p className="font-semibold">👤 {getPatientName(appointment.patient_id)}</p>
                            <p className="text-sm text-gray-600">🩺 Dr. {getDoctorName(appointment.doctor_id)}</p>
                          </div>
                          <div>
                            <p className="text-sm">
                              📅 {appointment.appointment_date.toLocaleDateString('id-ID')}
                            </p>
                            <p className="text-sm">
                              🕐 {appointment.appointment_date.toLocaleTimeString('id-ID', { 
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                        </div>
                        
                        {appointment.notes && (
                          <div className="mt-2">
                            <p className="text-sm text-gray-600">
                              <strong>Catatan:</strong> {appointment.notes}
                            </p>
                          </div>
                        )}
                        
                        <p className="text-xs text-gray-400">
                          Dibuat: {appointment.created_at.toLocaleDateString('id-ID')}
                        </p>
                      </div>
                      
                      {!readOnly && (
                        <div className="flex flex-col space-y-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEdit(appointment)}
                          >
                            Edit
                          </Button>
                          
                          {appointment.status !== 'selesai' && appointment.status !== 'dibatalkan' && (
                            <Select
                              value={appointment.status}
                              onValueChange={(value: AppointmentStatus) => 
                                handleStatusUpdate(appointment.id, value)
                              }
                            >
                              <SelectTrigger className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {appointmentStatusOptions.map((option) => (
                                  <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
