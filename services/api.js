import axios from 'axios';

const API = axios.create({ baseURL: 'http://localhost:8080/api' });

API.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

API.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) { localStorage.clear(); window.location.href = '/login'; }
    return Promise.reject(err);
  }
);

// Helper: build multipart form data with product JSON blob
const buildProductForm = (productData, imageFile) => {
  const fd = new FormData();
  fd.append('product', new Blob([JSON.stringify(productData)], { type: 'application/json' }));
  if (imageFile) fd.append('image', imageFile);
  return fd;
};

export const authAPI = {
  login:    d => API.post('/auth/login', d),
  register: d => API.post('/auth/register', d),
  me:       () => API.get('/users/me'),
};

export const productAPI = {
  getAll:       params  => API.get('/products', { params }),
  getOne:       id      => API.get(`/products/${id}`),
  getByFarmer:  id      => API.get(`/products/farmer/${id}`),
  getCategories:()      => API.get('/products/categories'),
  create:       (data, image) => API.post('/products', buildProductForm(data, image)),
  update:       (id, data, image) => API.put(`/products/${id}`, buildProductForm(data, image)),
  delete:       id      => API.delete(`/products/${id}`),
  addReview:    d       => API.post('/products/reviews', d),
  getReviews:   id      => API.get(`/products/${id}/reviews`),
  canReview:    id      => API.get(`/products/${id}/can-review`),
};

export const cartAPI = {
  get:    ()             => API.get('/cart'),
  add:    (productId, quantity) => API.post('/cart/add', { productId, quantity }),
  update: (id, quantity) => API.put(`/cart/${id}`, { quantity }),
  remove: id             => API.delete(`/cart/${id}`),
};

export const orderAPI = {
  place:        d        => API.post('/orders', d),
  myOrders:     ()       => API.get('/orders/my'),
  getOne:       id       => API.get(`/orders/${id}`),
  available:    ()       => API.get('/orders/available'),
  updateStatus: (id, status) => API.put(`/orders/${id}/status`, { status }),
  cancel:       id       => API.put(`/orders/${id}/cancel`),
};

export const notifAPI = {
  getAll:       ()  => API.get('/notifications'),
  markRead:     id  => API.put(`/notifications/${id}/read`),
  unreadCount:  ()  => API.get('/notifications/unread-count'),
};

export const preOrderAPI = {
  place:         d        => API.post('/preorders', d),
  myPreOrders:   ()       => API.get('/preorders/my'),
  cancel:        id       => API.put(`/preorders/${id}/cancel`),
  updateStatus:  (id, status) => API.put(`/preorders/${id}/status`, { status }),
  productStats:  productId => API.get(`/preorders/product/${productId}/stats`),
};

export const aiAPI = {
  predictPrice: (id, months) => API.get(`/ai/price-prediction/${id}`, { params: { months } }),
};

export const paymentAPI = {
  // Regular orders
  createOrderPayment: (orderReq)   => API.post('/payment/order/create', orderReq),
  verifyOrderPayment: (body)        => API.post('/payment/order/verify', body),
  placeCodOrder:      (orderReq)   => API.post('/payment/order/cod', orderReq),

  // Pre-orders (20% token)
  createPreOrderPayment: (preOrderReq) => API.post('/payment/preorder/create', preOrderReq),
  verifyPreOrderPayment:  (body)        => API.post('/payment/preorder/verify', body),
  placeCodPreOrder:       (preOrderReq) => API.post('/payment/preorder/cod', preOrderReq),
};

export const userAPI = {
  farmers: () => API.get('/users/farmers'),
};

export default API;
