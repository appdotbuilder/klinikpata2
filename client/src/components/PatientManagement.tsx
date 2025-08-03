
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { trpc } from '@/utils/trpc';
import { useState, useEffect, useCallback } from 'react';
import type { Patient, CreatePatientInput, UpdatePatientInput, Gender, BloodType } from '../../../server/src/schema';

interface PatientManagementProps {
  readOnly?: boolean;
}

export function PatientManagement({ readOnly = false }: PatientManagementProps) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  
  const [formData, setFormData] = useState<CreatePatientInput>({
    full_name: '',
    date_of_birth: new Date(),
    gender: 'laki-laki',
    phone_number: '',
    address: '',
    blood_type: null,
    allergies: null,
    medical_history: null
  });

  const loadPatients = useCallback(async () => {
    try {
      const result = await trpc.getPatients.query();
      setPatients(result);
    } catch (error) {
      console.error('Failed to load patients:', error);
    }
  }, []);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  const resetForm = () => {
    setFormData({
      full_name: '',
      date_of_birth: new Date(),
      gender: 'laki-laki',
      phone_number: '',
      address: '',
      blood_type: null,
      allergies: null,
      medical_history: null
    });
    setEditingPatient(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      if (editingPatient) {
        // Update patient
        const updateData: UpdatePatientInput = {
          id: editingPatient.id,
          ...formData
        };
        const updatedPatient = await trpc.updatePatient.mutate(updateData);
        setPatients((prev: Patient[]) => 
          prev.map((p: Patient) => p.id === editingPatient.id ? updatedPatient : p)
        );
      } else {
        // Create new patient
        const newPatient = await trpc.createPatient.mutate(formData);
        setPatients((prev: Patient[]) => [...prev, newPatient]);
      }
      
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Failed to save patient:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (patient: Patient) => {
    setEditingPatient(patient);
    setFormData({
      full_name: patient.full_name,
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      phone_number: patient.phone_number,
      address: patient.address,
      blood_type: patient.blood_type,
      allergies: patient.allergies,
      medical_history: patient.medical_history
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (patientId: number) => {
    try {
      await trpc.deletePatient.mutate(patientId);
      setPatients((prev: Patient[]) => prev.filter((p: Patient) => p.id !== patientId));
    } catch (error) {
      console.error('Failed to delete patient:', error);
    }
  };

  const filteredPatients = patients.filter((patient: Patient) =>
    patient.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.patient_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.phone_number.includes(searchTerm)
  );

  const genderOptions: { value: Gender; label: string }[] = [
    { value: 'laki-laki', label: 'Laki-laki' },
    { value: 'perempuan', label: 'Perempuan' }
  ];

  const bloodTypeOptions: { value: BloodType; label: string }[] = [
    { value: 'A+', label: 'A+' },
    { value: 'A-', label: 'A-' },
    { value: 'B+', label: 'B+' },
    { value: 'B-', label: 'B-' },
    { value: 'AB+', label: 'AB+' },
    { value: 'AB-', label: 'AB-' },
    { value: 'O+', label: 'O+' },
    { value: 'O-', label: 'O-' }
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>👥 Manajemen Pasien</CardTitle>
              <CardDescription>
                Kelola data pasien klinik {readOnly ? '(Hanya Baca)' : ''}
              </CardDescription>
            </div>
            {!readOnly && (
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button onClick={resetForm}>+ Tambah Pasien</Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>
                      {editingPatient ? 'Edit Pasien' : 'Tambah Pasien Baru'}
                    </DialogTitle>
                    <DialogDescription>
                      {editingPatient ? 'Perbarui informasi pasien' : 'Masukkan data pasien baru'}
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Nama Lengkap *</label>
                        <Input
                          value={formData.full_name}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setFormData((prev: CreatePatientInput) => ({ ...prev, full_name: e.target.value }))
                          }
                          placeholder="Nama lengkap pasien"
                          required
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Tanggal Lahir *</label>
                        <Input
                          type="date"
                          value={formData.date_of_birth.toISOString().split('T')[0]}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setFormData((prev: CreatePatientInput) => ({ 
                              ...prev, 
                              date_of_birth: new Date(e.target.value) 
                            }))
                          }
                          required
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Jenis Kelamin *</label>
                        <Select
                          value={formData.gender}
                          onValueChange={(value: Gender) =>
                            setFormData((prev: CreatePatientInput) => ({ ...prev, gender: value }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {genderOptions.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Nomor Telepon *</label>
                        <Input
                          value={formData.phone_number}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setFormData((prev: CreatePatientInput) => ({ ...prev, phone_number: e.target.value }))
                          }
                          placeholder="08xxxxxxxxx"
                          required
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Golongan Darah</label>
                        <Select
                          value={formData.blood_type || 'unknown'}
                          onValueChange={(value: BloodType | 'unknown') =>
                            setFormData((prev: CreatePatientInput) => ({ 
                              ...prev, 
                              blood_type: value === 'unknown' ? null : value 
                            }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Pilih golongan darah" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="unknown">Tidak diketahui</SelectItem>
                            {bloodTypeOptions.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Alamat *</label>
                      <Textarea
                        value={formData.address}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                          setFormData((prev: CreatePatientInput) => ({ ...prev, address: e.target.value }))
                        }
                        placeholder="Alamat lengkap pasien"
                        rows={3}
                        required
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Alergi</label>
                      <Textarea
                        value={formData.allergies || ''}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                          setFormData((prev: CreatePatientInput) => ({ 
                            ...prev, 
                            allergies: e.target.value || null 
                          }))
                        }
                        placeholder="Alergi yang dimiliki pasien (opsional)"
                        rows={2}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Riwayat Medis</label>
                      <Textarea
                        value={formData.medical_history || ''}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                          setFormData((prev: CreatePatientInput) => ({ 
                            ...prev, 
                            medical_history: e.target.value || null 
                          }))
                        }
                        placeholder="Riwayat penyakit pasien (opsional)"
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
                        {isLoading ? 'Menyimpan...' : (editingPatient ? 'Perbarui' : 'Simpan')}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2 mb-6">
            <Input
              placeholder="Cari pasien (nama, kode, telepon)..."
              value={searchTerm}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
              className="max-w-sm"
            />
            <span className="text-sm text-gray-500">
              {filteredPatients.length} dari {patients.length} pasien
            </span>
          </div>

          {filteredPatients.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">
                {patients.length === 0 ? 'Belum ada data pasien.' : 'Tidak ada pasien yang sesuai pencarian.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredPatients.map((patient: Patient) => (
                <Card key={patient.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-semibold text-lg">{patient.full_name}</h3>
                
                          <Badge variant="secondary">{patient.patient_code}</Badge>
                          <Badge variant={patient.gender === 'laki-laki' ? 'default' : 'secondary'}>
                            {patient.gender === 'laki-laki' ? '👨' : '👩'} {patient.gender}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-1 md: grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                          <div>
                            <span className="text-gray-500">Lahir:</span>{' '}
                            {patient.date_of_birth.toLocaleDateString('id-ID')}
                          </div>
                          <div>
                            <span className="text-gray-500">Telepon:</span> {patient.phone_number}
                          </div>
                          {patient.blood_type && (
                            <div>
                              <span className="text-gray-500">Gol. Darah:</span>{' '}
                              <Badge variant="outline">{patient.blood_type}</Badge>
                            </div>
                          )}
                          <div className="md:col-span-2 lg:col-span-3">
                            <span className="text-gray-500">Alamat:</span> {patient.address}
                          </div>
                          {patient.allergies && (
                            <div className="md:col-span-2 lg:col-span-3">
                              <span className="text-gray-500">Alergi:</span> {patient.allergies}
                            </div>
                          )}
                        </div>
                        
                        <p className="text-xs text-gray-400">
                          Terdaftar: {patient.created_at.toLocaleDateString('id-ID')}
                        </p>
                      </div>
                      
                      {!readOnly && (
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEdit(patient)}
                          >
                            Edit
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button size="sm" variant="destructive">
                                Hapus
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Konfirmasi Hapus</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Apakah Anda yakin ingin menghapus pasien <strong>{patient.full_name}</strong>?
                                  Tindakan ini tidak dapat dibatalkan.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Batal</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(patient.id)}
                                  className="bg-red-600 hover:bg-red-700"
                                >
                                  Hapus
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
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
