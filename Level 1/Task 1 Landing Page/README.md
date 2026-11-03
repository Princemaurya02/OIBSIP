# Kharcha – Landing Page

**Oasis Infobyte SIP · Web Development & Designing · Level 1 · Task 1**

A responsive, static landing page for **Kharcha**, a fictional expense-tracking app for students and first-time earners in India. It promotes automatic UPI/card spend tracking, smart categories, budget alerts and bill splitting.

Built with **HTML5 and CSS3 only** (no JavaScript).

## Why this topic?
Most people in India now pay through UPI many times a day, yet few know where their money goes. A landing page for a simple expense tracker is a realistic product page that shows layout, hierarchy and a clear call to action.

## Live preview
Open `index.html` in any browser. No build step or server needed.

## Project structure
```
WebDev-L1-LandingPage/
├── index.html    # Page structure and content
├── style.css     # All styling (tokens, layout, responsive rules)
├── assets/       # Place screenshots here (see below)
└── README.md
```

## Feature checklist

| Requirement | Where it is done |
|---|---|
| Fixed/sticky nav with 3+ links | `.nav` uses `position: sticky`; links: Features, How it works, Reviews |
| Hero with headline, subheadline, CTA | `.hero` with `h1`, `.sub`, and two buttons |
| 2+ content sections | Features, How it works, Reviews, plus a closing CTA |
| Footer with contact/social links | `.footer` with email, phone, Instagram, LinkedIn, X |
| Consistent colour palette | CSS variables in `:root` (violet, mint, amber, rose, ink) |
| Responsive layout (Flexbox/Grid) | Grid for cards and hero, Flexbox for nav/footer; breakpoints at 900px, 768px, 560px |
| No overlap, intentional spacing | Global reset with `box-sizing: border-box`; spacing set per component |
| Readable typography, 2+ sizes | Plus Jakarta Sans for headings, Inter for body; `clamp()` for fluid heading sizes |

## Design decisions
- **Palette:** violet is the brand colour, mint signals "on track", amber and rose mark categories.
- **Hero:** a CSS-drawn phone shows the product itself instead of a stock photo.
- **Accessibility:** semantic landmarks, visible keyboard focus, `aria-label` on the phone mockup, and text contrast checked against the white and lavender backgrounds.
- **Fonts:** loaded from Google Fonts with system-font fallbacks, so the page still looks fine offline.

## Screenshots
Add desktop and mobile screenshots to the `assets/` folder and link them here:

```
![Desktop view](assets/desktop.png)
![Mobile view](assets/mobile.png)
```

## How to submit (OIBSIP checklist)
1. Copy this folder into your `OIBSIP` repository as `OIBSIP/WebDev-L1-LandingPage/`.
2. Add screenshots to `assets/`.
3. Record a demo video that opens with a 2-second title card: your full name, track (Web Development & Designing), task title (Landing Page).
4. Post the video on LinkedIn, tag Oasis Infobyte, and use `#oasisinfobyte`.
5. Comment meaningfully on two other interns' videos.
6. Submit your repository link in the Task Submission Form.

## Testing notes
- Resize the browser to about 375px wide: the nav collapses, cards stack to one column, and nothing scrolls sideways.
- Tab through the page to confirm focus outlines appear on links and buttons.

## Author
*Your Name* · [LinkedIn](https://www.linkedin.com/) · [GitHub](https://github.com/)

---
All names, quotes and contact details are placeholders for a fictional product.
