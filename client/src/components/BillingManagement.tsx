
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { trpc } from '@/utils/trpc';
import { useState, useEffect, useCallback } from 'react';
import type { Bill, CreateBillInput, ProcessPaymentInput, Patient, Service, PaymentStatus, PaymentMethod } from '../../../server/src/schema';

interface BillItem {
  service_id: number | null;
  prescription_id: number | null;
  description: string;
  quantity: number;
  unit_price: number;
}

export function BillingManagement() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | 'all'>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [isBillDialogOpen, setIsBillDialogOpen] = useState(false);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  
  const [billFormData, setBillFormData] = useState<CreateBillInput>({
    patient_id: 0,
    appointment_id: null,
    items: []
  });

  const [paymentFormData, setPaymentFormData] = useState<ProcessPaymentInput>({
    bill_id: 0,
    payment_amount: 0,
    payment_method: 'cash'
  });

  const [currentItem, setCurrentItem] = useState<BillItem>({
    service_id: null,
    prescription_id: null,
    description: '',
    quantity: 1,
    unit_price: 0
  });

  const loadData = useCallback(async () => {
    try {
      const [billsResult, patientsResult, servicesResult] = await Promise.all([
        trpc.getBills.query(),
        trpc.getPatients.query(),
        trpc.getServices.query(true) // Only active services
      ]);
      
      setBills(billsResult);
      setPatients(patientsResult);
      setServices(servicesResult);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetBillForm = () => {
    setBillFormData({
      patient_id: 0,
      appointment_id: null,
      items: []
    });
    setCurrentItem({
      service_id: null,
      prescription_id: null,
      description: '',
      quantity: 1,
      unit_price: 0
    });
  };

  const addItemToBill = () => {
    if (!currentItem.description || currentItem.unit_price <= 0) return;
    
    setBillFormData((prev: CreateBillInput) => ({ 
      ...prev, 
      items: [...prev.items, currentItem] 
    }));
    
    setCurrentItem({
      service_id: null,
      prescription_id: null,
      description: '',
      quantity: 1,
      unit_price: 0
    });
  };

  const removeItemFromBill = (index: number) => {
    setBillFormData((prev: CreateBillInput) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  const handleServiceSelect = (serviceId: string) => {
    if (serviceId === 'manual') {
      setCurrentItem((prev: BillItem) => ({
        ...prev,
        service_id: null,
        description: '',
        unit_price: 0
      }));
      return;
    }

    const service = services.find((s: Service) => s.id === parseInt(serviceId));
    if (service) {
      setCurrentItem((prev: BillItem) => ({
        ...prev,
        service_id: service.id,
        description: service.name,
        unit_price: service.price
      }));
    }
  };

  const calculateBillTotal = () => {
    return billFormData.items.reduce((total, item) => total + (item.quantity * item.unit_price), 0);
  };

  const handleBillSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (billFormData.items.length === 0) {
      alert('Tambahkan minimal satu item ke tagihan');
      return;
    }
    
    setIsLoading(true);
    
    try {
      const newBill = await trpc.createBill.mutate(billFormData);
      setBills((prev: Bill[]) => [newBill, ...prev]);
      setIsBillDialogOpen(false);
      resetBillForm();
    } catch (error) {
      console.error('Failed to create bill:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBill) return;
    
    setIsLoading(true);
    
    try {
      const paymentResult = await trpc.processPayment.mutate(paymentFormData);
      const { bill: updatedBill, change } = paymentResult;
      
      setBills((prev: Bill[]) => 
        prev.map((b: Bill) => b.id === selectedBill.id ? updatedBill : b)
      );
      
      // Show change amount if payment method is cash
      if (paymentFormData.payment_method === 'cash' && change > 0) {
        alert(`Kembalian: Rp ${change.toLocaleString('id-ID')}`);
      }
      
      setIsPaymentDialogOpen(false);
      setSelectedBill(null);
    } catch (error) {
      console.error('Failed to process payment:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const openPaymentDialog = (bill: Bill) => {
    setSelectedBill(bill);
    setPaymentFormData({
      bill_id: bill.id,
      payment_amount: bill.total_amount - bill.paid_amount,
      payment_method: 'cash'
    });
    setIsPaymentDialogOpen(true);
  };

  const getPatientName = (patientId: number) => {
    const patient = patients.find((p: Patient) => p.id === patientId);
    return patient?.full_name || 'Unknown Patient';
  };

  const getStatusBadge = (status: PaymentStatus) => {
    const statusConfig = {
      belum_bayar: { label: 'Belum Bayar', variant: 'destructive' as const, emoji: '❌' },
      sebagian: { label: 'Sebagian', variant: 'secondary' as const, emoji: '⚠️' },
      lunas: { label: 'Lunas', variant: 'default' as const, emoji: '✅' }
    };
    
    const config = statusConfig[status];
    return (
      <Badge variant={config.variant}>
        {config.emoji} {config.label}
      </Badge>
    );
  };

  const filteredBills = bills.filter((bill: Bill) => {
    const patientName = getPatientName(bill.patient_id).toLowerCase();
    const matchesSearch = patientName.includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || bill.payment_status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const statusOptions: { value: PaymentStatus | 'all'; label: string }[] = [
    { value: 'all', label: 'Semua Status' },
    { value: 'belum_bayar', label: 'Belum Bayar' },
    { value: 'sebagian', label: 'Sebagian' },
    { value: 'lunas', label: 'Lunas' }
  ];

  const paymentMethodOptions: { value: PaymentMethod; label: string }[] = [
    { value: 'cash', label: 'Tunai' },
    { value: 'bank_transfer', label: 'Transfer Bank' },
    { value: 'card', label: 'Kartu' }
  ];

  const calculatePaymentChange = () => {
    if (!selectedBill) return 0;
    const remainingAmount = selectedBill.total_amount - selectedBill.paid_amount;
    return Math.max(0, paymentFormData.payment_amount - remainingAmount);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>💰 Manajemen Pembayaran</CardTitle>
              <CardDescription>
                Kelola tagihan dan pembayaran pasien
              </CardDescription>
            </div>
            <Dialog open={isBillDialogOpen} onOpenChange={setIsBillDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={resetBillForm}>+ Buat Tagihan</Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Buat Tagihan Baru</DialogTitle>
                  <DialogDescription>
                    Buat tagihan untuk layanan dan obat pasien
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleBillSubmit} className="space-y-6">
                  {/* Patient Selection */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Pasien *</label>
                    <Select
                      value={billFormData.patient_id.toString()}
                      onValueChange={(value: string) =>
                        setBillFormData((prev: CreateBillInput) => ({ 
                          ...prev, 
                          patient_id: parseInt(value) 
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih pasien" />
                      </SelectTrigger>
                      <SelectContent>
                        {patients.length > 0 ? (
                          patients.map((patient: Patient) => (
                            <SelectItem key={patient.id} value={patient.id.toString()}>
                              {patient.full_name} ({patient.patient_code})
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="no-patients" disabled>
                            Tidak ada data pasien
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Add Item */}
                  <div className="border rounded-lg p-4 bg-gray-50">
                    <h3 className="font-semibold mb-4">Tambah Item</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Layanan (Opsional)</label>
                        <Select
                          value={currentItem.service_id?.toString() || 'manual'}
                          onValueChange={handleServiceSelect}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Pilih layanan" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="manual">Input Manual</SelectItem>
                            {services.map((service: Service) => (
                              <SelectItem key={service.id} value={service.id.toString()}>
                                {service.name} - Rp {service.price.toLocaleString('id-ID')}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Deskripsi *</label>
                        <Input
                          value={currentItem.description}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setCurrentItem((prev: BillItem) => ({ 
                              ...prev, 
                              description: e.target.value 
                            }))
                          }
                          placeholder="Nama layanan/obat"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Jumlah *</label>
                        <Input
                          type="number"
                          min="1"
                          value={currentItem.quantity}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setCurrentItem((prev: BillItem) => ({ 
                              ...prev, 
                              quantity: parseInt(e.target.value) || 1 
                            }))
                          }
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Harga Satuan *</label>
                        <Input
                          type="number"
                          min="0"
                          value={currentItem.unit_price}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setCurrentItem((prev: BillItem) => ({ 
                              ...prev, 
                              unit_price: parseFloat(e.target.value) || 0 
                            }))
                          }
                        />
                      </div>
                      
                      <div className="flex items-end">
                        <Button
                          type="button"
                          onClick={addItemToBill}
                          disabled={!currentItem.description || currentItem.unit_price <= 0}
                          className="w-full"
                        >
                          Tambah
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Current Items */}
                  {billFormData.items.length > 0 && (
                    <div className="space-y-4">
                      <h3 className="font-semibold">Daftar Item Tagihan</h3>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Deskripsi</TableHead>
                            <TableHead>Jumlah</TableHead>
                            <TableHead>Harga Satuan</TableHead>
                            <TableHead>Total</TableHead>
                            <TableHead>Aksi</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {billFormData.items.map((item, index) => (
                            <TableRow key={index}>
                              <TableCell>{item.description}</TableCell>
                              <TableCell>{item.quantity}</TableCell>
                              <TableCell>Rp {item.unit_price.toLocaleString('id-ID')}</TableCell>
                              <TableCell>Rp {(item.quantity * item.unit_price).toLocaleString('id-ID')}</TableCell>
                              <TableCell>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => removeItemFromBill(index)}
                                >
                                  Hapus
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                          <TableRow>
                            <TableCell colSpan={3} className="font-semibold">Total Tagihan</TableCell>
                            <TableCell className="font-semibold">Rp {calculateBillTotal().toLocaleString('id-ID')}</TableCell>
                            <TableCell></TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </div>
                  )}
                  
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsBillDialogOpen(false)}
                    >
                      Batal
                    </Button>
                    <Button type="submit" disabled={isLoading || billFormData.items.length === 0}>
                      {isLoading ? 'Membuat...' : 'Buat Tagihan'}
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
              placeholder="Cari tagihan (pasien)..."
              value={searchTerm}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
              className="max-w-sm"
            />
            <Select
              value={statusFilter}
              onValueChange={(value: PaymentStatus | 'all') => setStatusFilter(value)}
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
              {filteredBills.length} dari {bills.length} tagihan
            </span>
          </div>

          {filteredBills.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">
                {bills.length === 0 ? 'Belum ada tagihan.' : 'Tidak ada tagihan yang sesuai filter.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredBills.map((bill: Bill) => (
                <Card key={bill.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-semibold text-lg">👤 {getPatientName(bill.patient_id)}</h3>
                          {getStatusBadge(bill.payment_status)}
                          <span className="text-sm text-gray-500">#{bill.id}</span>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                          <div>
                            <span className="text-gray-500">Total:</span>{' '}
                            <span className="font-semibold">Rp {bill.total_amount.toLocaleString('id-ID')}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">Dibayar:</span>{' '}
                            <span className="font-semibold text-green-600">Rp {bill.paid_amount.toLocaleString('id-ID')}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">Sisa:</span>{' '}
                            <span className="font-semibold text-red-600">
                              Rp {(bill.total_amount - bill.paid_amount).toLocaleString('id-ID')}
                            </span>
                          </div>
                          {bill.payment_method && (
                            <div>
                              <span className="text-gray-500">Metode:</span>{' '}
                              {paymentMethodOptions.find(m => m.value === bill.payment_method)?.label || 'Unknown'}
                            </div>
                          )}
                        </div>
                        
                        <p className="text-xs text-gray-400">
                          Dibuat: {bill.created_at.toLocaleDateString('id-ID')}
                        </p>
                      </div>
                      
                      <div className="space-y-2">
                        {bill.payment_status !== 'lunas' && (
                          <Button
                            size="sm"
                            onClick={() => openPaymentDialog(bill)}
                          >
                            Proses Bayar
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment Dialog */}
      <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Proses Pembayaran</DialogTitle>
            <DialogDescription>
              Masukkan detail pembayaran untuk tagihan #{selectedBill?.id}
            </DialogDescription>
          </DialogHeader>
          {selectedBill && (
            <form onSubmit={handlePaymentSubmit} className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span>Total Tagihan:</span>
                  <span className="font-semibold">Rp {selectedBill.total_amount.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between">
                  <span>Sudah Dibayar:</span>
                  <span className="text-green-600">Rp {selectedBill.paid_amount.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="font-semibold">Sisa:</span>
                  <span className="font-semibold text-red-600">
                    Rp {(selectedBill.total_amount - selectedBill.paid_amount).toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Jumlah Bayar *</label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={paymentFormData.payment_amount}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setPaymentFormData((prev: ProcessPaymentInput) => ({ 
                      ...prev, 
                      payment_amount: parseFloat(e.target.value) || 0 
                    }))
                  }
                  required
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Metode Pembayaran *</label>
                <Select
                  value={paymentFormData.payment_method}
                  onValueChange={(value: PaymentMethod) =>
                    setPaymentFormData((prev: ProcessPaymentInput) => ({ 
                      ...prev, 
                      payment_method: value 
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {paymentMethodOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Show change calculation for cash payments */}
              {paymentFormData.payment_method === 'cash' && paymentFormData.payment_amount > 0 && (
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Kembalian:</span>
                    <span className="font-semibold text-blue-600">
                      Rp {calculatePaymentChange().toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              )}
              
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsPaymentDialogOpen(false)}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Memproses...' : 'Konfirmasi Bayar'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
