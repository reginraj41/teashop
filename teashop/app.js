/* =====================================================
   app.js  –  Chai & Charcha (frontend only)

   1. Settings        5. Payment and receipt
   2. Saved data      6. Monthly report
   3. Helpers         7. Manage menu (CRUD)
   4. Billing         8. Start
   ===================================================== */


/* ---------- 1. SETTINGS (change these) ---------- */

const SHOP = {
  name: 'Chai & Charcha Cafe',
  address: 'Shop 12, Station Road, Pune',
  phone: '+91 98765 43210',
  upi: 'chaicharcha@okhdfcbank',
};

const CATEGORIES = ['Hot Beverages', 'Cold Beverages', 'Quick Bites'];

// The menu you see the first time the website opens
const STARTER_MENU = [
  { id: 1, name: 'Kadak Masala Tea',           category: 'Hot Beverages',  price: 15, description: 'Cutting chai with cardamom and ginger.', image: 'images/tea.jpg',           inStock: true },
  { id: 2, name: 'South Indian Filter Coffee', category: 'Hot Beverages',  price: 25, description: 'Frothy chicory-blended filter kaapi.',   image: 'images/filter-coffee.jpg', inStock: true },
  { id: 3, name: 'Cold Coffee',                category: 'Cold Beverages', price: 45, description: 'Creamy iced espresso shake.',            image: 'images/cold-coffee.jpg',   inStock: true },
  { id: 4, name: 'Medu Vada',                  category: 'Quick Bites',    price: 12, description: 'Crisp vada with sambar and chutney.',    image: 'images/vada.jpg',          inStock: true },
  { id: 5, name: 'Butter Biscuit (2 pcs)',     category: 'Quick Bites',    price: 10, description: 'Buttery biscuits, perfect with chai.',   image: 'images/biscuit.jpg',       inStock: true },
];


/* ---------- 2. SAVED DATA (kept in the browser) ---------- */

// Reads saved data. If nothing is saved yet, gives back the fallback.
function loadData(key, fallback) {
  const saved = localStorage.getItem(key);
  return saved ? JSON.parse(saved) : fallback;
}

// Saves data so it is still there after the page is closed
function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    showToast('Browser storage is full. Use a smaller photo.');
  }
}

let menu = loadData('menu', STARTER_MENU);   // all menu items
let sales = loadData('sales', []);           // all paid bills
let cart = {};            // example: { 1: 2, 4: 1 }  means 2 of item 1 and 1 of item 4
let selectedTab = 'All';  // which category tab is open
let editingId = null;     // id of the item being edited (null = adding a new item)
let newPhoto = null;      // photo chosen in the add/edit form


/* ---------- 3. HELPERS ---------- */

function $(id) {
  return document.getElementById(id);
}

function rupees(amount) {
  return '₹' + amount;
}

function findItem(id) {
  return menu.find(function (item) {
    return item.id == id;
  });
}

// Makes text safe to show inside HTML
function escapeText(text) {
  const box = document.createElement('div');
  box.textContent = text;
  return box.innerHTML;
}

// Turns a time into "2026-11" (year-month)
function getMonth(time) {
  const date = new Date(time);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return date.getFullYear() + '-' + month;
}

function formatTime(time) {
  return new Date(time).toLocaleString('en-IN');
}

// Small message in the bottom-right corner
function showToast(message) {
  $('toast').textContent = message;
  $('toast').classList.add('on');
  setTimeout(function () {
    $('toast').classList.remove('on');
  }, 2200);
}

// Switch between Billing / Reports / Manage Menu
function showPage(page) {
  document.querySelectorAll('.page').forEach(function (section) {
    section.classList.toggle('on', section.id === page);
  });
  document.querySelectorAll('nav button').forEach(function (button) {
    button.classList.toggle('on', button.dataset.page === page);
  });

  if (page === 'reports') drawReport();
  if (page === 'manage') drawManage();
}


/* ---------- 4. BILLING ---------- */

// The cart as a list of lines: [{ id, name, price, qty }, ...]
function getCartLines() {
  const lines = [];
  for (const id in cart) {
    const item = findItem(id);
    lines.push({ id: item.id, name: item.name, price: item.price, qty: cart[id] });
  }
  return lines;
}

function getCartTotal() {
  let total = 0;
  getCartLines().forEach(function (line) {
    total += line.price * line.qty;
  });
  return total;
}

function setTab(name) {
  selectedTab = name;
  drawBilling();
}

// change = +1 adds one piece, -1 removes one piece
function addToCart(id, change = 1) {
  if (change > 0 && !findItem(id).inStock) {
    return;                                  // sold-out items can't be added
  }

  cart[id] = (cart[id] || 0) + change;
  if (cart[id] <= 0) {
    delete cart[id];
  }
  drawBilling();
}

function drawBilling() {
  drawTabs();
  drawMenuCards();
  drawCart();
}

function drawTabs() {
  let html = '';
  ['All', ...CATEGORIES].forEach(function (name) {
    const isOpen = name === selectedTab ? 'on' : '';
    html += `<button class="${isOpen}" onclick="setTab('${name}')">${name}</button>`;
  });
  $('tabs').innerHTML = html;
}

function drawMenuCards() {
  let html = '';

  menu.forEach(function (item) {
    if (selectedTab !== 'All' && item.category !== selectedTab) {
      return;                                // not in the open tab
    }

    const soldOut = item.inStock ? '' : 'out';
    const badge = cart[item.id] ? `<span class="badge">${cart[item.id]}</span>` : '';

    html += `
      <button class="item ${soldOut}" onclick="addToCart(${item.id})">
        ${badge}
        <img src="${item.image}" alt="">
        <b>${escapeText(item.name)}</b>
        <small>${item.category}</small>
        <span class="price">${rupees(item.price)}</span>
      </button>`;
  });

  $('menuGrid').innerHTML = html;
}

function drawCart() {
  const lines = getCartLines();
  let html = '';

  lines.forEach(function (line) {
    html += `
      <div class="line">
        <span>${escapeText(line.name)}</span>
        <button onclick="addToCart(${line.id}, -1)">−</button>
        ${line.qty}
        <button onclick="addToCart(${line.id})">+</button>
        <b>${rupees(line.price * line.qty)}</b>
      </div>`;
  });

  if (lines.length === 0) {
    html = '<p class="muted">Tap a menu item to start the bill.</p>';
  }

  $('cartList').innerHTML = html;
  $('total').textContent = rupees(getCartTotal());

  // Buttons are switched off while the cart is empty
  document.querySelectorAll('aside .btn').forEach(function (button) {
    button.disabled = lines.length === 0;
  });
}


/* ---------- 5. PAYMENT AND RECEIPT ---------- */

// "Pay Now": show the UPI QR code
function payNow() {
  const upiLink = 'upi://pay?pa=' + SHOP.upi +
                  '&pn=' + encodeURIComponent(SHOP.name) +
                  '&am=' + getCartTotal() + '&cu=INR';

  // A free website turns the link into a QR image (needs internet)
  $('qr').src = 'https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=' + encodeURIComponent(upiLink);
  $('payText').textContent = 'Pay ' + rupees(getCartTotal()) + ' via UPI';
  $('payDlg').showModal();
}

// "Mark as Paid" (method = 'UPI') or "Cash Sale" (method = 'Cash')
function finishSale(method) {
  const lastBill = sales.length ? sales[sales.length - 1].id : 0;

  const sale = {
    id: lastBill + 1,                        // bill number: 1, 2, 3 ...
    time: Date.now(),
    method: method,
    total: getCartTotal(),
    items: getCartLines().map(function (line) {
      return { name: line.name, price: line.price, qty: line.qty };
    }),
  };

  sales.push(sale);
  saveData('sales', sales);

  cart = {};
  drawBilling();
  $('payDlg').close();
  showReceipt(sale, 'PAID');
}

// A bill that is not paid yet (for the "Print Bill" button)
function draftBill() {
  return { id: 'DRAFT', time: Date.now(), method: '-', total: getCartTotal(), items: getCartLines() };
}

function viewReceipt(billId) {
  const bill = sales.find(function (sale) {
    return sale.id == billId;
  });
  showReceipt(bill, 'PAID');
}

function showReceipt(sale, status) {
  let rows = '';
  sale.items.forEach(function (item) {
    rows += `<div class="line"><span>${escapeText(item.name)} × ${item.qty}</span><b>${rupees(item.price * item.qty)}</b></div>`;
  });

  $('receipt').innerHTML = `
    <h3>${SHOP.name}</h3>
    <p>${SHOP.address}<br>Ph: ${SHOP.phone}</p>
    <hr>
    <div>Bill #${sale.id} · ${formatTime(sale.time)}</div>
    <div>Payment: ${sale.method} · <b>${status}</b></div>
    <hr>
    ${rows}
    <hr>
    <div class="line"><b>TOTAL</b><b>${rupees(sale.total)}</b></div>
    <p>Thank you! Visit again.</p>`;

  $('receiptDlg').showModal();
}


/* ---------- 6. MONTHLY REPORT ---------- */

function drawReport() {
  // Keep only the bills from the month chosen at the top
  const bills = sales.filter(function (sale) {
    return getMonth(sale.time) === $('month').value;
  });

  drawStats(bills);
  drawDailyBars(bills);
  drawBestSellers(bills);
  drawTransactions(bills);
}

// The four number boxes
function drawStats(bills) {
  let revenue = 0;
  let itemsSold = 0;

  bills.forEach(function (bill) {
    revenue += bill.total;
    bill.items.forEach(function (item) {
      itemsSold += item.qty;
    });
  });

  const average = bills.length ? Math.round(revenue / bills.length) : 0;
  const boxes = [
    ['Total revenue', rupees(revenue)],
    ['Orders served', bills.length],
    ['Items sold', itemsSold],
    ['Avg order value', rupees(average)],
  ];

  let html = '';
  boxes.forEach(function (box) {
    html += `<div class="card"><small>${box[0]}</small><h2>${box[1]}</h2></div>`;
  });
  $('stats').innerHTML = html;
}

// Bar chart: money earned on each day
function drawDailyBars(bills) {
  const moneyPerDay = {};   // example: { 5: 150, 7: 60 }

  bills.forEach(function (bill) {
    const day = new Date(bill.time).getDate();
    moneyPerDay[day] = (moneyPerDay[day] || 0) + bill.total;
  });

  const biggest = Math.max(1, ...Object.values(moneyPerDay));   // tallest bar = 100%
  let html = '';

  for (const day in moneyPerDay) {
    const heightPercent = (moneyPerDay[day] / biggest) * 100;
    html += `<div class="bar" style="height:${heightPercent}%" title="${rupees(moneyPerDay[day])}"><small>${day}</small></div>`;
  }

  $('bars').innerHTML = html || '<p class="muted">No sales this month.</p>';
}

// Items with the most money first
function drawBestSellers(bills) {
  const moneyPerItem = {};   // example: { "Cold Coffee": 270 }

  bills.forEach(function (bill) {
    bill.items.forEach(function (item) {
      moneyPerItem[item.name] = (moneyPerItem[item.name] || 0) + item.price * item.qty;
    });
  });

  const sorted = Object.entries(moneyPerItem).sort(function (a, b) {
    return b[1] - a[1];
  });

  let html = '';
  sorted.forEach(function (entry) {
    html += `<div class="line"><span>${escapeText(entry[0])}</span><b>${rupees(entry[1])}</b></div>`;
  });

  $('best').innerHTML = html || '<p class="muted">No sales yet.</p>';
}

// Table of bills, newest first
function drawTransactions(bills) {
  let html = '';

  bills.slice().reverse().forEach(function (bill) {
    const itemNames = bill.items.map(function (item) {
      return escapeText(item.name) + ' × ' + item.qty;
    }).join(', ');

    html += `
      <tr>
        <td>${formatTime(bill.time)}</td>
        <td>${itemNames}</td>
        <td>${bill.method}</td>
        <td>${rupees(bill.total)}</td>
        <td><button onclick="viewReceipt(${bill.id})">View</button></td>
      </tr>`;
  });

  $('rows').innerHTML = html;
}


/* ---------- 7. MANAGE MENU (Create, Read, Update, Delete) ---------- */

// READ: show every item with Edit and Delete buttons
function drawManage() {
  let html = '';

  menu.forEach(function (item) {
    const stock = item.inStock ? 'In stock' : 'Sold out';
    html += `
      <div class="item">
        <img src="${item.image}" alt="">
        <b>${escapeText(item.name)}</b>
        <small>${item.category} · ${stock}</small>
        <span class="price">${rupees(item.price)}</span>
        <div>
          <button onclick="openForm(${item.id})">Edit</button>
          <button onclick="removeItem(${item.id})">Delete</button>
        </div>
      </div>`;
  });

  $('manageGrid').innerHTML = html;
}

// Opens the pop-up form. No id = empty form (add). With an id = filled form (edit).
function openForm(id) {
  const fields = $('form').elements;
  $('form').reset();
  editingId = id || null;
  newPhoto = null;

  let options = '';
  CATEGORIES.forEach(function (category) {
    options += `<option>${category}</option>`;
  });
  fields.category.innerHTML = options;

  if (editingId) {
    const item = findItem(editingId);
    $('formTitle').textContent = 'Edit Item';
    fields.name.value = item.name;
    fields.category.value = item.category;
    fields.price.value = item.price;
    fields.description.value = item.description;
    fields.inStock.checked = item.inStock;
  } else {
    $('formTitle').textContent = 'Add Item';
  }

  $('formDlg').showModal();
}

// Reads the chosen photo and makes it smaller (so the browser storage does not fill up)
function readPhoto(file) {
  if (!file) {
    return;
  }

  const reader = new FileReader();
  reader.onload = function () {
    const picture = new Image();
    picture.onload = function () {
      const scale = Math.min(1, 600 / picture.width);        // at most 600px wide
      const canvas = document.createElement('canvas');
      canvas.width = picture.width * scale;
      canvas.height = picture.height * scale;
      canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
      newPhoto = canvas.toDataURL('image/jpeg', 0.8);
    };
    picture.src = reader.result;
  };
  reader.readAsDataURL(file);
}

// CREATE or UPDATE: runs when the form is submitted
function saveItem(event) {
  event.preventDefault();   // stops the page from reloading
  const fields = $('form').elements;

  if (editingId) {
    // UPDATE: change the item we are editing
    const item = findItem(editingId);
    item.name = fields.name.value;
    item.category = fields.category.value;
    item.price = Number(fields.price.value);
    item.description = fields.description.value;
    item.inStock = fields.inStock.checked;
    if (newPhoto) {
      item.image = newPhoto;                // only change the photo if a new one was chosen
    }
  } else {
    // CREATE: add a new item to the menu
    menu.push({
      id: Date.now(),                       // a unique number
      name: fields.name.value,
      category: fields.category.value,
      price: Number(fields.price.value),
      description: fields.description.value,
      image: newPhoto || 'images/tea.jpg',  // no photo chosen? use the tea picture
      inStock: fields.inStock.checked,
    });
  }

  saveData('menu', menu);
  $('formDlg').close();
  drawManage();
  drawBilling();
  showToast('Menu updated');
}

// DELETE
function removeItem(id) {
  if (!confirm('Delete this item?')) {
    return;
  }

  menu = menu.filter(function (item) {
    return item.id !== id;
  });
  delete cart[id];                          // also remove it from the cart

  saveData('menu', menu);
  drawManage();
  drawBilling();
}


/* ---------- 8. START ---------- */

$('month').value = getMonth(Date.now());    // the report opens on the current month
drawBilling();