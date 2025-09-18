// Combined script.js for shop.html and payment.html

// ----------------- PRODUCTS -----------------
const PRODUCTS = [
  {id:1,title:'Classic White Sneakers',price:1999,img:'https://via.placeholder.com/400x300?text=Sneakers',desc:'Comfortable everyday sneakers'},
  {id:2,title:'Slim Fit Jeans',price:1499,img:'https://via.placeholder.com/400x300?text=Jeans',desc:'Stylish slim fit denim'},
  {id:3,title:'Leather Wallet',price:799,img:'https://via.placeholder.com/400x300?text=Wallet',desc:'Genuine leather, 6 card slots'},
  {id:4,title:'Wireless Earbuds',price:2499,img:'https://via.placeholder.com/400x300?text=Earbuds',desc:'Bluetooth 5.2, long battery'},
  {id:5,title:'Sports Watch',price:2999,img:'https://via.placeholder.com/400x300?text=Watch',desc:'Water resistant, fitness tracking'},
  {id:6,title:'Backpack 20L',price:1799,img:'https://via.placeholder.com/400x300?text=Backpack',desc:'Laptop sleeve and organizer'},
  {id:7,title:'Smartphone 5G',price:18999,img:'https://via.placeholder.com/400x300?text=Smartphone',desc:'6.5" AMOLED, 128GB, 5G'},
  {id:8,title:'Gaming Laptop',price:64999,img:'https://via.placeholder.com/400x300?text=Laptop',desc:'16GB RAM, RTX graphics'},
  {id:9,title:'Noise Cancelling Headphones',price:4999,img:'https://via.placeholder.com/400x300?text=Headphones',desc:'Immersive sound, 40hr battery'},
  {id:10,title:'Smart LED TV 43"',price:28999,img:'https://via.placeholder.com/400x300?text=Smart+TV',desc:'4K UHD, Android TV'},
  {id:11,title:'Office Chair',price:7499,img:'https://via.placeholder.com/400x300?text=Chair',desc:'Ergonomic with lumbar support'},
  {id:12,title:'Coffee Maker',price:3499,img:'https://via.placeholder.com/400x300?text=Coffee+Maker',desc:'Brew fresh coffee in minutes'},
  {id:13,title:'Running Shoes',price:2499,img:'https://via.placeholder.com/400x300?text=Running+Shoes',desc:'Lightweight and durable'},
  {id:14,title:'Designer Handbag',price:5599,img:'https://via.placeholder.com/400x300?text=Handbag',desc:'Premium faux leather'},
  {id:15,title:'Bluetooth Speaker',price:1899,img:'https://via.placeholder.com/400x300?text=Speaker',desc:'Portable, waterproof, 12hr battery'}
];

// ----------------- CART -----------------
const CART_KEY = 'mini_shop_cart_v1';
let cart = JSON.parse(localStorage.getItem(CART_KEY)||'{}');

function saveCart(){
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  renderCart();
  updateCartCount();
}

function updateCartCount(){
  const c = Object.values(cart).reduce((s,n)=>s+n,0);
  const el = document.getElementById('cart-count');
  if(el) el.textContent = c;
}

// ----------------- SHOP.HTML -----------------
function renderProducts(list){
  const grid = document.getElementById('products-grid');
  if(!grid) return;
  grid.innerHTML='';
  list.forEach(p=>{
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML=`
      <div class="img"><img src="${p.img}" alt="${p.title}"></div>
      <div class="body">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div style="font-weight:600">${p.title}</div>
          <div class="price">₹${p.price.toFixed(2)}</div>
        </div>
        <div style="color:#666;font-size:13px;margin-top:8px">${p.desc}</div>
        <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center">
          <button class="btn btn-ghost" onclick="viewDetails(${p.id})">View</button>
          <button class="btn btn-primary" onclick="addToCart(${p.id})">Add to cart</button>
        </div>
      </div>`;
    grid.appendChild(card);
  });
}

function addToCart(id){
  cart[id] = (cart[id]||0)+1;
  saveCart();
}

function removeFromCart(id){
  delete cart[id];
  saveCart();
}

function changeQty(id,delta){
  cart[id] = (cart[id]||0)+delta;
  if(cart[id]<=0) delete cart[id];
  saveCart();
}

function renderCart(){
  const listEl = document.getElementById('cart-list');
  if(!listEl) return;
  listEl.innerHTML='';
  let subtotal=0;
  Object.entries(cart).forEach(([id,qty])=>{
    const prod = PRODUCTS.find(p=>p.id==id);
    subtotal += prod.price*qty;
    const item = document.createElement('div');
    item.className='cart-item';
    item.innerHTML=`
      <img src="${prod.img}" alt="${prod.title}">
      <div style="flex:1">
        <div style="font-weight:600">${prod.title}</div>
        <div style="color:#666;font-size:13px">${prod.price.toFixed(2)} x ${qty}</div>
        <div style="margin-top:8px;display:flex;gap:6px;align-items:center">
          <div class="cart-controls">
            <button class="btn btn-ghost" onclick="changeQty(${id},-1)">-</button>
            <input class="qty" value="${qty}" readonly />
            <button class="btn btn-ghost" onclick="changeQty(${id},1)">+</button>
          </div>
          <button class="btn btn-ghost" onclick="removeFromCart(${id})">Remove</button>
        </div>
      </div>`;
    listEl.appendChild(item);
  });
  const tax=subtotal*0.05;
  const total=subtotal+tax;
  if(document.getElementById('cart-subtotal')) document.getElementById('cart-subtotal').textContent='₹'+subtotal.toFixed(2);
  if(document.getElementById('cart-tax')) document.getElementById('cart-tax').textContent='₹'+tax.toFixed(2);
  if(document.getElementById('cart-total')) document.getElementById('cart-total').textContent='₹'+total.toFixed(2);
}

// ----------------- PRODUCT DETAILS -----------------
function viewDetails(id){
  const p = PRODUCTS.find(x=>x.id==id);
  alert(`${p.title}\n\n${p.desc}\nPrice: ₹${p.price.toFixed(2)}`);
}

// ----------------- SEARCH -----------------
const searchInput = document.getElementById('search');
if(searchInput){
  searchInput.addEventListener('input', e=>{
    const q = e.target.value.trim().toLowerCase();
    renderProducts(PRODUCTS.filter(p=>(p.title+' '+p.desc).toLowerCase().includes(q)));
  });
}

// ----------------- PAYMENT
