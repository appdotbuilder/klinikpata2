
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { trpc } from '@/utils/trpc';
import { useState, useEffect, useCallback } from 'react';
import type { Sale, CreateSaleInput, NonMedicalProduct, CreateNonMedicalProductInput, ProductCategory, PaymentMethod } from '../../../server/src/schema';

interface SaleItem {
  product_id: number;
  quantity: number;
}

export function NonMedicalSales() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<NonMedicalProduct[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaleDialogOpen, setIsSaleDialogOpen] = useState(false);
  const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
  
  const [saleFormData, setSaleFormData] = useState<CreateSaleInput>({
    customer_name: null,
    payment_amount: 0,
    payment_method: 'cash',
    items: []
  });

  const [productFormData, setProductFormData] = useState<CreateNonMedicalProductInput>({
    category_id: 0,
    name: '',
    description: null,
    stock_quantity: 0,
    price: 0
  });

  const [categoryFormData, setCategoryFormData] = useState({
    name: '',
    description: null as string | null
  });

  const [currentSaleItem, setCurrentSaleItem] = useState<SaleItem>({
    product_id: 0,
    quantity: 1
  });

  const loadData = useCallback(async () => {
    try {
      const [salesResult, productsResult, categoriesResult] = await Promise.all([
        trpc.getSales.query(),
        trpc.getNonMedicalProducts.query(),
        trpc.getProductCategories.query()
      ]);
      
      setSales(salesResult);
      setProducts(productsResult);
      setCategories(categoriesResult);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Sale functions
  const resetSaleForm = () => {
    setSaleFormData({
      customer_name: null,
      payment_amount: 0,
      payment_method: 'cash',
      items: []
    });
    setCurrentSaleItem({
      product_id: 0,
      quantity: 1
    });
  };

  const addItemToSale = () => {
    if (currentSaleItem.product_id === 0) return;
    
    const existingItemIndex = saleFormData.items.findIndex(item => item.product_id === currentSaleItem.product_id);
    
    if (existingItemIndex >= 0) {
      const updatedItems = [...saleFormData.items];
      updatedItems[existingItemIndex] = currentSaleItem;
      setSaleFormData((prev: CreateSaleInput) => ({ ...prev, items: updatedItems }));
    } else {
      setSaleFormData((prev: CreateSaleInput) => ({ 
        ...prev, 
        items: [...prev.items, currentSaleItem] 
      }));
    }
    
    setCurrentSaleItem({
      product_id: 0,
      quantity: 1
    });
  };

  const removeItemFromSale = (productId: number) => {
    setSaleFormData((prev: CreateSaleInput) => ({
      ...prev,
      items: prev.items.filter(item => item.product_id !== productId)
    }));
  };

  const getProductInfo = (productId: number) => {
    return products.find((p: NonMedicalProduct) => p.id === productId);
  };

  const calculateSaleTotal = () => {
    return saleFormData.items.reduce((total, item) => {
      const product = getProductInfo(item.product_id);
      return total + (product ? product.price * item.quantity : 0);
    }, 0);
  };

  const calculateChange = () => {
    const total = calculateSaleTotal();
    return Math.max(0, saleFormData.payment_amount - total);
  };

  const handleSaleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saleFormData.items.length === 0) {
      alert('Tambahkan minimal satu produk');
      return;
    }
    
    const total = calculateSaleTotal();
    if (saleFormData.payment_amount < total) {
      alert('Jumlah bayar kurang dari total pembelian');
      return;
    }
    
    setIsLoading(true);
    
    try {
      const newSale = await trpc.createSale.mutate(saleFormData);
      setSales((prev: Sale[]) => [newSale, ...prev]);
      setIsSaleDialogOpen(false);
      resetSaleForm();
      // Reload products to update stock
      loadData();
    } catch (error) {
      console.error('Failed to create sale:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Product functions
  const resetProductForm = () => {
    setProductFormData({
      category_id: 0,
      name: '',
      description: null,
      stock_quantity: 0,
      price: 0
    });
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const newProduct = await trpc.createNonMedicalProduct.mutate(productFormData);
      setProducts((prev: NonMedicalProduct[]) => [...prev, newProduct]);
      setIsProductDialogOpen(false);
      resetProductForm();
    } catch (error) {
      console.error('Failed to create product:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Category functions
  const resetCategoryForm = () => {
    setCategoryFormData({
      name: '',
      description: null
    });
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const newCategory = await trpc.createProductCategory.mutate(categoryFormData);
      setCategories((prev: ProductCategory[]) => [...prev, newCategory]);
      setIsCategoryDialogOpen(false);
      resetCategoryForm();
    } catch (error) {
      console.error('Failed to create category:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getCategoryName = (categoryId: number) => {
    const category = categories.find((c: ProductCategory) => c.id === categoryId);
    return category?.name || 'Unknown Category';
  };

  const filteredProducts = products.filter((product: NonMedicalProduct) => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !selectedCategory || product.category_id === selectedCategory;
    return matchesSearch && matchesCategory && product.is_active;
  });

  const paymentMethodOptions: { value: PaymentMethod; label: string }[] = [
    { value: 'cash', label: 'Tunai' },
    { value: 'bank_transfer', label: 'Transfer Bank' },
    { value: 'card', label: 'Kartu' }
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>🛒 Penjualan Produk Non-Medis</CardTitle>
          <CardDescription>
            Kelola penjualan produk non-medis dan inventaris
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="sales" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="sales">💰 Penjualan</TabsTrigger>
              <TabsTrigger value="products">📦 Produk</TabsTrigger>
              <TabsTrigger value="categories">🏷️ Kategori</TabsTrigger>
            </TabsList>

            <TabsContent value="sales" className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold text-lg">Riwayat Penjualan</h3>
                <Dialog open={isSaleDialogOpen} onOpenChange={setIsSaleDialogOpen}>
                  <DialogTrigger asChild>
                    <Button onClick={resetSaleForm}>+ Buat Penjualan</Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Buat Penjualan Baru</DialogTitle>
                      <DialogDescription>
                        Catat penjualan produk non-medis
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSaleSubmit} className="space-y-6">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Nama Pelanggan (Opsional)</label>
                        <Input
                          value={saleFormData.customer_name || ''}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setSaleFormData((prev: CreateSaleInput) => ({ 
                              ...prev, 
                              customer_name: e.target.value || null 
                            }))
                          }
                          placeholder="Nama pelanggan"
                        />
                      </div>

                      {/* Add Product */}
                      <div className="border rounded-lg p-4 bg-gray-50">
                        <h3 className="font-semibold mb-4">Tambah Produk</h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <label className="text-sm font-medium">Produk *</label>
                            <Select
                              value={currentSaleItem.product_id.toString()}
                              onValueChange={(value: string) =>
                                setCurrentSaleItem((prev: SaleItem) => ({ 
                                  ...prev, 
                                  product_id: parseInt(value) 
                                }))
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Pilih produk" />
                              </SelectTrigger>
                              <SelectContent>
                                {filteredProducts.length > 0 ? (
                                  filteredProducts.map((product: NonMedicalProduct) => (
                                    <SelectItem key={product.id} value={product.id.toString()}>
                                      {product.name} - Rp {product.price.toLocaleString('id-ID')} (Stok: {product.stock_quantity})
                                    </SelectItem>
                                  ))
                                ) : (
                                  <SelectItem value="no-products" disabled>
                                    Tidak ada produk tersedia
                                  </SelectItem>
                                )}
                              </SelectContent>
                            </Select>
                          </div>
                          
                          <div className="space-y-2">
                            <label className="text-sm font-medium">Jumlah *</label>
                            <Input
                              type="number"
                              min="1"
                              value={currentSaleItem.quantity}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                setCurrentSaleItem((prev: SaleItem) => ({ 
                                  ...prev, 
                                  quantity: parseInt(e.target.value) || 1 
                                }))
                              }
                            />
                          </div>
                          
                          <div className="flex items-end">
                            <Button
                              type="button"
                              onClick={addItemToSale}
                              disabled={currentSaleItem.product_id === 0}
                              className="w-full"
                            >
                              Tambah
                            </Button>
                          
                          </div>
                        </div>
                      </div>

                      {/* Current Items */}
                      {saleFormData.items.length > 0 && (
                        <div className="space-y-4">
                          <h3 className="font-semibold">Daftar Produk</h3>
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Produk</TableHead>
                                <TableHead>Jumlah</TableHead>
                                <TableHead>Harga Satuan</TableHead>
                                <TableHead>Total</TableHead>
                                <TableHead>Aksi</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {saleFormData.items.map((item, index) => {
                                const product = getProductInfo(item.product_id);
                                return (
                                  <TableRow key={index}>
                                    <TableCell>{product?.name || 'Unknown'}</TableCell>
                                    <TableCell>{item.quantity}</TableCell>
                                    <TableCell>Rp {product?.price.toLocaleString('id-ID') || 0}</TableCell>
                                    <TableCell>Rp {((product?.price || 0) * item.quantity).toLocaleString('id-ID')}</TableCell>
                                    <TableCell>
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="destructive"
                                        onClick={() => removeItemFromSale(item.product_id)}
                                      >
                                        Hapus
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                              <TableRow>
                                <TableCell colSpan={3} className="font-semibold">Total Pembelian</TableCell>
                                <TableCell className="font-semibold">Rp {calculateSaleTotal().toLocaleString('id-ID')}</TableCell>
                                <TableCell></TableCell>
                              </TableRow>
                            </TableBody>
                          </Table>
                        </div>
                      )}

                      {/* Payment */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Jumlah Bayar *</label>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={saleFormData.payment_amount}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                              setSaleFormData((prev: CreateSaleInput) => ({ 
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
                            value={saleFormData.payment_method}
                            onValueChange={(value: PaymentMethod) =>
                              setSaleFormData((prev: CreateSaleInput) => ({ 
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
                      </div>

                      {saleFormData.items.length > 0 && saleFormData.payment_amount > 0 && (
                        <div className="bg-blue-50 p-4 rounded-lg">
                          <div className="flex justify-between items-center text-lg font-semibold">
                            <span>Kembalian:</span>
                            <span className="text-blue-600">Rp {calculateChange().toLocaleString('id-ID')}</span>
                          </div>
                        </div>
                      )}
                      
                      <DialogFooter>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setIsSaleDialogOpen(false)}
                        >
                          Batal
                        </Button>
                        <Button type="submit" disabled={isLoading || saleFormData.items.length === 0}>
                          {isLoading ? 'Memproses...' : 'Konfirmasi Penjualan'}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              {sales.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">Belum ada riwayat penjualan.</p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {sales.map((sale: Sale) => (
                    <Card key={sale.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <h3 className="font-semibold">
                                {sale.customer_name ? `👤 ${sale.customer_name}` : '👤 Pelanggan Umum'}
                              </h3>
                              <span className="text-sm text-gray-500">#{sale.id}</span>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                              <div>
                                <span className="text-gray-500">Total:</span>{' '}
                                <span className="font-semibold">Rp {sale.total_amount.toLocaleString('id-ID')}</span>
                              </div>
                              <div>
                                <span className="text-gray-500">Bayar:</span>{' '}
                                <span className="text-green-600">Rp {sale.payment_amount.toLocaleString('id-ID')}</span>
                              </div>
                              <div>
                                <span className="text-gray-500">Kembali:</span>{' '}
                                <span className="text-blue-600">Rp {sale.change_amount.toLocaleString('id-ID')}</span>
                              </div>
                              <div>
                                <span className="text-gray-500">Metode:</span>{' '}
                                {paymentMethodOptions.find(m => m.value === sale.payment_method)?.label || 'Unknown'}
                              </div>
                            </div>
                            
                            <p className="text-xs text-gray-400">
                              {sale.created_at.toLocaleDateString('id-ID')} - {sale.created_at.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="products" className="space-y-6">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-4">
                  <Input
                    placeholder="Cari produk..."
                    value={searchTerm}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
                    className="max-w-sm"
                  />
                  <Select
                    value={selectedCategory?.toString() || 'all'}
                    onValueChange={(value: string) => 
                      setSelectedCategory(value === 'all' ? null : parseInt(value))
                    }
                  >
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Filter kategori" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Semua Kategori</SelectItem>
                      {categories.map((category: ProductCategory) => (
                        <SelectItem key={category.id} value={category.id.toString()}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Dialog open={isProductDialogOpen} onOpenChange={setIsProductDialogOpen}>
                  <DialogTrigger asChild>
                    <Button onClick={resetProductForm}>+ Tambah Produk</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Tambah Produk Baru</DialogTitle>
                      <DialogDescription>
                        Masukkan data produk non-medis baru
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleProductSubmit} className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Kategori *</label>
                        <Select
                          value={productFormData.category_id.toString()}
                          onValueChange={(value: string) =>
                            setProductFormData((prev: CreateNonMedicalProductInput) => ({ 
                              ...prev, 
                              category_id: parseInt(value) 
                            }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Pilih kategori" />
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map((category: ProductCategory) => (
                              <SelectItem key={category.id} value={category.id.toString()}>
                                {category.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Nama Produk *</label>
                        <Input
                          value={productFormData.name}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setProductFormData((prev: CreateNonMedicalProductInput) => ({ 
                              ...prev, 
                              name: e.target.value 
                            }))
                          }
                          required
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Stok *</label>
                          <Input
                            type="number"
                            min="0"
                            value={productFormData.stock_quantity}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                              setProductFormData((prev: CreateNonMedicalProductInput) => ({ 
                                ...prev, 
                                stock_quantity: parseInt(e.target.value) || 0 
                              }))
                            }
                            required
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Harga *</label>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={productFormData.price}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                              setProductFormData((prev: CreateNonMedicalProductInput) => ({ 
                                ...prev, 
                                price: parseFloat(e.target.value) || 0 
                              }))
                            }
                            required
                          />
                        </div>
                      </div>
                      
                      <DialogFooter>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setIsProductDialogOpen(false)}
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

              <div className="grid gap-4">
                {filteredProducts.map((product: NonMedicalProduct) => (
                  <Card key={product.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start">
                        <div className="space-y-2">
                          <div className="flex items-center space-x-2">
                            <h3 className="font-semibold text-lg">{product.name}</h3>
                            <Badge variant="outline">{getCategoryName(product.category_id)}</Badge>
                            <Badge variant={product.stock_quantity > 0 ? 'default' : 'destructive'}>
                              Stok: {product.stock_quantity}
                            </Badge>
                          </div>
                          <p className="text-lg font-semibold text-green-600">
                            Rp {product.price.toLocaleString('id-ID')}
                          </p>
                          {product.description && (
                            <p className="text-sm text-gray-600">{product.description}</p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="categories" className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold text-lg">Kategori Produk</h3>
                <Dialog open={isCategoryDialogOpen} onOpenChange={setIsCategoryDialogOpen}>
                  <DialogTrigger asChild>
                    <Button onClick={resetCategoryForm}>+ Tambah Kategori</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Tambah Kategori Baru</DialogTitle>
                      <DialogDescription>
                        Buat kategori untuk produk non-medis
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCategorySubmit} className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Nama Kategori *</label>
                        <Input
                          value={categoryFormData.name}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setCategoryFormData((prev) => ({ ...prev, name: e.target.value }))
                          }
                          required
                        />
                      </div>
                      
                      <DialogFooter>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setIsCategoryDialogOpen(false)}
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

              <div className="grid gap-4">
                {categories.map((category: ProductCategory) => (
                  <Card key={category.id}>
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-lg">{category.name}</h3>
                      {category.description && (
                        <p className="text-sm text-gray-600 mt-1">{category.description}</p>
                      )}
                      <p className="text-xs text-gray-400 mt-2">
                        Dibuat: {category.created_at.toLocaleDateString('id-ID')}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
