import { useState, useEffect } from 'react';
import { ref, onValue, push, set, remove, update } from 'firebase/database';
import { db } from '../firebase';
import type { InventoryItem } from '../types';

export function useInventory() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const inventoryRef = ref(db, 'inventory');
    const unsubscribe = onValue(inventoryRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const itemList = Object.entries(data).map(([id, val]) => ({
          ...(val as Omit<InventoryItem, 'id'>),
          id,
        }));
        setItems(itemList);
      } else {
        setItems([]);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const addItem = async (item: Omit<InventoryItem, 'id'>) => {
    const inventoryRef = ref(db, 'inventory');
    const newRef = push(inventoryRef);
    await set(newRef, item);
    return newRef.key!;
  };

  const addItems = async (items: Omit<InventoryItem, 'id'>[]) => {
    for (const item of items) {
      await addItem(item);
    }
  };

  const updateItem = async (id: string, updates: Partial<InventoryItem>) => {
    const itemRef = ref(db, `inventory/${id}`);
    await update(itemRef, { ...updates, updatedAt: Date.now() });
  };

  const deleteItem = async (id: string) => {
    const itemRef = ref(db, `inventory/${id}`);
    await remove(itemRef);
  };

  const deleteItems = async (ids: string[]) => {
    for (const id of ids) {
      await deleteItem(id);
    }
  };

  return { items, loading, addItem, addItems, updateItem, deleteItem, deleteItems };
}
