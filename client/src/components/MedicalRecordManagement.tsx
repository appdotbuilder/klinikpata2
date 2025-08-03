
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { trpc } from '@/utils/trpc';
import { useState, useEffect, useCallback } from 'react';
import type { MedicalRecord, CreateMedicalRecordInput, User, Patient, Appointment } from '../../../server/src/schema';

interface MedicalRecordManagementProps {
  currentUser: User;
}

export function MedicalRecordManagement({ currentUser }: MedicalRecordManagementProps) {
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  const [formData, setFormData] = useState<CreateMedicalRecordInput>({
    patient_id: 0,
    doctor_id: currentUser.id,
    appointment_id: null,
    diagnosis: '',
    symptoms: '',
    medical_actions: '',
    notes: null
  });

  const loadData = useCallback(async () => {
    try {
      const [recordsResult, patientsResult, appointmentsResult] = await Promise.all([
        trpc.getMedicalRecords.query(selectedPatient || undefined),
        trpc.getPatients.query(),
        trpc.getAppointments.query()
      ]);
      
      setMedicalRecords(recordsResult);
      setPatients(patientsResult);
      setAppointments(appointmentsResult);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  }, [selectedPatient]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetForm = () => {
    setFormData({
      patient_id: 0,
      doctor_id: currentUser.id,
      appointment_id: null,
      diagnosis: '',
      symptoms: '',
      medical_actions: '',
      notes: null
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const newRecord = await trpc.createMedicalRecord.mutate(formData);
      setMedicalRecords((prev: MedicalRecord[]) => [newRecord, ...prev]);
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Failed to create medical record:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getPatientName = (patientId: number) => {
    const patient = patients.find((p: Patient) => p.id === patientId);
    return patient?.full_name || 'Unknown Patient';
  };

  const getPatientInfo = (patientId: number) => {
    const patient = patients.find((p: Patient) => p.id === patientId);
    return patient;
  };

  const getAppointmentInfo = (appointmentId: number | null) => {
    if (!appointmentId) return null;
    return appointments.find((a: Appointment) => a.id === appointmentId);
  };

  const filteredRecords = medicalRecords.filter((record: MedicalRecord) => {
    const patientName = getPatientName(record.patient_id).toLowerCase();
    const diagnosis = record.diagnosis.toLowerCase();
    const symptoms = record.symptoms.toLowerCase();
    
    return patientName.includes(searchTerm.toLowerCase()) ||
           diagnosis.includes(searchTerm.toLowerCase()) ||
           symptoms.includes(searchTerm.toLowerCase());
  });

  const availableAppointments = appointments.filter((appointment: Appointment) => 
    appointment.doctor_id === currentUser.id && 
    appointment.patient_id === formData.patient_id &&
    (appointment.status === 'berlangsung' || appointment.status === 'selesai')
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>📋 Rekam Medis</CardTitle>
              <CardDescription>
                Kelola rekam medis pasien - Dr. {currentUser.full_name}
              </CardDescription>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={resetForm}>+ Buat Rekam Medis</Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Buat Rekam Medis Baru</DialogTitle>
                  <DialogDescription>
                    Masukkan detail pemeriksaan dan diagnosis pasien
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Pasien *</label>
                      <Select
                        value={formData.patient_id.toString()}
                        onValueChange={(value: string) =>
                          setFormData((prev: CreateMedicalRecordInput) => ({ 
                            ...prev, 
                            patient_id: parseInt(value) 
                          }))
                        }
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
                      <label className="text-sm font-medium">Janji Temu (Opsional)</label>
                      <Select
                        value={formData.appointment_id?.toString() || 'none'}
                        onValueChange={(value: string) =>
                          setFormData((prev: CreateMedicalRecordInput) => ({ 
                            ...prev, 
                            appointment_id: value === 'none' ? null : parseInt(value)
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih janji temu" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Tidak ada</SelectItem>
                          {availableAppointments.map((appointment: Appointment) => (
                            <SelectItem key={appointment.id} value={appointment.id.toString()}>
                              {appointment.appointment_date.toLocaleDateString('id-ID')} - {appointment.appointment_date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Gejala *</label>
                    <Textarea
                      value={formData.symptoms}
                      onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                        setFormData((prev: CreateMedicalRecordInput) => ({ ...prev, symptoms: e.target.value }))
                      }
                      placeholder="Deskripsikan gejala yang dialami pasien"
                      rows={3}
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Diagnosis *</label>
                    <Textarea
                      value={formData.diagnosis}
                      onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                        setFormData((prev: CreateMedicalRecordInput) => ({ ...prev, diagnosis: e.target.value }))
                      }
                      placeholder="Diagnosis kondisi pasien"
                      rows={3}
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Tindakan Medis *</label>
                    <Textarea
                      value={formData.medical_actions}
                      onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                        setFormData((prev: CreateMedicalRecordInput) => ({ ...prev, medical_actions: e.target.value }))
                      }
                      placeholder="Tindakan medis yang diberikan"
                      rows={3}
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Catatan Tambahan</label>
                    <Textarea
                      value={formData.notes || ''}
                      onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                        setFormData((prev: CreateMedicalRecordInput) => ({ 
                          ...prev, 
                          notes: e.target.value || null 
                        }))
                      }
                      placeholder="Catatan tambahan (opsional)"
                      rows={2}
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
                      {isLoading ? 'Menyimpan...' : 'Simpan'}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4 mb-6">
            <Input
              placeholder="Cari rekam medis (pasien, diagnosis, gejala)..."
              value={searchTerm}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
              className="max-w-sm"
            />
            <Select
              value={selectedPatient?.toString() || 'all'}
              onValueChange={(value: string) => 
                setSelectedPatient(value === 'all' ? null : parseInt(value))
              }
            >
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter pasien" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Pasien</SelectItem>
                {patients.length > 0 ? (
                  patients.map((patient: Patient) => (
                    <SelectItem key={patient.id} value={patient.id.toString()}>
                      {patient.full_name}
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value="no-patients" disabled>
                    Tidak ada data pasien
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
            <span className="text-sm text-gray-500">
              {filteredRecords.length} rekam medis
            </span>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">
                {medicalRecords.length === 0 ? 'Belum ada rekam medis.' : 'Tidak ada rekam medis yang sesuai pencarian.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-6">
              {filteredRecords.map((record: MedicalRecord) => {
                const patient = getPatientInfo(record.patient_id);
                const appointment = getAppointmentInfo(record.appointment_id);
                
                return (
                  <Card key={record.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="space-y-4">
                        {/* Header */}
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-semibold text-lg">👤 {patient?.full_name}</h3>
                            <p className="text-sm text-gray-500">
                              Kode Pasien: {patient?.patient_code} | 
                              Rekam Medis #{record.id}
                            </p>
                            {appointment && (
                              <p className="text-sm text-blue-600">
                                📅 Dari janji temu: {appointment.appointment_date.toLocaleDateString('id-ID')}
                              </p>
                            )}
                          </div>
                          <div className="text-right text-sm text-gray-500">
                            <p>Dr. {currentUser.full_name}</p>
                            <p>{record.created_at.toLocaleDateString('id-ID')}</p>
                            <p>{record.created_at.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</p>
                          </div>
                        </div>

                        {/* Patient Info */}
                        {patient && (
                          <div className="bg-gray-50 rounded-lg p-4">
                            <h4 className="font-semibold mb-2">Informasi Pasien</h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                              <div>
                                <span className="text-gray-500">Lahir:</span>{' '}
                                {patient.date_of_birth.toLocaleDateString('id-ID')}
                              </div>
                              <div>
                                <span className="text-gray-500">Jenis Kelamin:</span> {patient.gender}
                              </div>
                              <div>
                                <span className="text-gray-500">Gol. Darah:</span> {patient.blood_type || 'Tidak diketahui'}
                              </div>
                              {patient.allergies && (
                                <div className="md:col-span-3">
                                  <span className="text-gray-500">Alergi:</span> {patient.allergies}
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Medical Details */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-4">
                            <div>
                              <h4 className="font-semibold text-red-700 mb-2">🩺 Gejala</h4>
                              <p className="text-sm bg-red-50 p-3 rounded border-l-4 border-red-200">
                                {record.symptoms}
                              </p>
                            </div>
                            
                            <div>
                              <h4 className="font-semibold text-blue-700 mb-2">🔍 Diagnosis</h4>
                              <p className="text-sm bg-blue-50 p-3 rounded border-l-4 border-blue-200">
                                {record.diagnosis}
                              </p>
                            </div>
                          </div>
                          
                          <div className="space-y-4">
                            <div>
                              <h4 className="font-semibold text-green-700 mb-2">💊 Tindakan Medis</h4>
                              <p className="text-sm bg-green-50 p-3 rounded border-l-4 border-green-200">
                                {record.medical_actions}
                              </p>
                            </div>
                            
                            {record.notes && (
                              <div>
                                <h4 className="font-semibold text-gray-700 mb-2">📝 Catatan</h4>
                                <p className="text-sm bg-gray-50 p-3 rounded border-l-4 border-gray-200">
                                  {record.notes}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
