
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { trpc } from '@/utils/trpc';
import { useState, useEffect, useCallback } from 'react';
import type { Medicine, CreateMedicineInput, UpdateMedicineInput, Service, CreateServiceInput, UpdateServiceInput, UserRole } from '../../../server/src/schema';

interface InventoryManagementProps {
  userRole: UserRole;
}

export function InventoryManagement({ userRole }: InventoryManagementProps) {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('medicines');
  const [isLoading, setIsLoading] = useState(false);
  const [isMedicineDialogOpen, setIsMedicineDialogOpen] = useState(false);
  const [isServiceDialogOpen, setIsServiceDialogOpen] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState<Medicine | null>(null);
  const [editingService, setEditingService] = useState<Service | null>(null);
  
  const [medicineFormData, setMedicineFormData] = useState<CreateMedicineInput>({
    name: '',
    description: null,
    unit: '',
    stock_quantity: 0,
    price: 0
  });

  const [serviceFormData, setServiceFormData] = useState<CreateServiceInput>({
    name: '',
    description: null,
    price: 0
  });

  const loadData = useCallback(async () => {
    try {
      const [medicinesResult, servicesResult] = await Promise.all([
        trpc.getMedicines.query(),
        trpc.getServices.query()
      ]);
      
      setMedicines(medicinesResult);
      setServices(servicesResult);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Medicine functions
  const resetMedicineForm = () => {
    setMedicineFormData({
      name: '',
      description: null,
      unit: '',
      stock_quantity: 0,
      price: 0
    });
    setEditingMedicine(null);
  };

  const handleMedicineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      if (editingMedicine) {
        const updateData: UpdateMedicineInput = {
          id: editingMedicine.id,
          ...medicineFormData
        };
        const updatedMedicine = await trpc.updateMedicine.mutate(updateData);
        setMedicines((prev: Medicine[]) => 
          prev.map((m: Medicine) => m.id === editingMedicine.id ? updatedMedicine : m)
        );
      } else {
        const newMedicine = await trpc.createMedicine.mutate(medicineFormData);
        setMedicines((prev: Medicine[]) => [...prev, newMedicine]);
      }
      
      setIsMedicineDialogOpen(false);
      resetMedicineForm();
    } catch (error) {
      console.error('Failed to save medicine:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditMedicine = (medicine: Medicine) => {
    setEditingMedicine(medicine);
    setMedicineFormData({
      name: medicine.name,
      description: medicine.description,
      unit: medicine.unit,
      stock_quantity: medicine.stock_quantity,
      price: medicine.price
    });
    setIsMedicineDialogOpen(true);
  };

  // Service functions
  const resetServiceForm = () => {
    setServiceFormData({
      name: '',
      description: null,
      price: 0
    });
    setEditingService(null);
  };

  const handleServiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      if (editingService) {
        const updateData: UpdateServiceInput = {
          id: editingService.id,
          ...serviceFormData
        };
        const updatedService = await trpc.updateService.mutate(updateData);
        setServices((prev: Service[]) => 
          prev.map((s: Service) => s.id === editingService.id ? updatedService : s)
        );
      } else {
        const newService = await trpc.createService.mutate(serviceFormData);
        setServices((prev: Service[]) => [...prev, newService]);
      }
      
      setIsServiceDialogOpen(false);
      resetServiceForm();
    } catch (error) {
      console.error('Failed to save service:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditService = (service: Service) => {
    setEditingService(service);
    setServiceFormData({
      name: service.name,
      description: service.description,
      price: service.price
    });
    setIsServiceDialogOpen(true);
  };

  const handleToggleServiceStatus = async (serviceId: number, currentStatus: boolean) => {
    try {
      const updateData: UpdateServiceInput = {
        id: serviceId,
        is_active: !currentStatus
      };
      const updatedService = await trpc.updateService.mutate(updateData);
      setServices((prev: Service[]) => 
        prev.map((s: Service) => s.id === serviceId ? updatedService : s)
      );
    } catch (error) {
      console.error('Failed to toggle service status:', error);
    }
  };

  const filteredMedicines = medicines.filter((medicine: Medicine) =>
    medicine.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    medicine.unit.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredServices = services.filter((service: Service) =>
    service.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const canEdit = userRole === 'resepsionis';

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>📦 Manajemen Inventaris</CardTitle>
          <CardDescription>
            Kelola stok obat dan layanan klinik {!canEdit ? '(Hanya Baca)' : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="medicines">💊 Obat-obatan</TabsTrigger>
              <TabsTrigger value="services">🏥 Layanan</TabsTrigger>
            </TabsList>

            <TabsContent value="medicines" className="space-y-6">
              <div className="flex justify-between items-center">
                <Input
                  placeholder="Cari obat (nama, satuan)..."
                  value={searchTerm}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
                  className="max-w-sm"
                />
                {canEdit && (
                  <Dialog open={isMedicineDialogOpen} onOpenChange={setIsMedicineDialogOpen}>
                    <DialogTrigger asChild>
                      <Button onClick={resetMedicineForm}>+ Tambah Obat</Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>
                          {editingMedicine ? 'Edit Obat' : 'Tambah Obat Baru'}
                        </DialogTitle>
                        <DialogDescription>
                          {editingMedicine ? 'Perbarui informasi obat' : 'Masukkan data obat baru'}
                        </DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handleMedicineSubmit} className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Nama Obat *</label>
                          <Input
                            value={medicineFormData.name}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                              setMedicineFormData((prev: CreateMedicineInput) => ({ 
                                ...prev, 
                                name: e.target.value 
                              }))
                            }
                            placeholder="Nama obat"
                            required
                          />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="text-sm font-medium">Satuan *</label>
                            <Input
                              value={medicineFormData.unit}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                setMedicineFormData((prev: CreateMedicineInput) => ({ 
                                  ...prev, 
                                  unit: e.target.value 
                                }))
                              }
                              placeholder="tablet, botol, dll"
                              required
                            />
                          </div>
                          
                          <div className="space-y-2">
                            <label className="text-sm font-medium">Stok *</label>
                            <Input
                              type="number"
                              min="0"
                              value={medicineFormData.stock_quantity}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                setMedicineFormData((prev: CreateMedicineInput) => ({ 
                                  ...prev, 
                                  stock_quantity: parseInt(e.target.value) || 0 
                                }))
                              }
                              required
                            />
                          </div>
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Harga *</label>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={medicineFormData.price}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                              setMedicineFormData((prev: CreateMedicineInput) => ({ 
                                ...prev, 
                                price: parseFloat(e.target.value) || 0 
                              }))
                            }
                            required
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Deskripsi</label>
                          <Textarea
                            value={medicineFormData.description || ''}
                            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                              setMedicineFormData((prev: CreateMedicineInput) => ({ 
                                ...prev, 
                                description: e.target.value || null 
                              }))
                            }
                            placeholder="Deskripsi obat (opsional)"
                            rows={3}
                          />
                        </div>
                        
                        <DialogFooter>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsMedicineDialogOpen(false)}
                          >
                            Batal
                          </Button>
                          <Button type="submit" disabled={isLoading}>
                            {isLoading ? 'Menyimpan...' : (editingMedicine ? 'Perbarui' : 'Simpan')}
                          </Button>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                  </Dialog>
                )}
              </div>

              {filteredMedicines.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">
                    {medicines.length === 0 ? 'Belum ada data obat.' : 'Tidak ada obat yang sesuai pencarian.'}
                  </p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {filteredMedicines.map((medicine: Medicine) => (
                    <Card key={medicine.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                          <div className="space-y-2">
                            <h3 className="font-semibold text-lg">{medicine.name}</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                              <div>
                                <span className="text-gray-500">Stok:</span>{' '}
                                <Badge variant={medicine.stock_quantity > 10 ? 'default' : 'destructive'}>
                                  {medicine.stock_quantity} {medicine.unit}
                                </Badge>
                              </div>
                              <div>
                                <span className="text-gray-500">Harga:</span>{' '}
                                <span className="font-semibold">Rp {medicine.price.toLocaleString('id-ID')}</span>
                              </div>
                              <div>
                                <span className="text-gray-500">Per:</span> {medicine.unit}
                              </div>
                            </div>
                            {medicine.description && (
                              <p className="text-sm text-gray-600">{medicine.description}</p>
                            )}
                            <p className="text-xs text-gray-400">
                              Ditambahkan: {medicine.created_at.toLocaleDateString('id-ID')}
                            </p>
                          </div>
                          
                          {canEdit && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditMedicine(medicine)}
                            >
                              Edit
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="services" className="space-y-6">
              <div className="flex justify-between items-center">
                <Input
                  placeholder="Cari layanan..."
                  value={searchTerm}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
                  className="max-w-sm"
                />
                {canEdit && (
                  <Dialog open={isServiceDialogOpen} onOpenChange={setIsServiceDialogOpen}>
                    <DialogTrigger asChild>
                      <Button onClick={resetServiceForm}>+ Tambah Layanan</Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>
                          {editingService ? 'Edit Layanan' : 'Tambah Layanan Baru'}
                        </DialogTitle>
                        <DialogDescription>
                          {editingService ? 'Perbarui informasi layanan' : 'Masukkan data layanan baru'}
                        </DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handleServiceSubmit} className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Nama Layanan *</label>
                          <Input
                            value={serviceFormData.name}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                              setServiceFormData((prev: CreateServiceInput) => ({ 
                                ...prev, 
                                name: e.target.value 
                              }))
                            }
                            placeholder="Nama layanan"
                            required
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Harga *</label>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={serviceFormData.price}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                              setServiceFormData((prev: CreateServiceInput) => ({ 
                                ...prev, 
                                price: parseFloat(e.target.value) || 0 
                              }))
                            }
                            required
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Deskripsi</label>
                          <Textarea
                            value={serviceFormData.description || ''}
                            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                              setServiceFormData((prev: CreateServiceInput) => ({ 
                                ...prev, 
                                description: e.target.value || null 
                              }))
                            }
                            placeholder="Deskripsi layanan (opsional)"
                            rows={3}
                          />
                        </div>
                        
                        <DialogFooter>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsServiceDialogOpen(false)}
                          >
                            Batal
                          </Button>
                          <Button type="submit" disabled={isLoading}>
                            {isLoading ? 'Menyimpan...' : (editingService ? 'Perbarui' : 'Simpan')}
                          </Button>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                  </Dialog>
                )}
              </div>

              {filteredServices.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">
                    {services.length === 0 ? 'Belum ada data layanan.' : 'Tidak ada layanan yang sesuai pencarian.'}
                  </p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {filteredServices.map((service: Service) => (
                    <Card key={service.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <h3 className="font-semibold text-lg">{service.name}</h3>
                              <Badge variant={service.is_active ? 'default' : 'secondary'}>
                                {service.is_active ? '✅ Aktif' : '❌ Nonaktif'}
                              </Badge>
                            </div>
                            <div className="text-sm">
                              <span className="text-gray-500">Harga:</span>{' '}
                              <span className="font-semibold text-lg">Rp {service.price.toLocaleString('id-ID')}</span>
                            </div>
                            {service.description && (
                              <p className="text-sm text-gray-600">{service.description}</p>
                            )}
                            <p className="text-xs text-gray-400">
                              Ditambah: {service.created_at.toLocaleDateString('id-ID')}
                            </p>
                          </div>
                          
                          {canEdit && (
                            <div className="flex space-x-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEditService(service)}
                              >
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant={service.is_active ? 'destructive' : 'default'}
                                onClick={()=> handleToggleServiceStatus(service.id, service.is_active)}
                              >
                                {service.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                              </Button>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
