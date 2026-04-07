import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product, CartItem, CartContextType } from '../types';
import { useAuth } from './AuthContext';
import { store } from '../data/staticStore';

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>([]);
  const { isAuthenticated, user } = useAuth();

  const isAdminRole = (role?: string) =>
    role === 'admin' || role === 'moderator' || role === 'superadmin';

  useEffect(() => {
    if (isAuthenticated && !isAdminRole(user?.role)) {
      setItems(store.getCart(user?.id));
    } else if (!isAuthenticated || isAdminRole(user?.role)) {
      setItems([]);
    }
  }, [isAuthenticated, user?.id, user?.role]);

  const addToCart = (product: Product, quantity: number = 1) => {
    setItems((prevItems) => {
      const existingItem = prevItems.find((item) => item.product.id === product.id);
      const updatedItems = existingItem
        ? prevItems.map((item) =>
            item.product.id === product.id
              ? { ...item, quantity: item.quantity + quantity }
              : item
          )
        : [...prevItems, { product, quantity }];
      store.saveCart(updatedItems, user?.id);
      return updatedItems;
    });
  };

  const removeFromCart = (productId: string) => {
    setItems((prevItems) => {
      const updatedItems = prevItems.filter((item) => item.product.id !== productId);
      store.saveCart(updatedItems, user?.id);
      return updatedItems;
    });
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }

    setItems((prevItems) => {
      const updatedItems = prevItems.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      );
      store.saveCart(updatedItems, user?.id);
      return updatedItems;
    });
  };

  const clearCart = () => {
    setItems([]);
    store.clearCart(user?.id);
  };

  const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        total,
        itemCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
