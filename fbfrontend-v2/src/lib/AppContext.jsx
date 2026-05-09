// Global shop state: cart, products/orders from API, favourites, reviews, admin product CRUD.
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axiosInstance from '../api/axios';
import { updateProfileRequest } from '../api/auth';
import { MOCK_PRODUCTS, MOCK_ORDERS, MOCK_REVIEWS } from './mockData';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  // ── Auth — delegated to real backend via AuthContext ──────────────────────
  const { user: currentUser, login, signup, logout, updateUser } = useAuth();

  // ── Local state (still mock — integrate incrementally) ────────────────────
  const [cart, setCart] = useState([]);
  const [favourites, setFavourites] = useState([]);
  const [products, setProducts] = useState(MOCK_PRODUCTS);
  const [orders, setOrders] = useState(MOCK_ORDERS);
  const [reviews, setReviews] = useState(MOCK_REVIEWS);
  const [users, setUsers] = useState([]);

  const isValidObjectIdString = (value) => typeof value === 'string' && /^[a-fA-F0-9]{24}$/.test(value);
  const normalizeProductId = (product) => String(product?._id ?? product?.id ?? product?.productId ?? '');

  // ── Fetch products from backend (MongoDB Atlas) ─────────────────────────────
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await axiosInstance.get('/products');
        const data = res.data?.data || [];
        const transformed = data.map((p) => ({
          ...p,
          id: p._id,
        }));
        setProducts(transformed);
      } catch (error) {
        console.error('Failed to fetch products:', error);
      }
    };
    fetchProducts();
  }, []);

  // ── Fetch orders from backend (MongoDB Atlas) ───────────────────────────────

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await axiosInstance.get('/orders');
        const data = res.data?.data || [];
        const transformed = data.map((o) => ({
          id: o._id,
          userId: o.user?._id || o.user,
          customerName: o.user?.full_name || o.user?.name || 'Customer',
          email: o.user?.email || 'N/A',
          date: (o.createdAt || new Date().toISOString()).split('T')[0],
          status: o.status,
          items: (o.products || []).map((line) => ({
            productId: line.productId?._id || line.productId,
            name: line.productId?.name || 'Product',
            qty: line.quantity,
            price: line.productId?.price ?? 0,
          })),
          total: o.totalPrice ?? 0,
          deliveryDate: o.deliveryDate || '',
          address: o.address || '',
          paymentMethod: o.paymentMethod || '',
        }));
        setOrders(transformed);
      } catch (error) {
        console.error('Failed to fetch orders:', error);
      }
    };
    fetchOrders();
  }, []);

  // ── Fetch users from backend ───────────────────────────────────────────────
  // This is used for admin user management and order-user mapping. In a real app, consider pagination for large user bases.
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await axiosInstance.get('/users');
        // Transform backend user data to match frontend expectations
        // Maps: _id→id, full_name→name, generates avatar from DiceBear API
        const transformedUsers = response.data.map(user => ({
          id: user._id,
          name: user.full_name,
          email: user.email,
          phone: user.phone || 'N/A',
          address: user.address || 'N/A',
          role: user.role,
          // Generate consistent avatar based on username/email
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username || user.email}`,
          username: user.username,
        }));
        setUsers(transformedUsers);
      } catch (error) {
        console.error('Failed to fetch users:', error);
      }
    };
    fetchUsers();
  }, []);

  // ── Cart ──────────────────────────────────────────────────────────────────
  // Adds product to cart or updates the quantity if it already exists. Default qty is 1.
  // Compare ids as strings so API _id / id always match the same line item.
  const addToCart = (product, qty = 1) => {
    const id = normalizeProductId(product);
    if (!isValidObjectIdString(id)) {
      console.warn('Cannot add product to cart with invalid id:', product);
      return;
    }
    const add = Math.max(1, Math.floor(Number(qty)) || 1);
    setCart(prev => {
      const exists = prev.find(i => String(i.id) === id);
      if (exists) return prev.map(i => String(i.id) === id ? { ...i, qty: i.qty + add } : i);
      return [...prev, { ...product, id, qty: add }];
    });
  };
  // Updates cart item
  const updateCartQty = (id, qty) => {
    if (qty <= 0) return removeFromCart(id);
    const q = Math.max(1, Math.floor(Number(qty)) || 1);
    setCart(prev => prev.map(i => String(i.id) === String(id) ? { ...i, qty: q } : i));
  };
  const removeFromCart = (id) => setCart(prev => prev.filter(i => String(i.id) !== String(id)));
  const clearCart = () => setCart([]);
  const cartTotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);

  // ── Favourites ────────────────────────────────────────────────────────────
  //lets you toggle favoutire products
  const toggleFavourite = (productId) => {
    setFavourites(prev =>
      prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]
    );
  };

  // ── Orders ────────────────────────────────────────────────────────────────
  const placeOrder = async (orderData) => {
    if (!currentUser?.id) throw new Error('User not authenticated');
    const items = cart.map((i) => ({
      productId: normalizeProductId(i),
      quantity: Math.max(1, Math.floor(Number(i.qty)) || 1),
    }));
    if (!items.every((line) => isValidObjectIdString(line.productId))) {
      throw new Error('Your cart contains products that cannot be ordered yet. Please refresh the page and try again.');
    }
    const payload = {
      userId: String(currentUser.id),
      products: items,
      deliveryDate: orderData.deliveryDate,
      address: orderData.address,
      paymentMethod: orderData.paymentMethod,
      deliveryFee: orderData.deliveryFee ?? 0,
    };
    // waits an response to axios instance if orders are successfully added in the database and then update the orders state in frontend
    const res = await axiosInstance.post('/orders', payload);
    const o = res.data?.data;
    //able to add a new order in customer side
    const newOrder = {
      id: o._id,
      userId: o.user?._id || o.user,
      customerName: o.user?.full_name || o.user?.name || currentUser?.name || 'Customer',
      email: o.user?.email || currentUser?.email || 'N/A',
      date: (o.createdAt || new Date().toISOString()).split('T')[0],
      status: o.status,
      items: (o.products || []).map((line) => ({
        productId: line.productId?._id || line.productId,
        name: line.productId?.name || 'Product',
        qty: line.quantity,
        price: line.productId?.price ?? 0,
      })),
      total: o.totalPrice ?? orderData.total ?? 0,
      deliveryDate: o.deliveryDate || orderData.deliveryDate,
      address: o.address || orderData.address,
      paymentMethod: o.paymentMethod || orderData.paymentMethod,
    };

    setOrders((prev) => [newOrder, ...prev]);
    clearCart();
    return newOrder;
  };
    //lets you see the orders status in up to date
    const updateOrderStatus = async (orderId, status) => {
    try {
      await axiosInstance.patch(`/orders/${orderId}`, { status });

      // Decrement stock when order is delivered
      if (status === 'delivered') {
        const order = orders.find(o => o.id === orderId);
        if (order) {
          await Promise.all(
            order.items.map(async (item) => {
              const product = products.find(p => p.id === item.productId);
              if (!product) return;
              const newStock = Math.max(0, product.stock - item.qty);
              await updateProduct(item.productId, { stock: newStock });
            })
          );
        }
      }

      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
    } catch (error) {
      console.error('Failed to update order status:', error);
    }
  };
  //allowing to retrieve each user's orders :p
  const getUserOrders = (userId) => orders.filter(o => o.userId === userId);

  // ── Products ──────────────────────────────────────────────────────────────
  const updateProduct = async (id, data) => {
    const res = await axiosInstance.patch(`/products/${id}`, data);
    const updated = res.data?.data;
    if (!updated) return;
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...updated, id: updated._id } : p)));
  };
  //This function able to add product in the database and also update the state of products in frontend
  const addProduct = async (data) => {
    const res = await axiosInstance.post('/products', data);
    const created = res.data?.data;
    if (!created) return;
    setProducts((prev) => [...prev, { ...created, id: created._id }]);
  };
  //this function allows admins to delete an product in products table
  const deleteProduct = async (id) => {
    await axiosInstance.delete(`/products/${id}`);
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  // ── Reviews ───────────────────────────────────────────────────────────────
  const addReview = (review) => {
    setReviews(prev => [
      ...prev,
      { ...review, id: prev.length + 1, date: new Date().toISOString().split('T')[0] },
    ]);
  };
  const getProductReviews = (productId) => reviews.filter(r => r.productId === productId);

  // ── Profile (integrate with backend PATCH endpoint) ──────────────────────
  const updateUserProfile = async (profileData) => {
    try {
      if (!currentUser?.id) throw new Error('User not authenticated');
      
      // Transform form data to match backend field names (name → full_name)
      const updateData = {
        full_name: profileData.name,
        phone: profileData.phone,
        address: profileData.address,
      };
      
      // Call backend API to update profile
      const updatedUser = await updateProfileRequest(currentUser.id, updateData);
      
      // Transform backend response to match frontend field names
      const userToStore = {
        ...currentUser,
        name: updatedUser.full_name,
        phone: updatedUser.phone,
        address: updatedUser.address,
      };
      
      // Sync the updated user with AuthContext to refresh currentUser in UI
      updateUser({
        name: updatedUser.full_name,
        phone: updatedUser.phone,
        address: updatedUser.address,
      });
      
      return { success: true, user: userToStore };
    } catch (error) {
      console.error('Profile update failed:', error);
      return { success: false, error: error.displayMessage || 'Failed to update profile' };
    }
  };

  return (
    <AppContext.Provider value={{
      // auth
      currentUser, login, signup, logout,
      // cart
      cart, addToCart, updateCartQty, removeFromCart, clearCart, cartTotal, cartCount,
      // favourites
      favourites, toggleFavourite,
      // products
      products, updateProduct, addProduct, deleteProduct,
      // orders
      orders, updateOrderStatus, placeOrder, getUserOrders,
      // reviews
      reviews, addReview, getProductReviews,
      // users
      users,
      // profile
      updateUserProfile,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
