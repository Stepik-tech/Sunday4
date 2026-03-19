import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Plus,
  Search,
  ShoppingBag,
  Star,
  Check,
  X,
  Trash2,
  Edit,
} from 'lucide-react';
import {
  getShopItems,
  getPurchases,
  getUserById,
  createShopItem,
  updateShopItem,
  deleteShopItem,
  createPurchase,
  completePurchase,
  giveBalls,
  useRealtimeSync,
} from '@/hooks/useStorage';
import type { ShopItem, Purchase, User } from '@/types';
import { OWNER_VK_IDS } from '@/types';

interface ShopPanelProps {
  currentUser: User | null;
}

export default function ShopPanel({ currentUser }: ShopPanelProps) {
  const [items, setItems] = useState<ShopItem[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<ShopItem | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showPurchasesDialog, setShowPurchasesDialog] = useState(false);
  const [showBuyDialog, setShowBuyDialog] = useState(false);
  const [buySuccess, setBuySuccess] = useState(false);

  // Form states
  const [newItemName, setNewItemName] = useState('');
  const [newItemDescription, setNewItemDescription] = useState('');
  const [newItemPrice, setNewItemPrice] = useState(0);
  const [newItemImage, setNewItemImage] = useState('');
  const [newItemEffect, setNewItemEffect] = useState<ShopItem['effect']>(undefined);

  const isOwner = currentUser && OWNER_VK_IDS.includes(currentUser.vk_id);

  const loadItems = () => {
    setItems(getShopItems().filter((i) => i.active));
  };

  const loadPurchases = () => {
    setPurchases(getPurchases());
  };

  useEffect(() => {
    loadItems();
    loadPurchases();
  }, []);

  useRealtimeSync((type) => {
    if (type === 'shop_updated') {
      loadItems();
    }
    if (type === 'purchases_updated') {
      loadPurchases();
    }
  });

  const handleCreateItem = () => {
    if (!newItemName.trim() || !currentUser) return;

    createShopItem({
      name: newItemName,
      description: newItemDescription,
      price: newItemPrice,
      image: newItemImage || undefined,
      type: 'service',
      effect: newItemEffect,
      created_by: currentUser.id,
      active: true,
    });

    setNewItemName('');
    setNewItemDescription('');
    setNewItemPrice(0);
    setNewItemImage('');
    setNewItemEffect(undefined);
    setShowCreateDialog(false);
    loadItems();
  };

  const handleUpdateItem = () => {
    if (!selectedItem) return;

    updateShopItem({
      ...selectedItem,
      name: newItemName,
      description: newItemDescription,
      price: newItemPrice,
      image: newItemImage || undefined,
      effect: newItemEffect,
    });

    setShowEditDialog(false);
    setSelectedItem(null);
    loadItems();
  };

  const handleDeleteItem = (itemId: number) => {
    deleteShopItem(itemId);
    loadItems();
  };

  const handleBuy = () => {
    if (!selectedItem || !currentUser) return;

    if (currentUser.balls < selectedItem.price) {
      setBuySuccess(false);
      setShowBuyDialog(true);
      return;
    }

    // Deduct balls
    giveBalls(currentUser.id, -selectedItem.price, `Покупка: ${selectedItem.name}`, 0);

    // Create purchase
    createPurchase({
      item_id: selectedItem.id,
      user_id: currentUser.id,
      price: selectedItem.price,
    });

    // Apply effect if any
    if (selectedItem.effect) {
      completePurchase(getPurchases()[getPurchases().length - 1]?.id || 0);
    }

    setBuySuccess(true);
    setShowBuyDialog(true);
    setSelectedItem(null);
  };

  const openEditDialog = (item: ShopItem) => {
    setSelectedItem(item);
    setNewItemName(item.name);
    setNewItemDescription(item.description);
    setNewItemPrice(item.price);
    setNewItemImage(item.image || '');
    setNewItemEffect(item.effect);
    setShowEditDialog(true);
  };

  const openBuyDialog = (item: ShopItem) => {
    setSelectedItem(item);
    setShowBuyDialog(true);
  };

  const filteredItems = items.filter(
    (i) =>
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <Input
            placeholder="Поиск товаров..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-slate-800/50 border-slate-700 text-white"
          />
        </div>
        <div className="flex gap-2">
          {isOwner && (
            <>
              <Button variant="outline" onClick={() => setShowPurchasesDialog(true)}>
                <ShoppingBag className="w-4 h-4 mr-2" />
                Покупки
              </Button>
              <Button onClick={() => setShowCreateDialog(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Добавить
              </Button>
            </>
          )}
        </div>
      </div>

      {/* User Balance */}
      <Card className="bg-gradient-to-br from-violet-600/20 to-fuchsia-600/20 border-violet-500/20">
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <p className="text-slate-400 text-sm">Ваш баланс</p>
            <p className="text-2xl font-bold text-white flex items-center gap-2">
              <Star className="w-6 h-6 text-amber-400" />
              {currentUser?.balls || 0} баллов
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredItems.map((item) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="group relative"
          >
            <Card className="bg-slate-800/50 border-slate-700 overflow-hidden hover:border-slate-600 transition-all">
              {item.image && (
                <div className="h-40 overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
              )}
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-white">{item.name}</h3>
                  {isOwner && (
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEditDialog(item)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDeleteItem(item.id)}>
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </Button>
                    </div>
                  )}
                </div>
                <p className="text-sm text-slate-400 mb-4">{item.description}</p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-amber-400">
                    <Star className="w-4 h-4" />
                    <span className="font-bold">{item.price}</span>
                  </div>
                  <Button size="sm" onClick={() => openBuyDialog(item)}>
                    Купить
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Create Item Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="bg-slate-900 border-slate-800 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-white">Добавить товар</DialogTitle>
            <DialogDescription className="text-slate-400">
              Заполните информацию о товаре
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-slate-400">Название</label>
              <Input
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="Название товара"
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="text-sm text-slate-400">Описание</label>
              <Input
                value={newItemDescription}
                onChange={(e) => setNewItemDescription(e.target.value)}
                placeholder="Описание товара"
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="text-sm text-slate-400">Цена (баллы)</label>
              <Input
                type="number"
                value={newItemPrice}
                onChange={(e) => setNewItemPrice(parseInt(e.target.value) || 0)}
                placeholder="0"
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="text-sm text-slate-400">Изображение (URL)</label>
              <Input
                value={newItemImage}
                onChange={(e) => setNewItemImage(e.target.value)}
                placeholder="https://..."
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="text-sm text-slate-400">Эффект</label>
              <div className="flex gap-2 mt-1">
                <Button
                  variant={newItemEffect === 'remove_vig' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setNewItemEffect('remove_vig')}
                >
                  Снять выговор
                </Button>
                <Button
                  variant={newItemEffect === 'remove_warn' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setNewItemEffect('remove_warn')}
                >
                  Снять предупреждение
                </Button>
                <Button
                  variant={!newItemEffect ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setNewItemEffect(undefined)}
                >
                  Нет
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Отмена
            </Button>
            <Button onClick={handleCreateItem} disabled={!newItemName.trim()}>
              Создать
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Item Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="bg-slate-900 border-slate-800 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-white">Редактировать товар</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-slate-400">Название</label>
              <Input
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="text-sm text-slate-400">Описание</label>
              <Input
                value={newItemDescription}
                onChange={(e) => setNewItemDescription(e.target.value)}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="text-sm text-slate-400">Цена</label>
              <Input
                type="number"
                value={newItemPrice}
                onChange={(e) => setNewItemPrice(parseInt(e.target.value) || 0)}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="text-sm text-slate-400">Изображение (URL)</label>
              <Input
                value={newItemImage}
                onChange={(e) => setNewItemImage(e.target.value)}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Отмена
            </Button>
            <Button onClick={handleUpdateItem}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Buy Dialog */}
      <Dialog open={showBuyDialog} onOpenChange={setShowBuyDialog}>
        <DialogContent className="bg-slate-900 border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-white">
              {buySuccess ? 'Покупка успешна!' : 'Недостаточно баллов'}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4 text-center">
            {buySuccess ? (
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/20 flex items-center justify-center mb-4">
                <Check className="w-8 h-8 text-emerald-500" />
              </div>
            ) : (
              <div className="w-16 h-16 mx-auto rounded-full bg-red-500/20 flex items-center justify-center mb-4">
                <X className="w-8 h-8 text-red-500" />
              </div>
            )}
            <p className="text-slate-400">
              {buySuccess
                ? `Вы успешно приобрели "${selectedItem?.name}"`
                : `У вас недостаточно баллов для покупки "${selectedItem?.name}"`}
            </p>
            {!buySuccess && (
              <p className="text-slate-500 mt-2">
                Необходимо: {selectedItem?.price} баллов
                <br />
                У вас: {currentUser?.balls || 0} баллов
              </p>
            )}
          </div>
          <DialogFooter>
            {!buySuccess && selectedItem && currentUser && currentUser.balls >= selectedItem.price && (
              <Button onClick={handleBuy}>Купить</Button>
            )}
            <Button onClick={() => setShowBuyDialog(false)}>Закрыть</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Purchases Dialog */}
      <Dialog open={showPurchasesDialog} onOpenChange={setShowPurchasesDialog}>
        <DialogContent className="bg-slate-900 border-slate-800 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white">История покупок</DialogTitle>
          </DialogHeader>
          <ScrollArea className="h-64">
            <div className="space-y-2">
              {purchases.map((purchase) => {
                const item = items.find((i) => i.id === purchase.item_id);
                const user = getUserById(purchase.user_id);
                return (
                  <div
                    key={purchase.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-slate-800"
                  >
                    <div>
                      <div className="text-white font-medium">{item?.name || 'Неизвестный товар'}</div>
                      <div className="text-sm text-slate-500">
                        Покупатель: {user?.nickname || 'Неизвестно'}
                      </div>
                      <div className="text-xs text-slate-600">
                        {new Date(purchase.created_at).toLocaleString('ru-RU')}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={purchase.status === 'completed' ? 'default' : 'secondary'}
                      >
                        {purchase.status === 'completed' ? 'Выполнено' : 'В обработке'}
                      </Badge>
                      <span className="text-amber-400 font-medium">{purchase.price} ★</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}
