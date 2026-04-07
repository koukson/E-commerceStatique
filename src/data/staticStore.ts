import { CartItem, ContactMessage, Order, Product, User } from '../types';
import { products as seedProducts } from './products';

type AboutContent = {
  title: string;
  subtitle: string;
  history: string;
  values: string;
  security: string;
  delivery: string;
  service: string;
  ctaTitle: string;
  ctaText: string;
};

type ContactContent = {
  pageTitle: string;
  pageSubtitle: string;
  email: string;
  emailLabel: string;
  phone: string;
  phoneLabel: string;
  address: string;
};

const PRODUCTS_KEY = 'store_products';
const ORDERS_KEY = 'store_orders';
const CARTS_KEY = 'store_carts';
const MESSAGES_KEY = 'store_messages';
const ABOUT_KEY = 'store_about';
const CONTACT_KEY = 'store_contact';

const defaultAbout: AboutContent = {
  title: 'A propos de nous',
  subtitle: 'Votre boutique en ligne de confiance depuis le premier clic.',
  history:
    "Nous avons cree cette boutique avec une idee simple : proposer des produits de qualite a des prix justes, avec un service client a l'ecoute.",
  values:
    'Qualite, transparence et respect de nos clients. Chaque produit est selectionne avec soin.',
  security:
    'Paiement securise et donnees protegees. Votre confiance est notre priorite absolue.',
  delivery:
    "Livraison rapide et soignee. Livraison gratuite a partir de 50 EUR d'achat.",
  service:
    "Une equipe disponible pour repondre a vos questions. N'hesitez pas a nous contacter.",
  ctaTitle: 'Une question ?',
  ctaText: 'Notre equipe est a votre disposition pour toute demande.',
};

const defaultContact: ContactContent = {
  pageTitle: 'Nous contacter',
  pageSubtitle:
    'Une question, une suggestion ? Envoyez-nous un message, nous vous repondrons au plus vite.',
  email: 'contact@ecommerce.fr',
  emailLabel: 'Reponse sous 24-48 h',
  phone: '+33 1 23 45 67 89',
  phoneLabel: 'Lun-Ven 9h-18h',
  address: '123 rue du Commerce\n75001 Paris, France',
};

const readJson = <T>(key: string, fallback: T): T => {
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

const writeJson = <T>(key: string, value: T) => {
  localStorage.setItem(key, JSON.stringify(value));
};

const ensureInit = () => {
  if (!localStorage.getItem(PRODUCTS_KEY)) writeJson(PRODUCTS_KEY, seedProducts);
  if (!localStorage.getItem(ORDERS_KEY)) writeJson(ORDERS_KEY, []);
  if (!localStorage.getItem(CARTS_KEY)) writeJson(CARTS_KEY, {});
  if (!localStorage.getItem(MESSAGES_KEY)) writeJson(MESSAGES_KEY, []);
  if (!localStorage.getItem(ABOUT_KEY)) writeJson(ABOUT_KEY, defaultAbout);
  if (!localStorage.getItem(CONTACT_KEY)) writeJson(CONTACT_KEY, defaultContact);
};

const getUserCartKey = (userId?: string) => (userId ? userId : 'guest');

export const store = {
  getProducts(includeDeleted = false): Product[] {
    ensureInit();
    const all = readJson<Product[]>(PRODUCTS_KEY, seedProducts);
    return includeDeleted ? all : all.filter((p) => !p.deletedAt);
  },
  getDeletedProducts(): Product[] {
    return this.getProducts(true).filter((p) => !!p.deletedAt);
  },
  getProductById(productId: string): Product | undefined {
    return this.getProducts().find((p) => p.id === productId);
  },
  getCategories(): string[] {
    return Array.from(new Set(this.getProducts().map((p) => p.category)));
  },
  saveProduct(product: Product) {
    const all = this.getProducts(true);
    const idx = all.findIndex((p) => p.id === product.id);
    if (idx >= 0) {
      all[idx] = { ...all[idx], ...product, deletedAt: undefined };
    } else {
      all.unshift(product);
    }
    writeJson(PRODUCTS_KEY, all);
  },
  deleteProduct(productId: string) {
    const all = this.getProducts(true).map((p) =>
      p.id === productId ? { ...p, deletedAt: new Date().toISOString() } : p
    );
    writeJson(PRODUCTS_KEY, all);
  },
  restoreProduct(productId: string) {
    const all = this.getProducts(true).map((p) =>
      p.id === productId ? { ...p, deletedAt: undefined } : p
    );
    writeJson(PRODUCTS_KEY, all);
  },
  updateStock(productId: string, stock: number) {
    const all = this.getProducts(true).map((p) => (p.id === productId ? { ...p, stock } : p));
    writeJson(PRODUCTS_KEY, all);
  },
  getCart(userId?: string): CartItem[] {
    ensureInit();
    const carts = readJson<Record<string, CartItem[]>>(CARTS_KEY, {});
    return carts[getUserCartKey(userId)] || [];
  },
  saveCart(items: CartItem[], userId?: string) {
    const carts = readJson<Record<string, CartItem[]>>(CARTS_KEY, {});
    carts[getUserCartKey(userId)] = items;
    writeJson(CARTS_KEY, carts);
  },
  clearCart(userId?: string) {
    this.saveCart([], userId);
  },
  createOrderFromCart(user: User): Order {
    const cartItems = this.getCart(user.id);
    const total = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const now = new Date().toISOString();
    const order: Order = {
      id: crypto.randomUUID(),
      userId: user.id,
      total,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
      user: { id: user.id, name: user.name, email: user.email },
      items: cartItems.map((item) => ({
        id: crypto.randomUUID(),
        orderId: '',
        productId: item.product.id,
        quantity: item.quantity,
        price: item.product.price,
        createdAt: now,
        product: item.product,
      })),
    };
    order.items = order.items.map((it) => ({ ...it, orderId: order.id }));
    const orders = readJson<Order[]>(ORDERS_KEY, []);
    writeJson(ORDERS_KEY, [order, ...orders]);
    this.clearCart(user.id);
    return order;
  },
  getOrders(userId?: string): Order[] {
    ensureInit();
    const orders = readJson<Order[]>(ORDERS_KEY, []);
    if (!userId) return orders;
    return orders.filter((o) => o.userId === userId);
  },
  getOrderById(orderId: string, userId?: string): Order | undefined {
    return this.getOrders(userId).find((o) => o.id === orderId);
  },
  updateOrderStatus(orderId: string, status: string) {
    const orders = this.getOrders().map((o) =>
      o.id === orderId ? { ...o, status, updatedAt: new Date().toISOString() } : o
    );
    writeJson(ORDERS_KEY, orders);
  },
  getMessages(responded?: boolean): ContactMessage[] {
    ensureInit();
    const messages = readJson<ContactMessage[]>(MESSAGES_KEY, []);
    if (responded === undefined) return messages;
    return messages.filter((m) => m.responded === responded);
  },
  addMessage(payload: Omit<ContactMessage, 'id' | 'responded' | 'createdAt' | 'updatedAt'>) {
    const messages = this.getMessages();
    const now = new Date().toISOString();
    const next: ContactMessage = {
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
      responded: false,
      ...payload,
    };
    writeJson(MESSAGES_KEY, [next, ...messages]);
  },
  respondToMessage(messageId: string, response: string) {
    const messages = this.getMessages().map((m) =>
      m.id === messageId
        ? { ...m, response, responded: true, updatedAt: new Date().toISOString() }
        : m
    );
    writeJson(MESSAGES_KEY, messages);
  },
  getAboutContent(): AboutContent {
    ensureInit();
    return readJson<AboutContent>(ABOUT_KEY, defaultAbout);
  },
  getContactContent(): ContactContent {
    ensureInit();
    return readJson<ContactContent>(CONTACT_KEY, defaultContact);
  },
  saveAboutContent(content: AboutContent) {
    writeJson(ABOUT_KEY, content);
  },
  saveContactContent(content: ContactContent) {
    writeJson(CONTACT_KEY, content);
  },
};

export type { AboutContent, ContactContent };
