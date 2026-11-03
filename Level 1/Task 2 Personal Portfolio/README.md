# Prince Maurya – Personal Portfolio

**Oasis Infobyte SIP · Web Development & Designing · Level 1 · Task 2**

A modern, animated personal portfolio built with **HTML5, CSS3 and a small amount of vanilla JavaScript** (the task allows JavaScript for enhancements). All content comes from my résumé.

## Preview
Open `index.html` in a browser. No build step or server needed.

## Files
```
index.html   – structure and content
style.css    – design tokens, layout, animations, responsive rules
script.js    – scroll and text animations (no libraries)
assets/      – add your photo and screenshots here
```

## Checklist
| Requirement | Implementation |
|---|---|
| Hero with name, role, avatar | Letter-by-letter name animation, typewriter role line, rotating gradient ring avatar (initials "PM") |
| About Me | `#about`, fades in on scroll |
| Skills grid | `#skills`: four glass cards with chips, plus an infinite tech marquee |
| 2+ project cards | `#projects`: three cards with 3D tilt and cursor spotlight |
| Contact | `#contact`: email button and LinkedIn / GitHub / LeetCode links |
| Smooth scroll | `scroll-behavior: smooth` plus active-section highlight in the nav |
| Consistent branding | Teal, violet and amber on charcoal; Space Grotesk + Inter |
| Responsive | Grid and Flexbox, hamburger menu on mobile |

## Animations
- Scroll progress bar, nav that blurs after scrolling
- Elements fade, rise and unblur as they enter view (`IntersectionObserver`, staggered delays)
- Hero name animates letter by letter; role line types and deletes
- Stat numbers count up when visible
- Drifting gradient background, floating tech badges, cursor glow (desktop only)

**Accessibility:** animations are turned off for visitors who enable "reduce motion", and all content stays visible if JavaScript is disabled.

## Personalise before submitting
1. Replace every `href="#"` in Projects and Contact with real URLs.
2. For a real photo, replace the `.avatar` div with `<img class="avatar" src="assets/profile.jpg" alt="Prince Maurya">` and add `object-fit: cover;` to `.avatar` in `style.css`.
3. Your phone number is intentionally not on the public page.

## Submit (OIBSIP)
Copy this folder to `OIBSIP/WebDev-L1-PersonalPortfolio/`, add screenshots, record the demo video (2-second title card first), post on LinkedIn with `#oasisinfobyte`, comment on two peers' videos, then submit the repo link.
