
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { trpc } from '@/utils/trpc';
import { useState, useEffect, useCallback } from 'react';
import type { Prescription, CreatePrescriptionInput, User, Patient, Medicine, MedicalRecord } from '../../../server/src/schema';

interface PrescriptionManagementProps {
  currentUser: User;
}

interface PrescriptionItem {
  medicine_id: number;
  quantity: number;
  instructions: string | null;
}

export function PrescriptionManagement({ currentUser }: PrescriptionManagementProps) {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'dispensed'>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  const [formData, setFormData] = useState<CreatePrescriptionInput>({
    patient_id: 0,
    doctor_id: currentUser.id,
    medical_record_id: null,
    items: []
  });

  const [currentItem, setCurrentItem] = useState<PrescriptionItem>({
    medicine_id: 0,
    quantity: 1,
    instructions: null
  });

  const loadData = useCallback(async () => {
    try {
      const [prescriptionsResult, patientsResult, medicinesResult, recordsResult] = await Promise.all([
        trpc.getPrescriptions.query(),
        trpc.getPatients.query(),
        trpc.getMedicines.query(),
        trpc.getMedicalRecords.query()
      ]);
      
      setPrescriptions(prescriptionsResult);
      setPatients(patientsResult);
      setMedicines(medicinesResult);
      setMedicalRecords(recordsResult);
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
      doctor_id: currentUser.id,
      medical_record_id: null,
      items: []
    });
    setCurrentItem({
      medicine_id: 0,
      quantity: 1,
      instructions: null
    });
  };

  const addItemToForm = () => {
    if (currentItem.medicine_id === 0) return;
    
    const existingItemIndex = formData.items.findIndex(item => item.medicine_id === currentItem.medicine_id);
    
    if (existingItemIndex >= 0) {
      // Update existing item
      const updatedItems = [...formData.items];
      updatedItems[existingItemIndex] = currentItem;
      setFormData((prev: CreatePrescriptionInput) => ({ ...prev, items: updatedItems }));
    } else {
      // Add new item
      setFormData((prev: CreatePrescriptionInput) => ({ 
        ...prev, 
        items: [...prev.items, currentItem] 
      }));
    }
    
    setCurrentItem({
      medicine_id: 0,
      quantity: 1,
      instructions: null
    });
  };

  const removeItemFromForm = (medicineId: number) => {
    setFormData((prev: CreatePrescriptionInput) => ({
      ...prev,
      items: prev.items.filter(item => item.medicine_id !== medicineId)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.items.length === 0) {
      alert('Tambahkan minimal satu obat ke resep');
      return;
    }
    
    setIsLoading(true);
    
    try {
      const newPrescription = await trpc.createPrescription.mutate(formData);
      setPrescriptions((prev: Prescription[]) => [newPrescription, ...prev]);
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Failed to create prescription:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDispense = async (prescriptionId: number) => {
    try {
      await trpc.dispensePrescription.mutate(prescriptionId);
      setPrescriptions((prev: Prescription[]) => 
        prev.map((p: Prescription) => 
          p.id === prescriptionId ? { ...p, status: 'dispensed' } : p
        )
      );
    } catch (error) {
      console.error('Failed to dispense prescription:', error);
    }
  };

  const getPatientName = (patientId: number) => {
    const patient = patients.find((p: Patient) => p.id === patientId);
    return patient?.full_name || 'Unknown Patient';
  };

  const getMedicineName = (medicineId: number) => {
    const medicine = medicines.find((m: Medicine) => m.id === medicineId);
    return medicine?.name || 'Unknown Medicine';
  };

  const getMedicinePrice = (medicineId: number) => {
    const medicine = medicines.find((m: Medicine) => m.id === medicineId);
    return medicine?.price || 0;
  };

  const calculateItemTotal = (item: PrescriptionItem) => {
    return getMedicinePrice(item.medicine_id) * item.quantity;
  };

  const calculateFormTotal = () => {
    return formData.items.reduce((total, item) => total + calculateItemTotal(item), 0);
  };

  const filteredPrescriptions = prescriptions.filter((prescription: Prescription) => {
    const patientName = getPatientName(prescription.patient_id).toLowerCase();
    const matchesSearch = patientName.includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || prescription.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const patientMedicalRecords = medicalRecords.filter((record: MedicalRecord) => 
    record.patient_id === formData.patient_id && record.doctor_id === currentUser.id
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>💊 Manajemen Resep</CardTitle>
              <CardDescription>
                Kelola resep obat pasien - Dr. {currentUser.full_name}
              </CardDescription>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={resetForm}>+ Buat Resep</Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Buat Resep Baru</DialogTitle>
                  <DialogDescription>
                    Buat resep obat untuk pasien
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Patient and Medical Record Selection */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Pasien *</label>
                      <Select
                        value={formData.patient_id.toString()}
                        onValueChange={(value: string) =>
                          setFormData((prev: CreatePrescriptionInput) => ({ 
                            ...prev, 
                            patient_id: parseInt(value),
                            medical_record_id: null // Reset medical record when patient changes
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
                      <label className="text-sm font-medium">Rekam Medis (Opsional)</label>
                      <Select
                        value={formData.medical_record_id?.toString() || 'none'}
                        onValueChange={(value: string) =>
                          setFormData((prev: CreatePrescriptionInput) => ({ 
                            ...prev, 
                            medical_record_id: value === 'none' ? null : parseInt(value)
                          }))
                        }
                        disabled={formData.patient_id === 0}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih rekam medis" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Tidak terkait rekam medis</SelectItem>
                          {patientMedicalRecords.map((record: MedicalRecord) => (
                            <SelectItem key={record.id} value={record.id.toString()}>
                              {record.created_at.toLocaleDateString('id-ID')} - {record.diagnosis.substring(0, 50)}...
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Add Medicine Item */}
                  <div className="border rounded-lg p-4 bg-gray-50">
                    <h3 className="font-semibold mb-4">Tambah Obat</h3>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Obat *</label>
                        <Select
                          value={currentItem.medicine_id.toString()}
                          onValueChange={(value: string) =>
                            setCurrentItem((prev: PrescriptionItem) => ({ 
                              ...prev, 
                              medicine_id: parseInt(value) 
                            }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Pilih obat" />
                          </SelectTrigger>
                          <SelectContent>
                            {medicines.map((medicine: Medicine) => (
                              <SelectItem key={medicine.id} value={medicine.id.toString()}>
                                {medicine.name} - Rp {medicine.price.toLocaleString('id-ID')} (Stok: {medicine.stock_quantity})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Jumlah *</label>
                        <Input
                          type="number"
                          min="1"
                          value={currentItem.quantity}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setCurrentItem((prev: PrescriptionItem) => ({ 
                              ...prev, 
                              quantity: parseInt(e.target.value) || 1 
                            }))
                          }
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Instruksi</label>
                        <Input
                          value={currentItem.instructions || ''}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setCurrentItem((prev: PrescriptionItem) => ({ 
                              ...prev, 
                              instructions: e.target.value || null 
                            }))
                          }
                          placeholder="3x sehari"
                        />
                      </div>
                      
                      <div className="flex items-end">
                        <Button
                          type="button"
                          onClick={addItemToForm}
                          disabled={currentItem.medicine_id === 0}
                          className="w-full"
                        >
                          Tambah
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Current Items */}
                  {formData.items.length > 0 && (
                    <div className="space-y-4">
                      <h3 className="font-semibold">Daftar Obat</h3>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Obat</TableHead>
                            <TableHead>Jumlah</TableHead>
                            <TableHead>Harga Satuan</TableHead>
                            <TableHead>Total</TableHead>
                            <TableHead>Instruksi</TableHead>
                            <TableHead>Aksi</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {formData.items.map((item, index) => (
                            <TableRow key={index}>
                              <TableCell>{getMedicineName(item.medicine_id)}</TableCell>
                              <TableCell>{item.quantity}</TableCell>
                              <TableCell>Rp {getMedicinePrice(item.medicine_id).toLocaleString('id-ID')}</TableCell>
                              <TableCell>Rp {calculateItemTotal(item).toLocaleString('id-ID')}</TableCell>
                              <TableCell>{item.instructions || '-'}</TableCell>
                              <TableCell>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => removeItemFromForm(item.medicine_id)}
                                >
                                  Hapus
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                          <TableRow>
                            <TableCell colSpan={3} className="font-semibold">Total Resep</TableCell>
                            <TableCell className="font-semibold">Rp {calculateFormTotal().toLocaleString('id-ID')}</TableCell>
                            <TableCell colSpan={2}></TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </div>
                  )}
                  
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsDialogOpen(false)}
                    >
                      Batal
                    </Button>
                    <Button type="submit" disabled={isLoading || formData.items.length === 0}>
                      {isLoading ? 'Menyimpan...' : 'Simpan Resep'}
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
              placeholder="Cari resep (pasien)..."
              value={searchTerm}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
              className="max-w-sm"
            />
            <Select
              value={statusFilter}
              onValueChange={(value: 'all' | 'pending' | 'dispensed') => setStatusFilter(value)}
            >
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="dispensed">Sudah Diberikan</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-sm text-gray-500">
              {filteredPrescriptions.length} dari {prescriptions.length} resep
            </span>
          </div>

          {filteredPrescriptions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">
                {prescriptions.length === 0 ? 'Belum ada resep.' : 'Tidak ada resep yang sesuai filter.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-6">
              {filteredPrescriptions.map((prescription: Prescription) => (
                <Card key={prescription.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="space-y-4">
                      {/* Header */}
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center space-x-2 mb-2">
                            <h3 className="font-semibold text-lg">👤 {getPatientName(prescription.patient_id)}</h3>
                            <Badge variant={prescription.status === 'pending' ? 'secondary' : 'default'}>
                              {prescription.status === 'pending' ? '⏳ Pending' : '✅ Diberikan'}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-500">
                            Resep #{prescription.id} | Dr. {currentUser.full_name}
                          </p>
                          <p className="text-sm text-gray-500">
                            📅 {prescription.created_at.toLocaleDateString('id-ID')} - {prescription.created_at.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-lg">
                            Total: Rp {prescription.total_amount.toLocaleString('id-ID')}
                          </p>
                          {prescription.status === 'pending' && (
                            <Button
                              size="sm"
                              onClick={() => handleDispense(prescription.id)}
                              className="mt-2"
                            >
                              Berikan Obat
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* This would show prescription items in a real implementation */}
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <p className="text-sm text-blue-800">
                          <strong>📋 Catatan:</strong> Detail obat dalam resep akan ditampilkan setelah implementasi handler getPrescriptionItems
                        </p>
                      </div>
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
