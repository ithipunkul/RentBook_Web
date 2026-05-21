# Skills — Share Book Project

## Available Custom Skills

### `run`
Launch the app locally for manual testing.
- Open `index.html` directly in a browser (no server needed for MVP static files).
- If a local HTTP server is needed: `npx serve .` or `python -m http.server 8080`.
- Check the browser console for JS errors after each change.

### `verify`
Confirm a feature works end-to-end in the real app.
Steps:
1. Open `index.html` in browser.
2. Click a book card → confirm navigation to `book.html?id=<id>`.
3. Click "Rent" on book page → confirm navigation to `payment.html`.
4. Verify QR code image is visible on `payment.html`.
5. Check responsive layout at 375px (mobile) and 1280px (desktop).

### `simplify`
Review changed HTML/CSS/JS for:
- Duplicated CSS rules → consolidate with shared classes or CSS variables.
- Inline styles → move to `style.css`.
- Repeated JS logic → extract to a helper function in `main.js`.
- Unused variables or dead code → remove.

### `security-review`
For this project's scope, focus on:
- No user-supplied data rendered as raw HTML (XSS risk).
- No sensitive data (API keys, real bank account info) committed to the repo.
- QR code image should be a static asset, not generated from unsanitized input.

## Design Tokens (CSS Variables)
Defined in `css/style.css` — update here to change the whole theme:
```css
--color-wood-dark:   #4a2f1a;   /* dark wood, nav/footer background */
--color-wood-mid:    #7b4f2e;   /* medium wood, card borders/accents */
--color-wood-light:  #c49a6c;   /* light wood, hover states */
--color-cream:       #f5efe6;   /* page background */
--color-parchment:   #ede0cc;   /* card backgrounds */
--color-text-dark:   #2c1a0e;   /* main body text */
--color-text-muted:  #7a5c3e;   /* secondary text */
--color-accent:      #b5451b;   /* CTA buttons (rent, search) */
--font-heading:      'Playfair Display', Georgia, serif;
--font-body:         'Lato', 'Helvetica Neue', sans-serif;
```

## Mock Book Data Schema (`data/books.json`)
```json
[
  {
    "id": "001",
    "title": "ชื่อหนังสือ",
    "author": "ชื่อผู้แต่ง",
    "genre": "นิยาย",
    "cover": "assets/images/covers/001.jpg",
    "rentalPrice": 30,
    "rentalDays": 7,
    "available": true,
    "description": "คำอธิบายหนังสือ"
  }
]
```

## Page Routing (Static, No Framework)
- `index.html` → Homepage
- `book.html?id=001` → Book detail page (JS reads URL param to load correct book)
- `payment.html?id=001` → Payment page (JS reads URL param to display book info + QR)
