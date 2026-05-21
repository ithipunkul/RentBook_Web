# Share Book — Book Rental Web App

## Project Overview
A web application for a physical book rental shop called **Share Book**. Customers browse books online, select a book to rent, and complete payment via QR code scan.

## Owner Context
- The owner runs a physical book rental shop and is expanding to an online rental channel.
- Target users: walk-in and online customers who want to rent books conveniently.

## Rental Flow (3 steps)
1. **Homepage** — Shop name "Share Book" centered at top; search bar top-left; grid of sample books with clickable cards.
2. **Book Detail / Rent Page** — Book info displayed; "Rent" button triggers rental confirmation.
3. **Payment Page** — QR code shown for payment; rental is complete once scanned.

## Design Guidelines
- Theme: warm wood-toned bookshop atmosphere (browns, tans, creams, dark wood accents).
- Cozy, inviting aesthetic that feels like a real independent bookshop.
- Typography: serif or slab-serif for headings; readable body font.
- Responsive layout (desktop-first, mobile-friendly).

## Tech Stack (to be decided per phase)
- Frontend: HTML/CSS/JavaScript (vanilla or framework TBD)
- No backend required for MVP — static site with mock data is acceptable first.
- Payment: static QR code image for MVP; real payment gateway can be added later.

## Project Phases
| Phase | Goal |
|-------|------|
| 1 | CLAUDE.md + SKILLS.md setup |
| 2 | Homepage layout & design |
| 3 | Book detail / rent page |
| 4 | QR code payment page |
| 5 | Search / filter functionality |
| 6 | Backend / database integration (if needed) |

## File Structure (planned)
```
RentBook_Web/
├── index.html          # Homepage
├── book.html           # Book detail / rent page
├── payment.html        # QR code payment page
├── css/
│   └── style.css
├── js/
│   └── main.js
├── assets/
│   ├── images/         # Book covers, QR code
│   └── icons/
├── data/
│   └── books.json      # Mock book data
├── skills/
│   └── SKILLS.md
└── CLAUDE.md
```

## Conventions
- Use semantic HTML5 elements (`<header>`, `<main>`, `<section>`, `<article>`, `<nav>`).
- CSS custom properties (variables) for all colors and fonts so the theme is easy to change.
- No inline styles; all styling via CSS classes.
- JavaScript: vanilla ES6+, no build step for MVP.
- Keep mock data in `data/books.json` so it's easy to swap for a real API later.
