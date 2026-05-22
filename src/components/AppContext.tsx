import React, { createContext, useContext, useState, useEffect } from 'react';

export interface CartItem {
  partId: number;
  name: string;
  partNumber: string;
  price: number;
  quantity: number;
  stock: number;
}

export interface GarageVehicle {
  brandId: number;
  brandName: string;
  modelId: number;
  modelName: string;
  yearRange: string;
}

interface AppContextType {
  garageVehicle: GarageVehicle | null;
  setGarageVehicle: (vehicle: GarageVehicle | null) => void;
  cart: CartItem[];
  addToCart: (part: any, quantity?: number) => void;
  removeFromCart: (partId: number) => void;
  updateCartQuantity: (partId: number, quantity: number) => void;
  clearCart: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [garageVehicle, setGarageVehicleState] = useState<GarageVehicle | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);

  // Load from localStorage
  useEffect(() => {
    const savedGarage = localStorage.getItem('apex_garage_vehicle');
    if (savedGarage) {
      try {
        setGarageVehicleState(JSON.parse(savedGarage));
      } catch (e) {
        console.error(e);
      }
    }

    const savedCart = localStorage.getItem('apex_cart');
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // Save to localStorage when updated
  const setGarageVehicle = (vehicle: GarageVehicle | null) => {
    setGarageVehicleState(vehicle);
    if (vehicle) {
      localStorage.setItem('apex_garage_vehicle', JSON.stringify(vehicle));
    } else {
      localStorage.removeItem('apex_garage_vehicle');
    }
  };

  const saveCart = (newCart: CartItem[]) => {
    setCart(newCart);
    localStorage.setItem('apex_cart', JSON.stringify(newCart));
  };

  const addToCart = (part: any, quantity = 1) => {
    const existingIndex = cart.findIndex(item => item.partId === part.id);
    if (existingIndex > -1) {
      const updated = [...cart];
      const newQty = updated[existingIndex].quantity + quantity;
      // Cap at stock
      updated[existingIndex].quantity = Math.min(newQty, part.stock);
      saveCart(updated);
    } else {
      saveCart([...cart, {
        partId: part.id,
        name: part.name,
        partNumber: part.partNumber,
        price: part.price,
        quantity: Math.min(quantity, part.stock),
        stock: part.stock
      }]);
    }
  };

  const removeFromCart = (partId: number) => {
    saveCart(cart.filter(item => item.partId !== partId));
  };

  const updateCartQuantity = (partId: number, quantity: number) => {
    const updated = cart.map(item => {
      if (item.partId === partId) {
        return { ...item, quantity: Math.min(quantity, item.stock) };
      }
      return item;
    }).filter(item => item.quantity > 0);
    saveCart(updated);
  };

  const clearCart = () => {
    saveCart([]);
  };

  return (
    <AppContext.Provider value={{
      garageVehicle,
      setGarageVehicle,
      cart,
      addToCart,
      removeFromCart,
      updateCartQuantity,
      clearCart
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
