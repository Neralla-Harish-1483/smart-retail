import {
  Category, Order, OrderItem, OrderStatus, OrderType, PaymentMethod, Product, Shop, ShopSettings,
  StockMovement, Unit,
} from '../../models';
import { calcTotals } from '../utils/pricing';

/* ============================================================
   Demo seed data. Two shops prove that data stays separated.
   ============================================================ */

export interface Db {
  version: number;
  shops: Shop[];
  settings: ShopSettings[];
  categories: Category[];
  products: Product[];
  orders: Order[];
  movements: StockMovement[];
  orderSeq: Record<string, number>;
}

export const DB_VERSION = 1;

export const DEMO_OWNERS = [
  { email: 'owner@abc001.shop', password: 'owner123', name: 'Ramesh Naidu', shopId: 'ABC001' },
  { email: 'owner@abc002.shop', password: 'owner123', name: 'Kavitha Rao', shopId: 'ABC002' },
];

const SHOPS: Shop[] = [
  { id: 'ABC001', name: 'Green Basket Ice Cream & Grocery', nameTe: 'గ్రీన్ బాస్కెట్ ఐస్ క్రీమ్ & కిరాణా', tagline: 'Fresh groceries & happy scoops', logoEmoji: '🧺' },
  { id: 'ABC002', name: 'Fresh Mart Kirana', nameTe: 'ఫ్రెష్ మార్ట్ కిరాణా', tagline: 'Your neighbourhood store', logoEmoji: '🛒' },
];

const CATEGORY_DEFS: [key: string, name: string, nameTe: string, emoji: string][] = [
  ['icecream', 'Ice Cream', 'ఐస్ క్రీమ్', '🍦'],
  ['dairy', 'Dairy Products', 'పాల ఉత్పత్తులు', '🥛'],
  ['grocery', 'Grocery', 'కిరాణా', '🌾'],
  ['snacks', 'Snacks', 'చిరుతిళ్లు', '🍿'],
  ['beverages', 'Beverages', 'పానీయాలు', '🥤'],
  ['chocolates', 'Chocolates', 'చాక్లెట్లు', '🍫'],
  ['frozen', 'Frozen Foods', 'ఫ్రోజెన్ ఆహారాలు', '🧊'],
  ['household', 'Household Items', 'ఇంటి సామాగ్రి', '🧴'],
];

type P = [cat: string, name: string, nameTe: string, price: number, disc: number, gst: number,
  stock: number, min: number, unit: Unit, emoji: string, desc: string, sub?: string, featured?: boolean];

const PRODUCTS_ABC001: P[] = [
  ['icecream', 'Vanilla Ice Cream Tub 500ml', 'వెనిల్లా ఐస్ క్రీమ్ టబ్ 500ml', 120, 10, 18, 40, 10, 'box', '🍦', 'Creamy classic vanilla made with real milk. Perfect for family desserts.', 'Tubs', true],
  ['icecream', 'Chocolate Fudge Cone', 'చాక్లెట్ ఫడ్జ్ కోన్', 50, 0, 18, 80, 20, 'piece', '🍫', 'Crunchy cone loaded with rich chocolate fudge ice cream.', 'Cones', true],
  ['icecream', 'Mango Kulfi', 'మామిడి కుల్ఫీ', 30, 0, 18, 6, 15, 'piece', '🥭', 'Traditional slow-cooked kulfi with Alphonso mango pulp.', 'Kulfi'],
  ['icecream', 'Strawberry Scoop', 'స్ట్రాబెర్రీ స్కూప్', 60, 0, 18, 50, 10, 'scoop', '🍓', 'A generous scoop of fresh strawberry ice cream.', 'Scoops'],
  ['icecream', 'Butterscotch Family Pack 1L', 'బటర్‌స్కాచ్ ఫ్యామిలీ ప్యాక్ 1L', 220, 15, 18, 22, 8, 'box', '🍨', 'Butterscotch ice cream with crunchy caramel bits. Serves 6–8.', 'Tubs', true],
  ['icecream', 'Kesar Pista Kulfi', 'కేసర్ పిస్తా కుల్ఫీ', 40, 0, 18, 35, 15, 'piece', '🍧', 'Saffron and pistachio kulfi on a stick.', 'Kulfi'],
  ['dairy', 'Full Cream Milk 1L', 'ఫుల్ క్రీమ్ పాలు 1L', 68, 0, 0, 60, 20, 'litre', '🥛', 'Fresh pasteurised full cream milk.'],
  ['dairy', 'Fresh Curd 500g', 'తాజా పెరుగు 500g', 35, 0, 5, 30, 10, 'packet', '🥣', 'Thick, set curd made fresh every morning.'],
  ['dairy', 'Salted Butter 500g', 'ఉప్పు వెన్న 500g', 275, 5, 12, 18, 6, 'packet', '🧈', 'Rich salted table butter.'],
  ['dairy', 'Paneer 200g', 'పనీర్ 200g', 90, 0, 5, 4, 10, 'packet', '🧀', 'Soft malai paneer, ideal for curries and tikka.'],
  ['grocery', 'Basmati Rice 5kg', 'బాస్మతి బియ్యం 5kg', 650, 8, 5, 25, 5, 'packet', '🍚', 'Long grain aged basmati rice with rich aroma.', 'Rice', true],
  ['grocery', 'Toor Dal 1kg', 'కందిపప్పు 1kg', 160, 0, 5, 45, 10, 'kg', '🫘', 'Unpolished toor dal for everyday pappu and sambar.', 'Pulses'],
  ['grocery', 'Sunflower Oil 1L', 'సన్‌ఫ్లవర్ నూనె 1L', 155, 5, 5, 38, 10, 'litre', '🌻', 'Refined sunflower oil, light and healthy.', 'Oils'],
  ['grocery', 'Wheat Atta 5kg', 'గోధుమ పిండి 5kg', 285, 0, 5, 20, 6, 'packet', '🌾', 'Whole wheat chakki atta for soft rotis.', 'Flour'],
  ['grocery', 'Sugar 1kg', 'చక్కెర 1kg', 48, 0, 5, 70, 20, 'kg', '🥄', 'Fine refined sugar.'],
  ['grocery', 'Iodised Salt 1kg', 'అయోడైజ్డ్ ఉప్పు 1kg', 28, 0, 0, 55, 15, 'packet', '🧂', 'Free-flowing iodised salt.'],
  ['snacks', 'Potato Chips Masala', 'ఆలూ చిప్స్ మసాలా', 20, 0, 12, 120, 30, 'packet', '🥔', 'Crispy potato chips with spicy masala.'],
  ['snacks', 'Salted Peanuts 200g', 'ఉప్పు వేరుశనగలు 200g', 45, 0, 12, 40, 10, 'packet', '🥜', 'Roasted and lightly salted peanuts.'],
  ['snacks', 'Mixture Namkeen 400g', 'మిక్చర్ 400g', 95, 10, 12, 28, 10, 'packet', '🍘', 'Andhra-style spicy mixture.'],
  ['snacks', 'Cream Biscuits', 'క్రీమ్ బిస్కెట్లు', 30, 0, 18, 90, 25, 'packet', '🍪', 'Chocolate cream sandwich biscuits.'],
  ['beverages', 'Cola 750ml', 'కోలా 750ml', 40, 0, 28, 48, 12, 'piece', '🥤', 'Chilled fizzy cola.'],
  ['beverages', 'Mango Drink 600ml', 'మామిడి డ్రింక్ 600ml', 35, 0, 12, 52, 12, 'piece', '🧃', 'Refreshing mango fruit drink.'],
  ['beverages', 'Mineral Water 1L', 'మినరల్ వాటర్ 1L', 20, 0, 18, 100, 24, 'piece', '💧', 'Packaged drinking water.'],
  ['beverages', 'Filter Coffee Powder 200g', 'ఫిల్టర్ కాఫీ పొడి 200g', 120, 0, 5, 15, 5, 'packet', '☕', 'South Indian filter coffee with chicory.'],
  ['chocolates', 'Milk Chocolate Bar', 'మిల్క్ చాక్లెట్ బార్', 50, 0, 18, 65, 15, 'piece', '🍫', 'Smooth and creamy milk chocolate.', undefined, true],
  ['chocolates', 'Dark Chocolate 70%', 'డార్క్ చాక్లెట్ 70%', 120, 10, 18, 24, 8, 'piece', '🟫', 'Intense 70% cocoa dark chocolate.'],
  ['chocolates', 'Chocolate Gift Box', 'చాక్లెట్ గిఫ్ట్ బాక్స్', 350, 15, 18, 12, 4, 'box', '🎁', 'Assorted chocolates in a festive gift box.'],
  ['frozen', 'Frozen Green Peas 500g', 'ఫ్రోజెన్ పచ్చి బఠానీలు 500g', 85, 0, 5, 26, 8, 'packet', '🫛', 'Farm fresh green peas, frozen to lock in taste.'],
  ['frozen', 'French Fries 750g', 'ఫ్రెంచ్ ఫ్రైస్ 750g', 140, 5, 12, 18, 6, 'packet', '🍟', 'Ready-to-fry crispy french fries.'],
  ['frozen', 'Veg Momos 12 pcs', 'వెజ్ మోమోస్ 12 ముక్కలు', 150, 0, 12, 3, 6, 'packet', '🥟', 'Steam-ready vegetable momos.'],
  ['household', 'Dishwash Liquid 500ml', 'డిష్‌వాష్ లిక్విడ్ 500ml', 99, 0, 18, 22, 6, 'piece', '🧴', 'Lemon dishwash liquid that cuts grease.'],
  ['household', 'Detergent Powder 1kg', 'డిటర్జెంట్ పౌడర్ 1kg', 130, 5, 18, 30, 8, 'packet', '🧺', 'Bright-wash detergent powder.'],
  ['household', 'Toilet Cleaner 500ml', 'టాయిలెట్ క్లీనర్ 500ml', 95, 0, 18, 0, 5, 'piece', '🧽', 'Thick liquid toilet cleaner.'],
];

const PRODUCTS_ABC002: P[] = [
  ['grocery', 'Sona Masoori Rice 10kg', 'సోనా మసూరి బియ్యం 10kg', 720, 5, 5, 30, 5, 'packet', '🍚', 'Everyday sona masoori rice.', 'Rice', true],
  ['grocery', 'Moong Dal 1kg', 'పెసరపప్పు 1kg', 140, 0, 5, 40, 10, 'kg', '🫘', 'Split moong dal.'],
  ['grocery', 'Groundnut Oil 1L', 'వేరుశనగ నూనె 1L', 190, 0, 5, 25, 8, 'litre', '🥜', 'Cold-pressed groundnut oil.', undefined, true],
  ['dairy', 'Toned Milk 500ml', 'టోన్డ్ పాలు 500ml', 28, 0, 0, 80, 20, 'packet', '🥛', 'Fresh toned milk.'],
  ['dairy', 'Ghee 500ml', 'నెయ్యి 500ml', 340, 5, 12, 12, 5, 'piece', '🫙', 'Pure cow ghee.', undefined, true],
  ['snacks', 'Murukku 250g', 'మురుకులు 250g', 60, 0, 12, 35, 10, 'packet', '🥨', 'Crunchy rice murukku.'],
  ['beverages', 'Tea Powder 250g', 'టీ పొడి 250g', 130, 0, 5, 28, 8, 'packet', '🍵', 'Strong CTC tea.'],
  ['icecream', 'Cassata Slice', 'కసాటా స్లైస్', 45, 0, 18, 20, 8, 'piece', '🍰', 'Layered cassata ice cream slice.'],
  ['household', 'Bath Soap Pack of 4', 'స్నానపు సబ్బు 4 ప్యాక్', 160, 10, 18, 18, 6, 'box', '🧼', 'Sandal bath soap, pack of 4.'],
  ['chocolates', 'Wafer Chocolate', 'వేఫర్ చాక్లెట్', 20, 0, 18, 70, 20, 'piece', '🍫', 'Crispy chocolate wafer bar.'],
];

const CUSTOMERS: [string, string][] = [
  ['Ravi Kumar', '9876543210'], ['Priya Sharma', '9849012345'], ['Suresh Reddy', '9912345678'],
  ['Anitha Devi', '9701234567'], ['Vikram Singh', '9440123456'], ['Lakshmi Prasad', '9866543210'],
  ['Mohammed Irfan', '9989012345'], ['Sowmya Rao', '9000123456'], ['Kiran Varma', '9391234567'],
  ['Deepa Nair', '9550123456'],
];

/** Deterministic PRNG so the demo looks the same on every reset. */
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildShopData(shop: Shop, defs: P[], seed: number, orderCount: number, startSeq: number) {
  const now = Date.now();
  const day = 86_400_000;
  const rand = rng(seed);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

  const categories: Category[] = CATEGORY_DEFS.map(([key, name, nameTe, emoji]) => ({
    id: `${shop.id}-cat-${key}`, shopId: shop.id, name, nameTe, emoji, active: true,
  }));

  const counters: Record<string, number> = {};
  const products: Product[] = defs.map((d, i) => {
    const [cat, name, nameTe, price, disc, gst, stock, min, unit, emoji, desc, sub, featured] = d;
    counters[cat] = (counters[cat] ?? 0) + 1;
    return {
      id: `${shop.id}-p-${i + 1}`,
      shopId: shop.id,
      name, nameTe,
      sku: `89010${shop.id.slice(-3)}${String(i + 1).padStart(4, '0')}`,
      categoryId: `${shop.id}-cat-${cat}`,
      subcategory: sub,
      description: desc,
      purchasePrice: Math.round(price * 0.72),
      sellingPrice: price,
      discountPct: disc,
      gstPct: gst,
      stock, minStock: min, unit,
      active: true,
      emoji,
      soldCount: 0,
      featured: !!featured,
      createdAt: new Date(now - (defs.length - i) * day * 1.5).toISOString(),
    };
  });

  const orders: Order[] = [];
  let seq = startSeq;
  const types: OrderType[] = ['Takeaway', 'Takeaway', 'Dine-in', 'Delivery'];
  const methods: PaymentMethod[] = ['Cash', 'UPI', 'UPI', 'Online'];
  const todayStatuses: OrderStatus[] = ['New', 'New', 'Accepted', 'Preparing', 'Ready', 'Completed', 'Completed'];

  for (let n = 0; n < orderCount; n++) {
    // spread across the last 30 days, ~20% today
    const daysAgo = n < orderCount * 0.2 ? 0 : Math.floor(rand() * 30) + 1;
    const created = new Date(now - daysAgo * day - Math.floor(rand() * 10 * 3_600_000));
    const [customerName, mobile] = pick(CUSTOMERS);
    const lineCount = 1 + Math.floor(rand() * 4);
    const items: OrderItem[] = [];
    for (let l = 0; l < lineCount; l++) {
      const p = pick(products);
      if (items.some(i => i.productId === p.id)) continue;
      const qty = 1 + Math.floor(rand() * 3);
      p.soldCount += qty;
      items.push({
        productId: p.id, name: p.name, nameTe: p.nameTe, emoji: p.emoji, unit: p.unit,
        unitPrice: p.sellingPrice, discountPct: p.discountPct, gstPct: p.gstPct, qty,
      });
    }
    const status: OrderStatus = daysAgo === 0 ? pick(todayStatuses) : rand() < 0.08 ? 'Cancelled' : 'Completed';
    const method = pick(methods);
    const channel = rand() < 0.35 ? 'pos' : 'qr';
    const paid = status === 'Completed' || method !== 'Cash';
    seq++;
    orders.push({
      id: `${shop.id}-o-${seq}`,
      number: `ORD-${seq}`,
      shopId: shop.id,
      channel,
      customerName: channel === 'pos' && rand() < 0.4 ? 'Walk-in Customer' : customerName,
      mobile: channel === 'pos' && rand() < 0.4 ? '' : mobile,
      orderType: channel === 'pos' ? 'Takeaway' : pick(types),
      items,
      extraDiscount: 0,
      ...calcTotals(items),
      paymentMethod: method,
      paymentStatus: status === 'Cancelled' ? (method === 'Cash' ? 'Pending' : 'Refunded') : paid ? 'Paid' : 'Pending',
      paymentRef: method !== 'Cash' ? `DEMO-${Math.floor(rand() * 1e8)}` : undefined,
      status,
      createdAt: created.toISOString(),
      updatedAt: created.toISOString(),
    });
  }
  orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const movements: StockMovement[] = products.map(p => ({
    id: `${p.id}-mv-0`, shopId: shop.id, productId: p.id, type: 'IN', qty: p.stock, balance: p.stock,
    note: 'Opening stock', createdAt: p.createdAt,
  }));

  const settings: ShopSettings = {
    shopId: shop.id,
    name: shop.name,
    nameTe: shop.nameTe,
    address: shop.id === 'ABC001' ? '12-4-56, Main Road, Kukatpally, Hyderabad 500072' : '3-1-22, Gandhi Nagar, Vijayawada 520003',
    phone: shop.id === 'ABC001' ? '+91 98765 00001' : '+91 98765 00002',
    gstin: shop.id === 'ABC001' ? '36ABCDE1234F1Z5' : '37PQRSX5678K1Z2',
    openingHours: '8:00 AM – 10:30 PM',
    currency: 'INR',
    defaultLanguage: 'en',
    receiptHeader: 'Thank you for shopping with us!',
    receiptFooter: 'Goods once sold can be exchanged within 2 days with bill.',
    showGstOnReceipt: true,
  };

  return { categories, products, orders, movements, settings, seq };
}

export function createSeedDb(): Db {
  const a = buildShopData(SHOPS[0], PRODUCTS_ABC001, 1001, 70, 1000);
  const b = buildShopData(SHOPS[1], PRODUCTS_ABC002, 2002, 25, 5000);
  return {
    version: DB_VERSION,
    shops: SHOPS.map(s => ({ ...s })),
    settings: [a.settings, b.settings],
    categories: [...a.categories, ...b.categories],
    products: [...a.products, ...b.products],
    orders: [...a.orders, ...b.orders],
    movements: [...a.movements, ...b.movements],
    orderSeq: { ABC001: a.seq, ABC002: b.seq },
  };
}
