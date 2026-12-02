// AquaPure — Water Purifier E-Commerce (Expo Snack)
// Local Expo project: npx expo install react-native-webview && npm install firebase@10.14.1

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList, Image, ScrollView, Modal,
  StyleSheet, ActivityIndicator, Alert, StatusBar, Switch, Share,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { SafeAreaView } from 'react-native-safe-area-context';
import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  onAuthStateChanged, signOut,
} from 'firebase/auth';
import {
  getFirestore, doc, setDoc, addDoc, collection, query, where, onSnapshot,
  serverTimestamp, getDocs, writeBatch,
} from 'firebase/firestore';

// ===================== CONFIG (apni keys daalo) =====================
const firebaseConfig = {
  apiKey: "AIzaSyDPodF7W4DTev3Ql_55WUib1e91WOrk384",
  authDomain: "califnco-water-purifier-e3632.firebaseapp.com",
  projectId: "califnco-water-purifier-e3632",
  storageBucket: "califnco-water-purifier-e3632.firebasestorage.app",
  messagingSenderId: "123753613244",
  appId: "1:123753613244:web:205e9dbd38844391d48db9",
  measurementId: "G-37NF1KBQER"
};
const RAZORPAY_KEY = 'rzp_test_XXXXXXXXXXXX';
// EmailJS: account security me "Allow EmailJS API for non-browser applications" ON karo
const EMAILJS = { service_id: '', template_id: '', public_key: '' };
const DEALER_MIN_QTY = 10;

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ===================== PRODUCT CATALOG (52 items) =====================
const CATALOG = {
  purifier: {
    label: 'Purifiers',
    desc: 'Multi-stage purification with TDS controller, food-grade ABS body and 1-year warranty.',
    items: [
      ['AquaPure RO+UV+UF 8L Water Purifier', 13999], ['AquaPure RO+UV Copper 7L Purifier', 15499],
      ['AquaPure Alkaline RO 10L Purifier', 17999], ['AquaPure UV Compact 6L Purifier', 8999],
      ['AquaPure Gravity Purifier 15L', 2499], ['AquaPure Smart IoT RO+UV 9L', 21999],
      ['AquaPure Under-Sink RO 8L', 18499], ['AquaPure Mineral RO 12L', 16999],
      ['AquaPure UV+UF Wall-Mount 7L', 10999], ['AquaPure Hot & Cold RO 8L', 24999],
      ['AquaPure Commercial RO 25 LPH', 34999], ['AquaPure Commercial RO 50 LPH', 52999],
      ['AquaPure Zinc+Copper RO 8L', 14999], ['AquaPure Stainless Steel RO 10L', 19999],
    ],
  },
  dispenser: {
    label: 'Dispensers',
    desc: 'Energy-efficient cooling and heating with child-safety lock on hot tap.',
    items: [
      ['Bottom-Load Hot & Cold Water Dispenser', 14999], ['Top-Load Hot & Cold Water Dispenser', 8999],
      ['Tabletop Water Dispenser', 5499], ['Floor-Standing Dispenser with Refrigerator', 18999],
      ['3-Tap Hot Normal Cold Dispenser', 10499], ['Stainless Steel Office Water Dispenser 40L', 27999],
      ['Compact Countertop Cold Water Dispenser', 6999], ['Wall-Mounted Water Cooler 80L', 39999],
      ['Bottleless Point-of-Use Water Dispenser', 22999], ['Kids Safety-Lock Water Dispenser', 9499],
    ],
  },
  pump: {
    label: 'Pumps',
    desc: 'Low-noise, long-life motor suitable for domestic and commercial RO systems.',
    items: [
      ['RO Booster Pump 100 GPD', 1899], ['RO Booster Pump 75 GPD', 1599],
      ['24V DC Pressure Pump', 2199], ['Diaphragm Pump 150 GPD', 2799],
      ['Self-Priming Monoblock Pump 0.5HP', 4999], ['Submersible Water Pump 1HP', 8999],
      ['Pressure Booster Pump 0.5HP', 6499], ['USB Rechargeable Water Bottle Pump', 499],
    ],
  },
  filter: {
    label: 'Filters',
    desc: 'Genuine replacement cartridge. Recommended change every 6–12 months.',
    items: [
      ['Sediment Filter Cartridge 10 inch', 249], ['Pre-Carbon Block Filter 10 inch', 399],
      ['Post Carbon Inline Filter', 299], ['RO Membrane 80 GPD', 1499],
      ['RO Membrane 100 GPD', 1799], ['UF Membrane Inline Filter', 699],
      ['Mineral Cartridge Inline Filter', 449], ['Alkaline Filter Cartridge', 599],
      ['Copper Infusion Cartridge', 649], ['Jumbo Spun Filter 20 inch', 549],
    ],
  },
  spare: {
    label: 'Spares',
    desc: 'OEM-quality spare part compatible with most RO purifier brands.',
    items: [
      ['UV Lamp 11W for Water Purifier', 399], ['SMPS Adapter 24V for RO', 699],
      ['Solenoid Valve 24V for RO', 349], ['Float Valve for RO Tank', 199],
      ['Flow Restrictor 450 ml', 99], ['Chrome Faucet Tap for RO', 449],
      ['Pre-Filter Housing 10 inch', 549], ['RO Pipe 1/4 inch 10 Meter', 299],
      ['Low Pressure Switch for RO', 249], ['RO Storage Tank 8L', 1299],
    ],
  },
};

const productImage = (name, seed) =>
  `https://image.pollinations.ai/prompt/${encodeURIComponent(
    `professional e-commerce product photo of ${name}, isolated on clean white background, studio lighting, realistic, high detail`
  )}?width=600&height=600&nologo=true&seed=${seed}`;

const LOCAL_PRODUCTS = Object.entries(CATALOG).flatMap(([category, c], ci) =>
  c.items.map(([name, retailPrice], i) => ({
    id: `${category}-${i + 1}`,
    name,
    category,
    description: c.desc,
    retailPrice,
    wholesalePrice: Math.round(retailPrice * 0.75),
    imageUrl: productImage(name, ci * 100 + i + 7),
    stock: 50,
    rating: (4 + ((i * 7) % 10) / 10).toFixed(1),
  }))
);

// ===================== THEME =====================
const LIGHT = { bg: '#F4F7FB', card: '#FFFFFF', text: '#0F1B2D', sub: '#5B6B7F', primary: '#0A7CFF', border: '#E3E9F0', chip: '#EAF2FF' };
const DARK = { bg: '#0B1220', card: '#151E2E', text: '#EAF1FB', sub: '#93A3B8', primary: '#3B9BFF', border: '#24314A', chip: '#1C2A42' };
const STATUS_COLOR = { placed: '#F59E0B', confirmed: '#3B82F6', shipped: '#8B5CF6', delivered: '#10B981', cancelled: '#EF4444', open: '#F59E0B', assigned: '#3B82F6', resolved: '#10B981' };
const rupee = (n) => '₹' + Number(n).toLocaleString('en-IN');

async function sendEmail(params) {
  if (!EMAILJS.service_id) return;
  try {
    await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: EMAILJS.service_id, template_id: EMAILJS.template_id,
        user_id: EMAILJS.public_key, template_params: params,
      }),
    });
  } catch (e) { console.log('Email failed', e); }
}

// ===================== APP =====================
export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [booting, setBooting] = useState(true);
  const [isDark, setDark] = useState(false);
  const [tab, setTab] = useState('home');
  const [cart, setCart] = useState({});
  const [products, setProducts] = useState(LOCAL_PRODUCTS);
  const [orders, setOrders] = useState([]);
  const [selected, setSelected] = useState(null);
  const prevStatus = useRef({});
  const t = isDark ? DARK : LIGHT;

  useEffect(() => onAuthStateChanged(auth, (u) => {
    setUser(u);
    if (!u) { setProfile(null); setBooting(false); }
  }), []);

  // Live profile (dealer approval turant reflect hoga)
  useEffect(() => {
    if (!user) return;
    return onSnapshot(doc(db, 'users', user.uid), (s) => {
      setProfile(s.exists() ? s.data() : null);
      setBooting(false);
    });
  }, [user]);

  // Products: Firestore se, warna local fallback
  useEffect(() => {
    getDocs(collection(db, 'products'))
      .then((s) => { if (!s.empty) setProducts(s.docs.map((d) => ({ id: d.id, ...d.data() }))); })
      .catch(() => {});
  }, []);

  // Live orders + status change par in-app notification
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'orders'), where('userId', '==', user.uid));
    return onSnapshot(q, (s) => {
      const list = s.docs.map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      list.forEach((o) => {
        const old = prevStatus.current[o.id];
        if (old && old !== o.status) Alert.alert('Order update 🔔', `Order #${o.id.slice(0, 6).toUpperCase()} is now ${o.status.toUpperCase()}`);
        prevStatus.current[o.id] = o.status;
      });
      setOrders(list);
    });
  }, [user]);

  const isDealer = profile?.role === 'dealer';
  const priceOf = (p) => (isDealer ? p.wholesalePrice : p.retailPrice);
  const cartItems = Object.values(cart);
  const cartCount = cartItems.reduce((s, i) => s + i.qty, 0);
  const total = cartItems.reduce((s, i) => s + i.qty * priceOf(i.product), 0);

  const addToCart = (p) => {
    const step = isDealer ? DEALER_MIN_QTY : 1;
    setCart((c) => ({ ...c, [p.id]: { product: p, qty: (c[p.id]?.qty || 0) + step } }));
  };
  const changeQty = (id, dir) => setCart((c) => {
    const step = isDealer ? 5 : 1;
    const min = isDealer ? DEALER_MIN_QTY : 1;
    const q = c[id].qty + dir * step;
    if (q < min) { const { [id]: _, ...rest } = c; return rest; }
    return { ...c, [id]: { ...c[id], qty: q } };
  });

  const placeOrder = async (paymentId, address) => {
    const items = cartItems.map(({ product: p, qty }) => ({
      productId: p.id, name: p.name, qty, price: priceOf(p), imageUrl: p.imageUrl,
    }));
    const ref = await addDoc(collection(db, 'orders'), {
      userId: user.uid, customerName: profile.name, phone: profile.phone, email: user.email,
      role: profile.role, items, total, address, paymentId, paymentStatus: 'paid',
      status: 'placed', createdAt: serverTimestamp(),
    });
    sendEmail({ to_email: user.email, to_name: profile.name, order_id: ref.id.slice(0, 6).toUpperCase(), total: rupee(total) });
    setCart({});
    setTab('orders');
    Alert.alert('Order placed ✅', `Order #${ref.id.slice(0, 6).toUpperCase()} • ${rupee(total)}`);
  };

  if (booting || (user && !profile)) return <Loader t={t} />;
  if (!user) return <AuthScreen t={t} />;
  if (isDealer && profile.dealerStatus !== 'approved') return <PendingScreen t={t} status={profile.dealerStatus} />;

  return (
    <SafeAreaView style={[s.flex, { backgroundColor: t.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <View style={s.flex}>
        {tab === 'home' && <HomeScreen t={t} products={products} profile={profile} priceOf={priceOf} isDealer={isDealer} onOpen={setSelected} onAdd={addToCart} />}
        {tab === 'cart' && <CartScreen t={t} cartItems={cartItems} total={total} priceOf={priceOf} isDealer={isDealer} changeQty={changeQty} profile={profile} placeOrder={placeOrder} />}
        {tab === 'orders' && <OrdersScreen t={t} orders={orders} />}
        {tab === 'service' && <ServiceScreen t={t} user={user} profile={profile} />}
        {tab === 'profile' && <ProfileScreen t={t} user={user} profile={profile} isDark={isDark} setDark={setDark} />}
      </View>
      <TabBar t={t} tab={tab} setTab={setTab} cartCount={cartCount} />
      <ProductModal t={t} product={selected} onClose={() => setSelected(null)} priceOf={priceOf} isDealer={isDealer} onAdd={(p) => { addToCart(p); setSelected(null); }} />
    </SafeAreaView>
  );
}

// ===================== AUTH =====================
function AuthScreen({ t }) {
  const [mode, setMode] = useState('login');
  const [role, setRole] = useState('customer');
  const [f, setF] = useState({ name: '', phone: '', email: '', password: '', business: '', referral: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));

  const submit = async () => {
    if (!f.email || !f.password) return Alert.alert('Email aur password daalo');
    setBusy(true);
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, f.email.trim(), f.password);
      } else {
        if (!f.name || !f.phone) { setBusy(false); return Alert.alert('Name aur phone zaroori hai'); }
        const cred = await createUserWithEmailAndPassword(auth, f.email.trim(), f.password);
        await setDoc(doc(db, 'users', cred.user.uid), {
          name: f.name, phone: f.phone, email: f.email.trim(), role,
          dealerStatus: role === 'dealer' ? 'pending' : null,
          businessName: role === 'dealer' ? f.business : null,
          referralCode: cred.user.uid.slice(0, 6).toUpperCase(),
          referredBy: f.referral || null, createdAt: serverTimestamp(),
        });
      }
    } catch (e) { Alert.alert('Error', e.message); }
    setBusy(false);
  };

  return (
    <SafeAreaView style={[s.flex, { backgroundColor: t.bg }]}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 60 }}>
        <Text style={{ fontSize: 34, fontWeight: '800', color: t.primary }}>💧 AquaPure</Text>
        <Text style={{ color: t.sub, marginBottom: 28, marginTop: 4 }}>Pure water, delivered to your door.</Text>
        <View style={[s.segment, { backgroundColor: t.chip }]}>
          {['login', 'signup'].map((m) => (
            <TouchableOpacity key={m} onPress={() => setMode(m)} style={[s.segBtn, mode === m && { backgroundColor: t.primary }]}>
              <Text style={{ color: mode === m ? '#fff' : t.text, fontWeight: '700' }}>{m === 'login' ? 'Login' : 'Sign up'}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {mode === 'signup' && (
          <>
            <Text style={[s.label, { color: t.sub }]}>I am a</Text>
            <View style={s.row}>
              {['customer', 'dealer'].map((r) => (
                <TouchableOpacity key={r} onPress={() => setRole(r)} style={[s.chip, { backgroundColor: role === r ? t.primary : t.chip }]}>
                  <Text style={{ color: role === r ? '#fff' : t.text, fontWeight: '600' }}>{r === 'customer' ? '🙋 Customer' : '🏪 Dealer'}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Input t={t} placeholder="Full name" value={f.name} onChangeText={set('name')} />
            <Input t={t} placeholder="Phone (+91...)" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
            {role === 'dealer' && <Input t={t} placeholder="Business / shop name" value={f.business} onChangeText={set('business')} />}
            {role === 'customer' && <Input t={t} placeholder="Referral code (optional)" value={f.referral} onChangeText={set('referral')} autoCapitalize="characters" />}
          </>
        )}
        <Input t={t} placeholder="Email" value={f.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" />
        <Input t={t} placeholder="Password (min 6)" value={f.password} onChangeText={set('password')} secureTextEntry />
        <Button t={t} title={busy ? 'Please wait…' : mode === 'login' ? 'Login' : 'Create account'} onPress={submit} disabled={busy} />
      </ScrollView>
    </SafeAreaView>
  );
}

function PendingScreen({ t, status }) {
  return (
    <SafeAreaView style={[s.flex, s.center, { backgroundColor: t.bg, padding: 30 }]}>
      <Text style={{ fontSize: 60 }}>{status === 'rejected' ? '❌' : '⏳'}</Text>
      <Text style={[s.h2, { color: t.text, textAlign: 'center' }]}>
        {status === 'rejected' ? 'Dealer application rejected' : 'Dealer approval pending'}
      </Text>
      <Text style={{ color: t.sub, textAlign: 'center', marginVertical: 12 }}>
        {status === 'rejected' ? 'Please contact support.' : 'Admin approve karte hi ye screen apne aap khul jayegi.'}
      </Text>
      <Button t={t} title="Logout" onPress={() => signOut(auth)} />
    </SafeAreaView>
  );
}

// ===================== HOME / CATALOG =====================
function HomeScreen({ t, products, profile, priceOf, isDealer, onOpen, onAdd }) {
  const [cat, setCat] = useState('all');
  const [search, setSearch] = useState('');
  const list = useMemo(() => products.filter((p) =>
    (cat === 'all' || p.category === cat) && p.name.toLowerCase().includes(search.toLowerCase())
  ), [products, cat, search]);

  return (
    <FlatList
      data={list}
      numColumns={2}
      keyExtractor={(p) => p.id}
      contentContainerStyle={{ padding: 12, paddingBottom: 24 }}
      columnWrapperStyle={{ gap: 12 }}
      ListHeaderComponent={
        <View style={{ marginBottom: 8 }}>
          <Text style={{ color: t.sub }}>Hello, {profile.name?.split(' ')[0]} 👋</Text>
          <Text style={[s.h1, { color: t.text }]}>{isDealer ? 'Wholesale Catalog' : 'Find your purifier'}</Text>
          {isDealer && <Text style={[s.badge, { backgroundColor: '#10B98122', color: '#10B981' }]}>Dealer prices • Min {DEALER_MIN_QTY} units / item</Text>}
          <Input t={t} placeholder="🔍  Search products" value={search} onChangeText={setSearch} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {[['all', 'All'], ...Object.entries(CATALOG).map(([k, v]) => [k, v.label])].map(([k, label]) => (
              <TouchableOpacity key={k} onPress={() => setCat(k)} style={[s.chip, { backgroundColor: cat === k ? t.primary : t.chip }]}>
                <Text style={{ color: cat === k ? '#fff' : t.text, fontWeight: '600' }}>{label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <Text style={{ color: t.sub, marginTop: 8 }}>{list.length} products</Text>
        </View>
      }
      renderItem={({ item: p }) => (
        <TouchableOpacity activeOpacity={0.85} onPress={() => onOpen(p)} style={[s.card, { backgroundColor: t.card, borderColor: t.border }]}>
          <Image source={{ uri: p.imageUrl }} style={s.cardImg} />
          <Text numberOfLines={2} style={{ color: t.text, fontWeight: '600', minHeight: 36 }}>{p.name}</Text>
          <Text style={{ color: t.sub, fontSize: 12 }}>⭐ {p.rating}</Text>
          <View style={[s.row, { justifyContent: 'space-between', marginTop: 6 }]}>
            <View>
              <Text style={{ color: t.primary, fontWeight: '800', fontSize: 16 }}>{rupee(priceOf(p))}</Text>
              {isDealer && <Text style={{ color: t.sub, fontSize: 11, textDecorationLine: 'line-through' }}>{rupee(p.retailPrice)}</Text>}
            </View>
            <TouchableOpacity onPress={() => onAdd(p)} style={[s.addBtn, { backgroundColor: t.primary }]}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 18 }}>+</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      )}
    />
  );
}

function ProductModal({ t, product: p, onClose, priceOf, isDealer, onAdd }) {
  const [zoom, setZoom] = useState(false);
  if (!p) return null;
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[s.flex, { backgroundColor: t.bg }]}>
        <ScrollView>
          <TouchableOpacity onPress={() => setZoom(true)} activeOpacity={0.9}>
            <Image source={{ uri: p.imageUrl }} style={{ width: '100%', height: 360, backgroundColor: '#fff' }} />
            <Text style={[s.zoomHint]}>🔍 Tap to zoom</Text>
          </TouchableOpacity>
          <View style={{ padding: 18 }}>
            <Text style={{ color: t.primary, fontWeight: '700' }}>{CATALOG[p.category]?.label}</Text>
            <Text style={[s.h1, { color: t.text }]}>{p.name}</Text>
            <Text style={{ color: t.sub }}>⭐ {p.rating}  •  {p.stock} in stock</Text>
            <Text style={{ color: t.primary, fontSize: 26, fontWeight: '800', marginTop: 12 }}>{rupee(priceOf(p))}</Text>
            {isDealer && <Text style={{ color: t.sub }}>MRP {rupee(p.retailPrice)} • You save {rupee(p.retailPrice - p.wholesalePrice)}/unit</Text>}
            <Text style={{ color: t.text, marginTop: 14, lineHeight: 21 }}>{p.description}</Text>
          </View>
        </ScrollView>
        <View style={[s.row, { padding: 14, gap: 10 }]}>
          <TouchableOpacity onPress={onClose} style={[s.btnOutline, { borderColor: t.border }]}><Text style={{ color: t.text, fontWeight: '700' }}>Back</Text></TouchableOpacity>
          <View style={s.flex}><Button t={t} title={isDealer ? `Add ${DEALER_MIN_QTY} to cart` : 'Add to cart'} onPress={() => onAdd(p)} /></View>
        </View>
        <Modal visible={zoom} transparent onRequestClose={() => setZoom(false)}>
          <TouchableOpacity activeOpacity={1} onPress={() => setZoom(false)} style={[s.flex, s.center, { backgroundColor: '#000' }]}>
            <Image source={{ uri: p.imageUrl }} style={{ width: '100%', height: '80%' }} resizeMode="contain" />
            <Text style={{ color: '#fff', marginTop: 10 }}>Tap anywhere to close</Text>
          </TouchableOpacity>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
}

// ===================== CART + CHECKOUT + PAYMENT =====================
const MAP_HTML = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#m{height:100%;margin:0}</style></head><body><div id="m"></div><script>
var map=L.map('m').setView([22.5,78.9],5);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
var mk=L.marker([22.5,78.9],{draggable:true}).addTo(map);
function send(ll){window.ReactNativeWebView.postMessage(JSON.stringify({lat:ll.lat,lng:ll.lng}))}
mk.on('dragend',function(){send(mk.getLatLng())});
map.on('click',function(e){mk.setLatLng(e.latlng);send(e.latlng)});
</script></body></html>`;

const razorpayHtml = (opts) => `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<script>
function post(o){window.ReactNativeWebView.postMessage(JSON.stringify(o))}
window.onerror=function(m,s,l){post({log:'onerror: '+m+' @'+s+':'+l})};
var ce=console.error;console.error=function(){post({log:'console.error: '+Array.prototype.join.call(arguments,' ')});ce.apply(console,arguments)};
</script>
<script src="https://checkout.razorpay.com/v1/checkout.js" onerror="post({log:'checkout.js failed to load'})"></script></head><body><script>
var o=${JSON.stringify(opts)};
o.handler=function(r){post({ok:true,id:r.razorpay_payment_id})};
o.modal={ondismiss:function(){post({ok:false,err:'Payment cancelled'})}};
try{
var rzp=new Razorpay(o);
rzp.on('payment.failed',function(r){post({ok:false,err:r.error.description,log:JSON.stringify(r.error)})});
rzp.open();
}catch(e){post({log:'exception: '+e.message})}
</script></body></html>`;

function CartScreen({ t, cartItems, total, priceOf, isDealer, changeQty, profile, placeOrder }) {
  const [step, setStep] = useState('cart');
  const [addr, setAddr] = useState({ name: profile.name, phone: profile.phone, line: '', pincode: '', lat: null, lng: null });
  const [saving, setSaving] = useState(false);

  const reverseGeocode = async ({ lat, lng }) => {
    setAddr((a) => ({ ...a, lat, lng }));
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`, {
        headers: { 'User-Agent': 'AquaPureApp/1.0 (assignment demo)' },
      });
      const j = await r.json();
      setAddr((a) => ({ ...a, line: j.display_name || a.line, pincode: j.address?.postcode || a.pincode }));
    } catch (e) {}
  };

  if (!cartItems.length) return (
    <View style={[s.flex, s.center]}><Text style={{ fontSize: 60 }}>🛒</Text><Text style={[s.h2, { color: t.text }]}>Your cart is empty</Text></View>
  );

  if (step === 'pay') return (
    <View style={s.flex}>
      {saving ? <Loader t={t} text="Placing order…" /> : (
        <WebView
          originWhitelist={['*']}
          javaScriptEnabled
          domStorageEnabled
          thirdPartyCookiesEnabled
          setSupportMultipleWindows={false}
          mixedContentMode="always"
          source={{
            baseUrl: 'https://checkout.razorpay.com',
            html: razorpayHtml({
              key: RAZORPAY_KEY,
              amount: Math.round(total * 100),
              currency: 'INR',
              name: 'AquaPure',
              description: `${cartItems.length} item(s)`,
              prefill: {
                name: addr.name || 'Customer',
                contact: String(addr.phone || '').replace(/\D/g, '').slice(-10),
                email: auth.currentUser?.email || '',
              },
              theme: { color: '#0A7CFF' },
            }),
          }}
          onMessage={async (e) => {
            const r = JSON.parse(e.nativeEvent.data);
            if (r.log) console.log('RZP:', r.log);
            if (r.ok === undefined) return;
            if (r.ok) { setSaving(true); await placeOrder(r.id, addr); setSaving(false); setStep('cart'); }
            else { Alert.alert('Payment', r.err || 'Failed'); setStep('address'); }
          }}
          onError={(ev) => console.log('RZP webview error', ev.nativeEvent)}
          onHttpError={(ev) => console.log('RZP http error', ev.nativeEvent)}
        />
      )}
    </View>
  );

  if (step === 'address') return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Text style={[s.h1, { color: t.text }]}>Delivery address</Text>
      <Text style={{ color: t.sub, marginBottom: 8 }}>Map par tap karo ya pin drag karo — address apne aap bhar jayega.</Text>
      <View style={{ height: 240, borderRadius: 14, overflow: 'hidden', marginBottom: 10 }}>
        <WebView originWhitelist={['*']} source={{ html: MAP_HTML }} onMessage={(e) => reverseGeocode(JSON.parse(e.nativeEvent.data))} />
      </View>
      <Input t={t} placeholder="Name" value={addr.name} onChangeText={(v) => setAddr({ ...addr, name: v })} />
      <Input t={t} placeholder="Phone" value={addr.phone} onChangeText={(v) => setAddr({ ...addr, phone: v })} keyboardType="phone-pad" />
      <Input t={t} placeholder="Full address" value={addr.line} onChangeText={(v) => setAddr({ ...addr, line: v })} multiline />
      <Input t={t} placeholder="Pincode" value={addr.pincode} onChangeText={(v) => setAddr({ ...addr, pincode: v })} keyboardType="number-pad" />
      <Button t={t} title={`Pay ${rupee(total)} (Razorpay Test)`} onPress={() => {
        if (!addr.line || !addr.phone) return Alert.alert('Address aur phone daalo');
        if (RAZORPAY_KEY.includes('XXXX')) return Alert.alert('Razorpay key missing', 'App.js me RAZORPAY_KEY me apni rzp_test_ Key ID daalo');
        setStep('pay');
      }} />
      <TouchableOpacity onPress={() => setStep('cart')}><Text style={{ color: t.primary, textAlign: 'center', marginTop: 12 }}>← Back to cart</Text></TouchableOpacity>
      <Text style={{ color: t.sub, fontSize: 12, marginTop: 14, textAlign: 'center' }}>Test card: 4111 1111 1111 1111 • any future date • any CVV</Text>
    </ScrollView>
  );

  return (
    <View style={s.flex}>
      <FlatList
        data={cartItems}
        keyExtractor={(i) => i.product.id}
        contentContainerStyle={{ padding: 16 }}
        ListHeaderComponent={<Text style={[s.h1, { color: t.text }]}>{isDealer ? 'Bulk Order' : 'My Cart'}</Text>}
        renderItem={({ item: { product: p, qty } }) => (
          <View style={[s.cartRow, { backgroundColor: t.card, borderColor: t.border }]}>
            <Image source={{ uri: p.imageUrl }} style={{ width: 64, height: 64, borderRadius: 10, backgroundColor: '#fff' }} />
            <View style={[s.flex, { marginHorizontal: 10 }]}>
              <Text numberOfLines={2} style={{ color: t.text, fontWeight: '600' }}>{p.name}</Text>
              <Text style={{ color: t.primary, fontWeight: '700' }}>{rupee(priceOf(p) * qty)}</Text>
            </View>
            <View style={s.row}>
              <QtyBtn t={t} label="−" onPress={() => changeQty(p.id, -1)} />
              <Text style={{ color: t.text, marginHorizontal: 8, fontWeight: '700' }}>{qty}</Text>
              <QtyBtn t={t} label="+" onPress={() => changeQty(p.id, 1)} />
            </View>
          </View>
        )}
      />
      <View style={[s.footer, { backgroundColor: t.card, borderColor: t.border }]}>
        <View style={[s.row, { justifyContent: 'space-between', marginBottom: 10 }]}>
          <Text style={{ color: t.sub }}>Total</Text>
          <Text style={{ color: t.text, fontWeight: '800', fontSize: 20 }}>{rupee(total)}</Text>
        </View>
        <Button t={t} title="Proceed to checkout" onPress={() => setStep('address')} />
      </View>
    </View>
  );
}

// ===================== ORDERS =====================
function OrdersScreen({ t, orders }) {
  return (
    <FlatList
      data={orders}
      keyExtractor={(o) => o.id}
      contentContainerStyle={{ padding: 16 }}
      ListHeaderComponent={<Text style={[s.h1, { color: t.text }]}>Order History</Text>}
      ListEmptyComponent={<Text style={{ color: t.sub, marginTop: 20 }}>No orders yet.</Text>}
      renderItem={({ item: o }) => (
        <View style={[s.orderCard, { backgroundColor: t.card, borderColor: t.border }]}>
          <View style={[s.row, { justifyContent: 'space-between' }]}>
            <Text style={{ color: t.text, fontWeight: '800' }}>#{o.id.slice(0, 6).toUpperCase()}</Text>
            <StatusChip status={o.status} />
          </View>
          <Text style={{ color: t.sub, fontSize: 12, marginVertical: 4 }}>
            {o.createdAt ? new Date(o.createdAt.seconds * 1000).toLocaleString('en-IN') : 'Just now'}
          </Text>
          {o.items.map((i) => <Text key={i.productId} style={{ color: t.text }}>• {i.name} × {i.qty}</Text>)}
          <Text style={{ color: t.primary, fontWeight: '800', marginTop: 6 }}>{rupee(o.total)}</Text>
          <Text style={{ color: t.sub, fontSize: 11 }}>Payment: {o.paymentId}</Text>
        </View>
      )}
    />
  );
}

// ===================== SERVICE BOOKING =====================
const ISSUES = ['Installation', 'Repair', 'Filter Change', 'AMC Service'];
function ServiceScreen({ t, user, profile }) {
  const [f, setF] = useState({ productName: '', issueType: 'Installation', preferredDate: '', address: '', notes: '' });
  const [list, setList] = useState([]);

  useEffect(() => onSnapshot(query(collection(db, 'serviceRequests'), where('userId', '==', user.uid)), (s) =>
    setList(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)))
  ), [user]);

  const book = async () => {
    if (!f.productName || !f.preferredDate || !f.address) return Alert.alert('Saare fields bharo');
    await addDoc(collection(db, 'serviceRequests'), {
      ...f, userId: user.uid, customerName: profile.name, phone: profile.phone,
      status: 'open', createdAt: serverTimestamp(),
    });
    setF({ productName: '', issueType: 'Installation', preferredDate: '', address: '', notes: '' });
    Alert.alert('Booked ✅', 'Technician jaldi contact karega.');
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Text style={[s.h1, { color: t.text }]}>Book a Service</Text>
      <Input t={t} placeholder="Product (e.g. AquaPure RO+UV 8L)" value={f.productName} onChangeText={(v) => setF({ ...f, productName: v })} />
      <View style={[s.row, { flexWrap: 'wrap' }]}>
        {ISSUES.map((i) => (
          <TouchableOpacity key={i} onPress={() => setF({ ...f, issueType: i })} style={[s.chip, { backgroundColor: f.issueType === i ? t.primary : t.chip }]}>
            <Text style={{ color: f.issueType === i ? '#fff' : t.text }}>{i}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Input t={t} placeholder="Preferred date (DD-MM-YYYY)" value={f.preferredDate} onChangeText={(v) => setF({ ...f, preferredDate: v })} />
      <Input t={t} placeholder="Address" value={f.address} onChangeText={(v) => setF({ ...f, address: v })} multiline />
      <Input t={t} placeholder="Problem details (optional)" value={f.notes} onChangeText={(v) => setF({ ...f, notes: v })} multiline />
      <Button t={t} title="Book service" onPress={book} />
      <Text style={[s.h2, { color: t.text, marginTop: 24 }]}>My Requests</Text>
      {list.map((r) => (
        <View key={r.id} style={[s.orderCard, { backgroundColor: t.card, borderColor: t.border }]}>
          <View style={[s.row, { justifyContent: 'space-between' }]}>
            <Text style={{ color: t.text, fontWeight: '700' }}>{r.issueType}</Text>
            <StatusChip status={r.status} />
          </View>
          <Text style={{ color: t.sub }}>{r.productName} • {r.preferredDate}</Text>
          {r.technicianNote ? <Text style={{ color: t.text, marginTop: 4 }}>🛠 {r.technicianNote}</Text> : null}
        </View>
      ))}
    </ScrollView>
  );
}

// ===================== PROFILE =====================
function ProfileScreen({ t, user, profile, isDark, setDark }) {
  const seed = async () => {
    const b = writeBatch(db);
    LOCAL_PRODUCTS.forEach((p) => b.set(doc(db, 'products', p.id), p));
    await b.commit();
    Alert.alert('Seeded ✅', `${LOCAL_PRODUCTS.length} products Firestore me add ho gaye`);
  };
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <View style={[s.center, { marginVertical: 16 }]}>
        <View style={[s.avatar, { backgroundColor: t.primary }]}><Text style={{ color: '#fff', fontSize: 30, fontWeight: '800' }}>{profile.name?.[0]?.toUpperCase()}</Text></View>
        <Text style={[s.h2, { color: t.text }]}>{profile.name}</Text>
        <Text style={{ color: t.sub }}>{user.email} • {profile.phone}</Text>
        <Text style={[s.badge, { backgroundColor: t.chip, color: t.primary }]}>{profile.role.toUpperCase()}</Text>
      </View>
      <View style={[s.orderCard, { backgroundColor: t.card, borderColor: t.border }]}>
        <Text style={{ color: t.sub }}>Your referral code</Text>
        <Text style={{ color: t.text, fontSize: 22, fontWeight: '800', letterSpacing: 3 }}>{profile.referralCode}</Text>
        <TouchableOpacity onPress={() => Share.share({ message: `AquaPure par signup karo mera code ${profile.referralCode} use karke aur first order par discount pao!` })}>
          <Text style={{ color: t.primary, fontWeight: '700', marginTop: 6 }}>Share with friends →</Text>
        </TouchableOpacity>
      </View>
      <View style={[s.orderCard, s.row, { backgroundColor: t.card, borderColor: t.border, justifyContent: 'space-between' }]}>
        <Text style={{ color: t.text, fontWeight: '600' }}>🌙 Dark mode</Text>
        <Switch value={isDark} onValueChange={setDark} />
      </View>
      {profile.role === 'admin' && <Button t={t} title="Seed 52 products to Firestore" onPress={seed} />}
      <View style={{ height: 10 }} />
      <Button t={t} title="Logout" onPress={() => signOut(auth)} danger />
    </ScrollView>
  );
}

// ===================== SMALL COMPONENTS =====================
function TabBar({ t, tab, setTab, cartCount }) {
  const tabs = [['home', '🏠', 'Shop'], ['cart', '🛒', 'Cart'], ['orders', '📦', 'Orders'], ['service', '🛠', 'Service'], ['profile', '👤', 'Profile']];
  return (
    <View style={[s.tabBar, { backgroundColor: t.card, borderColor: t.border }]}>
      {tabs.map(([k, icon, label]) => (
        <TouchableOpacity key={k} onPress={() => setTab(k)} style={s.tabItem}>
          <Text style={{ fontSize: 20 }}>{icon}</Text>
          {k === 'cart' && cartCount > 0 && <View style={s.dot}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{cartCount}</Text></View>}
          <Text style={{ fontSize: 11, color: tab === k ? t.primary : t.sub, fontWeight: tab === k ? '800' : '500' }}>{label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}
const Input = ({ t, style, ...p }) => <TextInput placeholderTextColor={t.sub} style={[s.input, { backgroundColor: t.card, borderColor: t.border, color: t.text }, style]} {...p} />;
const Button = ({ t, title, onPress, disabled, danger }) => (
  <TouchableOpacity disabled={disabled} onPress={onPress} style={[s.btn, { backgroundColor: danger ? '#EF4444' : t.primary, opacity: disabled ? 0.6 : 1 }]}>
    <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{title}</Text>
  </TouchableOpacity>
);
const QtyBtn = ({ t, label, onPress }) => (
  <TouchableOpacity onPress={onPress} style={[s.qty, { backgroundColor: t.chip }]}><Text style={{ color: t.text, fontWeight: '800', fontSize: 16 }}>{label}</Text></TouchableOpacity>
);
const StatusChip = ({ status }) => (
  <Text style={[s.badge, { marginTop: 0, backgroundColor: (STATUS_COLOR[status] || '#888') + '22', color: STATUS_COLOR[status] || '#888' }]}>{status?.toUpperCase()}</Text>
);
const Loader = ({ t, text }) => (
  <View style={[s.flex, s.center, { backgroundColor: t.bg }]}><ActivityIndicator size="large" color={t.primary} />{text ? <Text style={{ color: t.sub, marginTop: 10 }}>{text}</Text> : null}</View>
);

const s = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  h1: { fontSize: 24, fontWeight: '800', marginVertical: 6 },
  h2: { fontSize: 18, fontWeight: '800', marginVertical: 6 },
  label: { marginTop: 14, marginBottom: 6, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginVertical: 6, fontSize: 15 },
  btn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 10 },
  btnOutline: { borderWidth: 1, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 22, marginTop: 10 },
  segment: { flexDirection: 'row', borderRadius: 12, padding: 4, marginBottom: 10 },
  segBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginRight: 8, marginVertical: 6 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, fontSize: 11, fontWeight: '800', marginTop: 6, overflow: 'hidden' },
  card: { flex: 1, borderRadius: 16, borderWidth: 1, padding: 10, marginBottom: 12 },
  cardImg: { width: '100%', aspectRatio: 1, borderRadius: 12, marginBottom: 8, backgroundColor: '#fff' },
  addBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  zoomHint: { position: 'absolute', bottom: 10, right: 10, backgroundColor: '#0008', color: '#fff', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: 'hidden' },
  cartRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 14, padding: 10, marginBottom: 10 },
  qty: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  footer: { borderTopWidth: 1, padding: 16 },
  orderCard: { borderWidth: 1, borderRadius: 14, padding: 14, marginVertical: 6 },
  avatar: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  tabBar: { flexDirection: 'row', borderTopWidth: 1, paddingVertical: 8 },
  tabItem: { flex: 1, alignItems: 'center' },
  dot: { position: 'absolute', top: -4, right: '28%', backgroundColor: '#EF4444', borderRadius: 9, minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center' },
});