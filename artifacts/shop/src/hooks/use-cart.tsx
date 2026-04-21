import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { useAuth } from "./use-auth";
import { useGetCart, useSetCart, getGetCartQueryKey, Cart, SetCartItem } from "@workspace/api-client-react";

interface CartContextType {
  cart: Cart | null;
  isLoading: boolean;
  addItem: (productId: number, quantity: number) => void;
  updateItem: (productId: number, quantity: number) => void;
  removeItem: (productId: number) => void;
  clearCart: () => void;
  itemCount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, token } = useAuth();
  const [localCart, setLocalCart] = useState<SetCartItem[]>(() => {
    const saved = localStorage.getItem("cart");
    return saved ? JSON.parse(saved) : [];
  });

  const { data: serverCart, isLoading: isLoadingServerCart, refetch } = useGetCart({
    query: {
      enabled: !!token,
      queryKey: getGetCartQueryKey(),
    }
  });

  const setCartMutation = useSetCart();

  const syncCartToServer = useCallback(async (items: SetCartItem[]) => {
    if (token) {
      await setCartMutation.mutateAsync({ data: { items } });
      await refetch();
    }
  }, [token, setCartMutation, refetch]);

  useEffect(() => {
    if (token && localCart.length > 0) {
      // Sync local cart to server on login, then clear local
      syncCartToServer(localCart).then(() => {
        setLocalCart([]);
        localStorage.removeItem("cart");
      });
    }
  }, [token, localCart, syncCartToServer]);

  const saveLocalCart = (items: SetCartItem[]) => {
    setLocalCart(items);
    localStorage.setItem("cart", JSON.stringify(items));
  };

  const addItem = (productId: number, quantity: number) => {
    if (token) {
      const currentItems = serverCart?.items.map(i => ({ productId: i.productId, quantity: i.quantity })) || [];
      const existing = currentItems.find(i => i.productId === productId);
      
      let newItems;
      if (existing) {
        newItems = currentItems.map(i => i.productId === productId ? { ...i, quantity: i.quantity + quantity } : i);
      } else {
        newItems = [...currentItems, { productId, quantity }];
      }
      
      syncCartToServer(newItems);
    } else {
      const existing = localCart.find(i => i.productId === productId);
      let newItems;
      if (existing) {
        newItems = localCart.map(i => i.productId === productId ? { ...i, quantity: i.quantity + quantity } : i);
      } else {
        newItems = [...localCart, { productId, quantity }];
      }
      saveLocalCart(newItems);
    }
  };

  const updateItem = (productId: number, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }

    if (token) {
      const currentItems = serverCart?.items.map(i => ({ productId: i.productId, quantity: i.quantity })) || [];
      const newItems = currentItems.map(i => i.productId === productId ? { ...i, quantity } : i);
      syncCartToServer(newItems);
    } else {
      const newItems = localCart.map(i => i.productId === productId ? { ...i, quantity } : i);
      saveLocalCart(newItems);
    }
  };

  const removeItem = (productId: number) => {
    if (token) {
      const currentItems = serverCart?.items.map(i => ({ productId: i.productId, quantity: i.quantity })) || [];
      const newItems = currentItems.filter(i => i.productId !== productId);
      syncCartToServer(newItems);
    } else {
      const newItems = localCart.filter(i => i.productId !== productId);
      saveLocalCart(newItems);
    }
  };

  const clearCart = () => {
    if (token) {
      syncCartToServer([]);
    } else {
      saveLocalCart([]);
    }
  };

  // Build a synthesized cart object for local users (missing product details but has items)
  const syntheticCart: Cart = token && serverCart ? serverCart : {
    items: localCart.map(i => ({ productId: i.productId, quantity: i.quantity, product: { id: i.productId, name: 'Loading...', description: '', price: 0, category: '', imageUrl: '', stock: 0, createdAt: '' } })),
    subtotal: 0 // Local subtotal calculation would need product data which we don't have here without fetching
  };

  const itemCount = token && serverCart 
    ? serverCart.items.reduce((acc, item) => acc + item.quantity, 0)
    : localCart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <CartContext.Provider value={{
      cart: syntheticCart,
      isLoading: token ? isLoadingServerCart : false,
      addItem,
      updateItem,
      removeItem,
      clearCart,
      itemCount
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}