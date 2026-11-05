# Temperature Converter

**Oasis Infobyte SIP · Web Development & Designing · Level 1 · Task 3**

An interactive web tool that converts a temperature between **Celsius, Fahrenheit and Kelvin**, with live input validation and absolute-zero checks. Built with **HTML5, CSS3 and vanilla JavaScript** (no libraries).

## Run it
Open `index.html` in a browser. No build step or server needed.

## Files
```
index.html   – form, unit selector, result area
style.css    – layout, glass UI, animations, responsive rules
script.js    – validation, conversion, result display
assets/      – add screenshots here
```

## Checklist
| Requirement | Implementation |
|---|---|
| Numeric input that rejects non-numbers | Text input with `inputmode="decimal"`; a regex check shows an inline error message as you type |
| Unit selector for the input unit | Three radio buttons: Celsius, Fahrenheit, Kelvin |
| All output units shown at once | Result area shows °C, °F and K together; the source unit is highlighted |
| Convert button | `Convert` submits the form (Enter also works) |
| Result area with correct unit labels | Three result cards with °C / °F / K labels, rounded to 2 decimals |
| Absolute-zero message | Checked per unit: below −273.15 °C, −459.67 °F or 0 K shows a friendly error |
| Clean, centred, labelled UI | Centred card, visible labels, keyboard-friendly, responsive |

## Formulas
```
F = C × 9/5 + 32        C = (F − 32) × 5/9
K = C + 273.15          C = K − 273.15
```
Every input is converted to Celsius first, then to the other two units.

## Edge cases handled
- Empty input, letters, symbols and text like `12abc` give an error
- Accepts the typographic minus (−) and a decimal comma
- Absolute-zero limit uses a small tolerance to avoid floating-point false errors (e.g. −459.67 °F is valid)
- Very large numbers are rejected with a clear message
- Changing the unit re-validates the current value, so −300 °C is flagged and −300 K is not

## Extras
Quick-example chips (freezing, body temperature, boiling), a thermometer that fills and changes colour, a short description of the temperature, animated number changes, and reduced-motion support.

## Test cases
| Input | Result |
|---|---|
| 0 °C | 32 °F, 273.15 K |
| 100 °C | 212 °F, 373.15 K |
| 98.6 °F | 37 °C, 310.15 K |
| −459.67 °F | −273.15 °C, 0 K |
| −274 °C | Error: below absolute zero |
| abc | Error: numbers only |

## Submit (OIBSIP)
Copy this folder to `OIBSIP/WebDev-L1-TemperatureConverter/`, add screenshots, record the demo (2-second title card first: full name, track, task title), post on LinkedIn with `#oasisinfobyte`, comment on two peers' videos, and submit the repo link.
