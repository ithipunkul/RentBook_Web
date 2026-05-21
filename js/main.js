/* ============================================
   Share Book — Main JS
   ============================================ */

const BOOKS_URL = 'data/books.json';
const QR_IMAGE  = 'qr scan.jpg';
const MEMBER_KEY = 'shareBookMember';
const RENTALS_KEY = 'shareBookRentals';
const MEMBERSHIP_PRICE = 99;

/* ---------- Rental tracking ---------- */
function getAllRentals() {
  try {
    return JSON.parse(localStorage.getItem(RENTALS_KEY)) || [];
  } catch { return []; }
}

function getActiveRentals() {
  const now = Date.now();
  return getAllRentals().filter(r => new Date(r.returnAt).getTime() > now);
}

function pruneExpiredRentals() {
  const active = getActiveRentals();
  localStorage.setItem(RENTALS_KEY, JSON.stringify(active));
  return active;
}

function getActiveRentalFor(bookId) {
  return getActiveRentals().find(r => r.bookId === bookId) || null;
}

function isBookRented(bookId) {
  return !!getActiveRentalFor(bookId);
}

function addRental(rental) {
  const all = pruneExpiredRentals();
  all.push(rental);
  localStorage.setItem(RENTALS_KEY, JSON.stringify(all));
}

function formatShortDate(iso) {
  const d = new Date(iso);
  try {
    return d.toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch {
    return d.toLocaleDateString();
  }
}

function formatThaiDateTime(iso) {
  const d = new Date(iso);
  try {
    return d.toLocaleString('th-TH', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    }) + ' น.';
  } catch {
    return d.toLocaleString();
  }
}

/* ---------- Pricing ---------- */
const PRICING = {
  oneDay:   { days: 1, price: 10, label: 'เช่า 1 วัน' },
  weekly:   { days: 7, price: 50, label: 'เช่า 7 วัน' }
};

function calcPrice(days) {
  const d = Math.max(1, parseInt(days, 10) || 1);
  if (d === 1) return { days: 1, price: 10 };
  if (d === 7) return { days: 7, price: 50 };
  const weeks = Math.floor(d / 7);
  const extra = d % 7;
  return { days: d, price: weeks * 50 + extra * 10 };
}

/* ---------- User / Membership state ----------
   shareBookMember holds the user record:
   { firstName, lastName, address, phone, isMember (bool), joinedAt, memberSince }
   - logged-in but not paid:  isMember = false
   - paid member:             isMember = true
*/
function getUser() {
  try {
    return JSON.parse(localStorage.getItem(MEMBER_KEY)) || null;
  } catch { return null; }
}

function setUser(data) {
  localStorage.setItem(MEMBER_KEY, JSON.stringify(data));
}

function updateUser(partial) {
  const cur = getUser() || {};
  setUser({ ...cur, ...partial });
}

function clearUser() {
  localStorage.removeItem(MEMBER_KEY);
}

function isLoggedIn() { return !!getUser(); }
function isMember()   { return !!getUser()?.isMember; }
function getMember()  { return isMember() ? getUser() : null; }

/* ---------- Utilities ---------- */
async function loadBooks() {
  try {
    const res = await fetch(BOOKS_URL);
    if (!res.ok) throw new Error('Failed to load books');
    return await res.json();
  } catch (err) {
    console.error('loadBooks error:', err);
    return [];
  }
}

function getParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

function renderBookCover(book, large = false) {
  return `
    <div class="${large ? 'detail-cover' : 'book-cover'}" style="background: ${book.cover};">
      <div class="book-cover-title">${escapeHtml(book.title)}</div>
      <div class="book-cover-author">${escapeHtml(book.author)}</div>
    </div>
  `;
}

/* ---------- Header (user / member chip) ---------- */
function renderMemberHeader() {
  const slot = document.getElementById('member-slot');
  if (!slot) return;

  const u = getUser();
  if (u) {
    const memberBadge = u.isMember
      ? '<span class="member-badge">★ MEMBER</span>'
      : '';
    slot.innerHTML = `
      <a href="profile.html" class="member-chip ${u.isMember ? '' : 'user-chip'}" title="ดูข้อมูลส่วนตัว">
        ${memberBadge}
        <span class="member-name">${escapeHtml(u.firstName)} ${escapeHtml(u.lastName)}</span>
      </a>
      <button class="member-logout" data-action="logout" title="ออกจากระบบ">⎋</button>
    `;
  } else {
    slot.innerHTML = `<a href="login.html" class="nav-link login-btn">เข้าสู่ระบบ</a>`;
  }
}

document.addEventListener('click', (e) => {
  if (e.target.matches('[data-action="logout"]')) {
    if (confirm('ออกจากระบบ?')) {
      clearUser();
      window.location.href = 'index.html';
    }
  }
});

/* ---------- Homepage ---------- */
async function initHome() {
  const grid = document.getElementById('book-grid');
  const searchInput = document.getElementById('search-input');
  if (!grid) return;

  const books = await loadBooks();
  let currentQuery = '';

  function render() {
    const q = currentQuery.toLowerCase().trim();
    const filtered = q
      ? books.filter(b =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.genre.toLowerCase().includes(q)
        )
      : books;

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="empty-state">ไม่พบหนังสือที่ตรงกับ "${escapeHtml(currentQuery)}"</div>`;
      return;
    }

    const member = isMember();
    grid.innerHTML = filtered.map(book => {
      const rental = getActiveRentalFor(book.id);
      const rented = !!rental;
      return `
      <a class="book-card ${rented ? 'is-rented' : ''}" href="book.html?id=${encodeURIComponent(book.id)}">
        ${rented ? '<div class="rented-banner">ถูกเช่าอยู่</div>' : ''}
        ${renderBookCover(book)}
        <div class="book-info">
          <div class="book-title">${escapeHtml(book.title)}</div>
          <div class="book-author">${escapeHtml(book.author)}</div>
          <span class="book-genre">${escapeHtml(book.genre)}</span>
          <div class="book-price">
            ${rented
              ? `<span class="rented-tag">คืน ${formatShortDate(rental.returnAt)}</span>`
              : member
                ? '<span class="free-tag">ฟรีสำหรับสมาชิก</span>'
                : 'เริ่มที่ 10 บาท / วัน'}
          </div>
        </div>
      </a>
    `;}).join('');
  }

  render();

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      currentQuery = e.target.value;
      render();
    });
  }
}

/* ---------- Book detail page ---------- */
async function initBookDetail() {
  const container = document.getElementById('book-detail');
  if (!container) return;

  const id = getParam('id');
  const books = await loadBooks();
  const book = books.find(b => b.id === id) || books[0];

  if (!book) {
    container.innerHTML = '<div class="empty-state">ไม่พบหนังสือ</div>';
    return;
  }

  const member = getMember();
  const activeRental = getActiveRentalFor(book.id);
  const rented = !!activeRental;

  container.innerHTML = `
    ${renderBookCover(book, true)}
    <div class="detail-info">
      <h1>${escapeHtml(book.title)}</h1>
      <div class="detail-author">โดย ${escapeHtml(book.author)}</div>

      <div class="detail-meta">
        <div class="meta-item"><strong>หมวด:</strong> ${escapeHtml(book.genre)}</div>
        <div class="meta-item"><strong>สถานะ:</strong> ${rented ? '<span style="color:#b5451b;">ถูกเช่าอยู่</span>' : 'พร้อมให้เช่า'}</div>
      </div>

      <div class="detail-description">${escapeHtml(book.description)}</div>

      ${rented ? `
        <div class="rented-notice">
          <div class="rented-notice-title">⛔ หนังสือเล่มนี้ถูกเช่าอยู่</div>
          <div>กำหนดคืน: <strong>${formatThaiDateTime(activeRental.returnAt)}</strong></div>
          <div style="margin-top:0.4rem; font-size:0.9rem; opacity:0.8;">กรุณากลับมาเช่าอีกครั้งหลังจากกำหนดคืน</div>
        </div>
      ` : ''}

      ${rented ? '' : member ? `
        <div class="member-banner">
          ★ คุณเป็นสมาชิก — เช่าหนังสือเล่มนี้ <strong>ฟรี</strong>
        </div>
      ` : `
        <div class="rental-options">
          <h3 class="rental-heading">เลือกแพ็กเกจการเช่า</h3>
          <div class="option-grid">
            <label class="option-card">
              <input type="radio" name="rental" value="1" checked>
              <div class="option-content">
                <div class="option-title">1 วัน</div>
                <div class="option-price">10 บาท</div>
              </div>
            </label>
            <label class="option-card">
              <input type="radio" name="rental" value="7">
              <div class="option-content">
                <div class="option-title">7 วัน</div>
                <div class="option-price">50 บาท</div>
                <div class="option-tag">คุ้มกว่า</div>
              </div>
            </label>
            <label class="option-card">
              <input type="radio" name="rental" value="custom">
              <div class="option-content">
                <div class="option-title">กำหนดเอง</div>
                <div class="option-custom">
                  <input id="custom-days" type="number" min="1" max="365" value="3" disabled>
                  <span>วัน</span>
                </div>
                <div class="option-price" id="custom-price">30 บาท</div>
              </div>
            </label>
          </div>

          <div class="rental-summary">
            <span>รวม</span>
            <strong id="rental-total">10 บาท / 1 วัน</strong>
          </div>
        </div>
      `}

      <div class="detail-actions">
        <div class="action-group-left">
          <a class="btn btn-secondary" href="index.html">← กลับไปหน้าหลัก</a>
          ${rented ? '' : isLoggedIn() ? '' : `<a class="btn btn-secondary btn-member" href="login.html">เข้าสู่ระบบ</a>`}
        </div>
        ${rented
          ? `<button class="btn btn-primary btn-large" disabled style="opacity:0.5; cursor:not-allowed;">ถูกเช่าอยู่</button>`
          : `<button class="btn btn-primary btn-large" id="rent-btn">${member ? 'รับหนังสือ (ฟรี)' : 'เช่าเลย'}</button>`
        }
      </div>
    </div>
  `;

  if (rented) return;

  if (member) {
    document.getElementById('rent-btn').addEventListener('click', () => {
      window.location.href = `payment.html?id=${encodeURIComponent(book.id)}&type=member`;
    });
    return;
  }

  // Rental option handling
  const radios = container.querySelectorAll('input[name="rental"]');
  const customInput = container.querySelector('#custom-days');
  const customPriceEl = container.querySelector('#custom-price');
  const totalEl = container.querySelector('#rental-total');

  function updateTotal() {
    const selected = container.querySelector('input[name="rental"]:checked').value;
    customInput.disabled = selected !== 'custom';

    let days, price;
    if (selected === 'custom') {
      ({ days, price } = calcPrice(customInput.value));
      customPriceEl.textContent = `${price} บาท`;
    } else {
      ({ days, price } = calcPrice(selected));
    }
    totalEl.textContent = `${price} บาท / ${days} วัน`;
  }

  function updateCustomPrice() {
    const { price } = calcPrice(customInput.value);
    customPriceEl.textContent = `${price} บาท`;
    if (container.querySelector('input[name="rental"]:checked').value === 'custom') {
      updateTotal();
    }
  }

  radios.forEach(r => r.addEventListener('change', updateTotal));
  customInput.addEventListener('input', updateCustomPrice);

  document.getElementById('rent-btn').addEventListener('click', () => {
    const selected = container.querySelector('input[name="rental"]:checked').value;
    const days = selected === 'custom' ? customInput.value : selected;
    const url = `payment.html?id=${encodeURIComponent(book.id)}&days=${encodeURIComponent(days)}&type=rent`;
    window.location.href = url;
  });
}

/* ---------- Payment page ---------- */
async function initPayment() {
  const container = document.getElementById('payment-container');
  if (!container) return;

  const type = getParam('type') || 'rent';
  const summary = document.getElementById('payment-summary');
  const qrSlot = document.getElementById('qr-slot');
  const titleEl = document.getElementById('payment-title');
  const subtitleEl = document.getElementById('payment-subtitle');
  const instructionsEl = document.getElementById('payment-instructions');

  if (type === 'membership') {
    if (!isLoggedIn()) {
      alert('กรุณาเข้าสู่ระบบก่อนสมัครสมาชิก');
      window.location.href = 'login.html';
      return;
    }
    titleEl.textContent = 'สแกนเพื่อสมัครสมาชิก';
    subtitleEl.textContent = 'ชำระค่าสมาชิกรายเดือนเพื่อเช่าหนังสือฟรี';
    summary.innerHTML = `
      <div class="summary-row">
        <span>แพ็กเกจ</span>
        <strong>สมาชิกรายเดือน Share Book</strong>
      </div>
      <div class="summary-row">
        <span>สิทธิพิเศษ</span>
        <span>เช่าหนังสือฟรีตลอดเดือน</span>
      </div>
      <div class="summary-row total">
        <span>ยอดชำระ</span>
        <span>${MEMBERSHIP_PRICE} บาท</span>
      </div>
    `;
    instructionsEl.innerHTML = `
      เปิดแอปธนาคาร → สแกน QR → ยืนยันยอด ${MEMBERSHIP_PRICE} บาท<br>
      กดปุ่ม "ยืนยันชำระเงิน" ด้านล่างเพื่อเปิดใช้สมาชิก
    `;
    qrSlot.innerHTML = renderQRImage();

    document.getElementById('confirm-btn').textContent = 'ยืนยันชำระเงิน → เปิดสมาชิก';
    document.getElementById('confirm-btn').addEventListener('click', () => {
      updateUser({ isMember: true, memberSince: new Date().toISOString() });
      window.location.href = 'index.html?welcome=1';
    });
    return;
  }

  if (type === 'member') {
    const id = getParam('id');
    const books = await loadBooks();
    const book = books.find(b => b.id === id);
    if (!book) {
      container.innerHTML = '<div class="empty-state">ไม่พบหนังสือ</div>';
      return;
    }
    titleEl.textContent = 'ยืนยันการเช่า (สมาชิก)';
    subtitleEl.textContent = 'คุณเป็นสมาชิก ไม่ต้องชำระเงินเพิ่ม';
    summary.innerHTML = `
      <div class="summary-row">
        <span>หนังสือ</span>
        <strong>${escapeHtml(book.title)}</strong>
      </div>
      <div class="summary-row">
        <span>ผู้แต่ง</span>
        <span>${escapeHtml(book.author)}</span>
      </div>
      <div class="summary-row total">
        <span>ยอดชำระ</span>
        <span style="color:#2c8a3a;">ฟรี (สมาชิก)</span>
      </div>
    `;
    qrSlot.innerHTML = `
      <div class="free-member-banner">
        <div class="free-icon">★</div>
        <div>
          <div style="font-size:1.3rem; font-weight:700;">เช่าฟรีสำหรับสมาชิก</div>
          <div style="opacity:0.85;">แสดงป้ายสมาชิกที่ร้านเพื่อรับหนังสือ</div>
        </div>
      </div>
    `;
    instructionsEl.textContent = 'แสดงป้ายสมาชิกที่ร้านเพื่อรับหนังสือเล่มนี้ได้เลย';
    document.getElementById('confirm-btn').textContent = 'ยืนยันการเช่า';
    document.getElementById('confirm-btn').addEventListener('click', () => {
      if (isBookRented(book.id)) {
        alert('ขออภัย หนังสือเล่มนี้เพิ่งถูกเช่าไป');
        window.location.href = 'index.html';
        return;
      }
      window.location.href = `success.html?id=${encodeURIComponent(book.id)}&days=7&price=0&type=member`;
    });
    return;
  }

  // Default: regular rental
  const id = getParam('id');
  const days = getParam('days') || '1';
  const books = await loadBooks();
  const book = books.find(b => b.id === id) || books[0];

  if (!book) {
    container.innerHTML = '<div class="empty-state">ไม่พบหนังสือ</div>';
    return;
  }

  const { days: actualDays, price } = calcPrice(days);

  titleEl.textContent = 'สแกนเพื่อชำระเงิน';
  subtitleEl.textContent = 'โปรดสแกน QR Code ด้านล่างเพื่อยืนยันการเช่า';

  summary.innerHTML = `
    <div class="summary-row">
      <span>หนังสือ</span>
      <strong>${escapeHtml(book.title)}</strong>
    </div>
    <div class="summary-row">
      <span>ผู้แต่ง</span>
      <span>${escapeHtml(book.author)}</span>
    </div>
    <div class="summary-row">
      <span>ระยะเวลาเช่า</span>
      <span>${actualDays} วัน</span>
    </div>
    <div class="summary-row total">
      <span>ยอดชำระ</span>
      <span>${price} บาท</span>
    </div>
  `;

  qrSlot.innerHTML = renderQRImage();
  instructionsEl.innerHTML = `
    เปิดแอปธนาคาร → เลือกสแกน QR → ตรวจสอบยอดเงิน ${price} บาท → ยืนยัน<br>
    หลังชำระเสร็จ กดปุ่ม "ยืนยันชำระเงิน" เพื่อบันทึกการเช่า
  `;

  document.getElementById('confirm-btn').textContent = 'ยืนยันชำระเงิน';
  document.getElementById('confirm-btn').addEventListener('click', () => {
    if (isBookRented(book.id)) {
      alert('ขออภัย หนังสือเล่มนี้เพิ่งถูกเช่าไป');
      window.location.href = 'index.html';
      return;
    }
    window.location.href = `success.html?id=${encodeURIComponent(book.id)}&days=${encodeURIComponent(actualDays)}&price=${encodeURIComponent(price)}&type=rent`;
  });
}

function renderQRImage() {
  return `<img class="qr-code-img" src="${encodeURI(QR_IMAGE)}" alt="QR Code สำหรับชำระเงิน"
            onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'qr-fallback',innerHTML:'⚠ ไม่พบไฟล์ qr scan.jpg<br><small>วางไฟล์ไว้ที่ root ของโปรเจกต์</small>'}));">`;
}

/* ---------- Success page ---------- */
async function initSuccess() {
  const container = document.getElementById('success-container');
  if (!container) return;

  const id = getParam('id');
  const days = parseInt(getParam('days'), 10) || 1;
  const price = parseInt(getParam('price'), 10) || 0;
  const type = getParam('type') || 'rent';

  const books = await loadBooks();
  const book = books.find(b => b.id === id);

  if (!book) {
    container.innerHTML = '<div class="empty-state">ไม่พบหนังสือ</div>';
    return;
  }

  // Record the rental (only once — guard against page refresh)
  const existing = getActiveRentalFor(book.id);
  let rental;
  if (existing) {
    rental = existing;
  } else {
    const rentedAt = new Date();
    const returnAt = new Date(rentedAt.getTime() + days * 24 * 60 * 60 * 1000);
    rental = {
      bookId: book.id,
      bookTitle: book.title,
      rentedAt: rentedAt.toISOString(),
      returnAt: returnAt.toISOString(),
      days,
      price,
      type
    };
    addRental(rental);
  }

  container.innerHTML = `
    <div class="success-check">✓</div>
    <h2 class="payment-title">${type === 'member' ? 'รับหนังสือสำเร็จ' : 'เช่าสำเร็จ'}</h2>
    <p class="payment-subtitle">${type === 'member' ? 'ขอบคุณที่ใช้บริการในฐานะสมาชิก' : 'ขอบคุณที่ใช้บริการ Share Book'}</p>

    <div class="payment-summary success-summary">
      <div class="summary-row">
        <span>หนังสือ</span>
        <strong>${escapeHtml(book.title)}</strong>
      </div>
      <div class="summary-row">
        <span>ผู้แต่ง</span>
        <span>${escapeHtml(book.author)}</span>
      </div>
      <div class="summary-row">
        <span>ระยะเวลาเช่า</span>
        <span>${rental.days} วัน</span>
      </div>
      <div class="summary-row">
        <span>วันเวลาที่เช่า</span>
        <span>${formatThaiDateTime(rental.rentedAt)}</span>
      </div>
      <div class="summary-row total return-row">
        <span>กำหนดคืน</span>
        <span>${formatThaiDateTime(rental.returnAt)}</span>
      </div>
    </div>

    <div class="success-note">
      📚 กรุณาคืนหนังสือภายในวันเวลาที่กำหนด<br>
      หนังสือเล่มนี้จะถูกล็อกในระบบจนกว่าจะถึงกำหนดคืน
    </div>

    <div class="payment-actions" style="justify-content:center;">
      <a href="index.html" class="btn btn-primary btn-large">← กลับไปหน้าหลัก</a>
    </div>
  `;
}

/* ---------- Login page ---------- */
function initLogin() {
  const form = document.getElementById('login-form');
  if (!form) return;

  if (isLoggedIn()) {
    window.location.href = 'profile.html';
    return;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = {
      firstName: form.firstName.value.trim(),
      lastName:  form.lastName.value.trim(),
      address:   form.address.value.trim(),
      phone:     form.phone.value.trim(),
      isMember:  false,
      joinedAt:  new Date().toISOString()
    };

    if (!data.firstName || !data.lastName || !data.address || !data.phone) {
      alert('กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }
    if (!/^[0-9]{9,10}$/.test(data.phone.replace(/[- ]/g, ''))) {
      alert('เบอร์โทรไม่ถูกต้อง');
      return;
    }

    setUser(data);
    window.location.href = 'index.html?welcome=1';
  });
}

/* ---------- Profile page ---------- */
function initProfile() {
  const container = document.getElementById('profile-container');
  if (!container) return;

  const u = getUser();
  if (!u) {
    window.location.href = 'login.html';
    return;
  }

  const memberBadge = u.isMember
    ? `<div class="member-banner" style="margin-bottom:1.5rem;">★ MEMBER — เช่าหนังสือฟรีตลอดการเป็นสมาชิก<br><small style="font-weight:400; opacity:0.8;">สมาชิกตั้งแต่ ${formatThaiDateTime(u.memberSince)}</small></div>`
    : '';

  const memberAction = u.isMember
    ? `<div class="benefits-box" style="margin-top:1rem;">
         <div class="benefit-row"><span>★</span> คุณเป็นสมาชิกอยู่แล้ว ขอบคุณที่ใช้บริการ</div>
       </div>`
    : `<div class="benefits-box">
         <div style="margin-bottom:0.6rem; font-weight:700; color:var(--color-wood-dark);">อยากเช่าหนังสือไม่จำกัด?</div>
         <div class="benefit-row"><span>★</span> เช่าหนังสือฟรีตลอดเดือน</div>
         <div class="benefit-row"><span>★</span> มีป้ายสมาชิกในระบบ</div>
         <div class="benefit-row"><span>★</span> เพียง 99 บาท / เดือน</div>
         <a href="payment.html?type=membership" class="btn btn-primary btn-large" style="width:100%; margin-top:0.8rem;">
           สมัครสมาชิก · ชำระ 99 บาท
         </a>
       </div>`;

  container.innerHTML = `
    <h2 class="payment-title">ข้อมูลส่วนตัว</h2>
    <p class="payment-subtitle">${u.isMember ? 'บัญชีสมาชิก Share Book' : 'บัญชีผู้ใช้ Share Book'}</p>

    ${memberBadge}

    <div class="payment-summary" style="text-align:left;">
      <div class="summary-row"><span>ชื่อ</span><strong>${escapeHtml(u.firstName)} ${escapeHtml(u.lastName)}</strong></div>
      <div class="summary-row"><span>เบอร์โทร</span><span>${escapeHtml(u.phone)}</span></div>
      <div class="summary-row" style="align-items:flex-start;"><span>ที่อยู่</span><span style="text-align:right; max-width:60%;">${escapeHtml(u.address)}</span></div>
      <div class="summary-row"><span>เข้าใช้งานครั้งแรก</span><span>${formatThaiDateTime(u.joinedAt)}</span></div>
    </div>

    ${memberAction}

    <div class="payment-actions" style="margin-top:1.5rem;">
      <a href="index.html" class="btn btn-secondary">← กลับไปหน้าหลัก</a>
      <button class="btn btn-secondary" data-action="logout">ออกจากระบบ</button>
    </div>
  `;
}

/* ---------- Admin page ---------- */
const ADMIN_PASSWORD = 'admin1234';
const ADMIN_FLAG = 'shareBookAdmin';

async function initAdmin() {
  const container = document.getElementById('admin-container');
  if (!container) return;

  const unlocked = sessionStorage.getItem(ADMIN_FLAG) === '1';

  if (!unlocked) {
    container.innerHTML = `
      <h2 class="payment-title">เข้าสู่ระบบผู้ดูแล</h2>
      <p class="payment-subtitle">กรุณาใส่รหัสผ่านผู้ดูแลระบบ</p>
      <form id="admin-login" class="register-form" style="max-width:340px; margin:1rem auto;">
        <label>
          <span>รหัสผ่าน</span>
          <input name="password" type="password" required autofocus>
        </label>
        <button type="submit" class="btn btn-primary btn-large" style="width:100%;">เข้าสู่ระบบ</button>
        <p style="text-align:center; margin-top:1rem; color:var(--color-text-muted); font-size:0.85rem;">
          (รหัสผ่านสำหรับทดสอบ: <code>admin1234</code>)
        </p>
      </form>
    `;
    document.getElementById('admin-login').addEventListener('submit', (e) => {
      e.preventDefault();
      const pw = e.target.password.value;
      if (pw === ADMIN_PASSWORD) {
        sessionStorage.setItem(ADMIN_FLAG, '1');
        initAdmin();
      } else {
        alert('รหัสผ่านไม่ถูกต้อง');
      }
    });
    return;
  }

  const books = await loadBooks();
  const rentals = pruneExpiredRentals();
  const u = getUser();

  const rentalsHtml = rentals.length === 0
    ? '<div class="empty-state">ไม่มีหนังสือที่ถูกเช่าอยู่</div>'
    : rentals.map(r => {
        const book = books.find(b => b.id === r.bookId);
        const title = book ? book.title : r.bookTitle || r.bookId;
        return `
          <div class="admin-rental-card">
            <div class="admin-rental-info">
              <div class="admin-rental-title">${escapeHtml(title)}</div>
              <div class="admin-rental-meta">
                เช่า: ${formatThaiDateTime(r.rentedAt)}<br>
                คืน: <strong>${formatThaiDateTime(r.returnAt)}</strong>
                ${r.type === 'member' ? ' · <span class="free-tag">สมาชิก</span>' : ` · ${r.price} บาท`}
              </div>
            </div>
            <button class="btn btn-primary" data-reset-book="${escapeHtml(r.bookId)}">รีเซตคืน</button>
          </div>
        `;
      }).join('');

  container.innerHTML = `
    <h2 class="payment-title">แผงควบคุมผู้ดูแล</h2>
    <p class="payment-subtitle">จัดการสถานะการเช่าหนังสือ</p>

    <div class="admin-stats">
      <div class="stat-card"><div class="stat-num">${rentals.length}</div><div class="stat-label">หนังสือถูกเช่าอยู่</div></div>
      <div class="stat-card"><div class="stat-num">${books.length}</div><div class="stat-label">หนังสือทั้งหมด</div></div>
      <div class="stat-card"><div class="stat-num">${u ? (u.isMember ? '1' : '0') : '0'}</div><div class="stat-label">สมาชิก (ในเครื่องนี้)</div></div>
    </div>

    <h3 class="rental-heading" style="margin-top:2rem;">รายการหนังสือที่ถูกเช่าอยู่</h3>
    <div class="admin-rental-list">${rentalsHtml}</div>

    <div class="payment-actions" style="margin-top:2rem;">
      <a href="index.html" class="btn btn-secondary">← กลับไปหน้าหลัก</a>
      <button class="btn btn-secondary" data-action="admin-logout">ออกจากระบบผู้ดูแล</button>
      ${rentals.length > 0 ? '<button class="btn btn-primary" data-reset-all>รีเซตทั้งหมด</button>' : ''}
    </div>
  `;

  container.querySelectorAll('[data-reset-book]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-reset-book');
      if (!confirm('ยืนยันการรีเซตหนังสือเล่มนี้?')) return;
      const remaining = getAllRentals().filter(r => r.bookId !== id);
      localStorage.setItem(RENTALS_KEY, JSON.stringify(remaining));
      initAdmin();
    });
  });

  container.querySelector('[data-reset-all]')?.addEventListener('click', () => {
    if (!confirm('ยืนยันการรีเซตหนังสือที่ถูกเช่าทั้งหมด?')) return;
    localStorage.setItem(RENTALS_KEY, '[]');
    initAdmin();
  });

  container.querySelector('[data-action="admin-logout"]')?.addEventListener('click', () => {
    sessionStorage.removeItem(ADMIN_FLAG);
    initAdmin();
  });
}

/* ---------- Welcome message ---------- */
function showWelcomeIfNeeded() {
  if (getParam('welcome') === '1' && isLoggedIn()) {
    const u = getUser();
    const isMem = isMember();
    const banner = document.createElement('div');
    banner.className = 'welcome-banner';
    banner.innerHTML = `
      <div class="welcome-content">
        <span class="welcome-star">${isMem ? '★' : '👋'}</span>
        <div>
          <div class="welcome-title">ยินดีต้อนรับ ${escapeHtml(u.firstName)}!</div>
          <div class="welcome-sub">${isMem
            ? 'สมัครสมาชิกสำเร็จ · เช่าหนังสือฟรีตลอดการเป็นสมาชิก'
            : 'เข้าสู่ระบบสำเร็จ · กดที่ชื่อด้านบนเพื่อดูโปรไฟล์'}</div>
        </div>
        <button class="welcome-close" data-welcome-close>×</button>
      </div>
    `;
    document.body.appendChild(banner);
    setTimeout(() => banner.classList.add('show'), 50);

    banner.addEventListener('click', (e) => {
      if (e.target.matches('[data-welcome-close]')) banner.remove();
    });
    setTimeout(() => banner.classList.remove('show'), 6000);
  }
}

/* ---------- Auto-init ---------- */
document.addEventListener('DOMContentLoaded', () => {
  pruneExpiredRentals();
  renderMemberHeader();
  initHome();
  initBookDetail();
  initPayment();
  initSuccess();
  initLogin();
  initProfile();
  initAdmin();
  showWelcomeIfNeeded();
});
