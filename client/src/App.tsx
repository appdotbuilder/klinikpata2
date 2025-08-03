
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { trpc } from '@/utils/trpc';
import { useState, useEffect, useCallback } from 'react';
import type { User, LoginInput, DashboardStats } from '../../server/src/schema';

// Import feature components
import { PatientManagement } from '@/components/PatientManagement';
import { AppointmentManagement } from '@/components/AppointmentManagement';
import { MedicalRecordManagement } from '@/components/MedicalRecordManagement';
import { PrescriptionManagement } from '@/components/PrescriptionManagement';
import { BillingManagement } from '@/components/BillingManagement';
import { InventoryManagement } from '@/components/InventoryManagement';
import { UserManagement } from '@/components/UserManagement';
import { NonMedicalSales } from '@/components/NonMedicalSales';

function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [loginData, setLoginData] = useState<LoginInput>({
    username: '',
    password: ''
  });
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Load dashboard stats for authenticated users
  const loadDashboardStats = useCallback(async () => {
    if (!currentUser) return;
    try {
      const stats = await trpc.getDashboardStats.query();
      setDashboardStats(stats);
    } catch (error) {
      console.error('Failed to load dashboard stats:', error);
    }
  }, [currentUser]);

  useEffect(() => {
    loadDashboardStats();
  }, [loadDashboardStats]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setLoginError(null);
    
    try {
      const result = await trpc.login.mutate(loginData);
      if (result && result.user) {
        setCurrentUser(result.user);
        // Store token for future requests (in real app, this would be handled by auth context)
        localStorage.setItem('auth_token', result.token);
      } else {
        setLoginError('Username atau password salah');
      }
    } catch (error) {
      console.error('Login failed:', error);
      setLoginError('Terjadi kesalahan saat login');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setDashboardStats(null);
    localStorage.removeItem('auth_token');
    setLoginData({ username: '', password: '' });
  };

  // Login screen
  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-blue-900">🏥 Klinik PaTa2</CardTitle>
            <CardDescription>Sistem Manajemen Klinik</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Username</label>
                <Input
                  type="text"
                  value={loginData.username}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setLoginData((prev: LoginInput) => ({ ...prev, username: e.target.value }))
                  }
                  placeholder="Masukkan username"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Password</label>
                <Input
                  type="password"
                  value={loginData.password}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setLoginData((prev: LoginInput) => ({ ...prev, password: e.target.value }))
                  }
                  placeholder="Masukkan password"
                  required
                />
              </div>
              
              {loginError && (
                <Alert className="border-red-200 bg-red-50">
                  <AlertDescription className="text-red-800">
                    {loginError}
                  </AlertDescription>
                </Alert>
              )}
              
              <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" disabled={isLoading}>
                {isLoading ? 'Masuk...' : 'Masuk'}
              </Button>
            </form>
            
            {/* Demo credentials info */}
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 font-medium mb-2">Demo Login:</p>
              <div className="text-xs text-gray-500 space-y-1">
                <p><strong>Resepsionis:</strong> username: resepsionis, password: demo123</p>
                <p><strong>Dokter:</strong> username: dokter, password: demo123</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Main application dashboard
  const isReceptionist = currentUser.role === 'resepsionis';
  const isDoctor = currentUser.role === 'dokter';

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-bold text-blue-900">🏥 Klinik PaTa2</h1>
              <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                {currentUser.role === 'resepsionis' ? 'Resepsionis' : 'Dokter'}
              </Badge>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                Selamat datang, <strong>{currentUser.full_name}</strong>
              </span>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                Keluar
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Dashboard Stats */}
        {dashboardStats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pasien Hari Ini</CardTitle>
                <span className="text-2xl">👥</span>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.total_patients_today}</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Janji Temu Mendatang</CardTitle>
                <span className="text-2xl">📅</span>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.upcoming_appointments}</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pendapatan Hari Ini</CardTitle>
                <span className="text-2xl">💰</span>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">Rp {dashboardStats.today_revenue.toLocaleString('id-ID')}</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Resep Pending</CardTitle>
                <span className="text-2xl">💊</span>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.pending_prescriptions}</div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Main Content Tabs */}
        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 lg:grid-cols-8">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            
            {/* Receptionist tabs */}
            {isReceptionist && (
              <>
                <TabsTrigger value="patients">Pasien</TabsTrigger>
                <TabsTrigger value="appointments">Janji Temu</TabsTrigger>
                <TabsTrigger value="billing">Pembayaran</TabsTrigger>
                <TabsTrigger value="sales">Penjualan</TabsTrigger>
                <TabsTrigger value="inventory">Inventaris</TabsTrigger>
                <TabsTrigger value="users">Pengguna</TabsTrigger>
              </>
            )}
            
            {/* Doctor tabs */}
            {isDoctor && (
              <>
                <TabsTrigger value="patients">Pasien</TabsTrigger>
                <TabsTrigger value="appointments">Janji Temu</TabsTrigger>
                <TabsTrigger value="medical-records">Rekam Medis</TabsTrigger>
                <TabsTrigger value="prescriptions">Resep</TabsTrigger>
                <TabsTrigger value="inventory">Obat-obatan</TabsTrigger>
              </>
            )}
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Selamat Datang di Klinik PaTa2</CardTitle>
                <CardDescription>
                  Sistem manajemen klinik yang membantu mengelola operasional harian klinik
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg">Fitur untuk {currentUser.role === 'resepsionis' ? 'Resepsionis' : 'Dokter'}:</h3>
                    <ul className="space-y-2 text-sm">
                      {isReceptionist && (
                        <>
                          <li className="flex items-center space-x-2">
                            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                            <span>Manajemen data pasien</span>
                          </li>
                          <li className="flex items-center space-x-2">
                            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                            <span>Penjadwalan janji temu</span>
                          </li>
                          <li className="flex items-center space-x-2">
                            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                            <span>Proses pembayaran</span>
                          </li>
                          <li className="flex items-center space-x-2">
                            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                            <span>Penjualan produk non-medis</span>
                          </li>
                          <li className="flex items-center space-x-2">
                            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                            <span>Manajemen inventaris</span>
                          </li>
                        </>
                      )}
                      {isDoctor && (
                        <>
                          <li className="flex items-center space-x-2">
                            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                            <span>Melihat data pasien</span>
                          </li>
                          <li className="flex items-center space-x-2">
                            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                            <span>Manajemen rekam medis</span>
                          </li>
                          <li className="flex items-center space-x-2">
                            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                            <span>Membuat resep obat</span>
                          </li>
                          <li className="flex items-center space-x-2">
                            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                            <span>Melihat stok obat</span>
                          </li>
                        </>
                      )}
                    </ul>
                  </div>
                  
                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg">Tips Penggunaan:</h3>
                    <ul className="space-y-2 text-sm text-gray-600">
                      <li>• Gunakan tab di atas untuk navigasi antar fitur</li>
                      <li>• Data dashboard diperbarui secara real-time</li>
                      <li>• Semua perubahan data tersimpan otomatis</li>
                      <li>• Gunakan fitur pencarian untuk menemukan data dengan cepat</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Receptionist Content */}
          {isReceptionist && (
            <>
              <TabsContent value="patients">
                <PatientManagement />
              </TabsContent>
              
              <TabsContent value="appointments">
                <AppointmentManagement currentUser={currentUser} />
              </TabsContent>
              
              <TabsContent value="billing">
                <BillingManagement />
              </TabsContent>
              
              <TabsContent value="sales">
                <NonMedicalSales />
              </TabsContent>
              
              <TabsContent value="inventory">
                <InventoryManagement userRole={currentUser.role} />
              </TabsContent>
              
              <TabsContent value="users">
                <UserManagement />
              </TabsContent>
            </>
          )}

          {/* Doctor Content */}
          {isDoctor && (
            <>
              <TabsContent value="patients">
                <PatientManagement readOnly={true} />
              </TabsContent>
              
              <TabsContent value="appointments">
                <AppointmentManagement currentUser={currentUser} readOnly={true} />
              </TabsContent>
              
              <TabsContent value="medical-records">
                <MedicalRecordManagement currentUser={currentUser} />
              </TabsContent>
              
              <TabsContent value="prescriptions">
                <PrescriptionManagement currentUser={currentUser} />
              </TabsContent>
              
              <TabsContent value="inventory">
                <InventoryManagement userRole={currentUser.role} />
              </TabsContent>
            </>
          )}
        </Tabs>
      </div>
    </div>
  );
}

export default App;
