# To-Do Web App

**Oasis Infobyte SIP · Web Development & Designing · Level 2 · Task 3**

An interactive to-do list with separate **Pending** and **Completed** lists. Built with **HTML5, CSS3 and vanilla JavaScript**. Tasks are saved in your browser, so they survive a page refresh.

## Run it
Open `index.html` in a browser. No build step or server needed.

## Files
```
index.html   – page structure
style.css    – layout, glass UI, animations, responsive rules
script.js    – state, rendering, events, localStorage
assets/      – add screenshots here
```

## Checklist
| Requirement | Implementation |
|---|---|
| Input field + "Add Task" button | Form at the top; Enter also adds. Empty or whitespace-only input shows an error |
| New tasks appear immediately in Pending | Added to state, then the lists re-render with a pop-in animation |
| "Mark Complete" toggle moves tasks | Round checkbox on each task; ticking it moves the task to Completed, unticking moves it back |
| Inline Edit | ✎ turns the text into an input; Enter or ✓ saves, Esc or ↩ cancels, empty text is rejected |
| Delete from either list | ✕ removes the task permanently, with a slide-out animation |
| Count indicators | "X pending" and "Y completed" badges above each list |
| **Bonus:** timestamps | "Added …" on every task, plus "Completed …" once finished (uses `<time>` elements) |
| **Bonus:** localStorage | Saved after every change under the key `oibsip-todo-v1`; corrupted or blocked storage is handled safely |
| Empty-state messages | Friendly text in each list when it has no tasks |

## How it works
Each task is an object: `{ id, text, createdAt, completedAt }`. A task is "completed" when `completedAt` has a value. Every action (add, toggle, edit, delete) updates the `tasks` array, saves it, and calls `render()`, which redraws both lists from that array. Having one source of truth keeps the lists from ever getting out of sync.

User text is inserted with `textContent`, not `innerHTML`, so typing something like `<script>` is shown as plain text and cannot run.

## Extras
Progress bar and summary ("2 of 5 tasks done"), "Clear all" for completed tasks, keyboard-friendly controls with labels for screen readers, and reduced-motion support.

## Test cases
| Action | Expected |
|---|---|
| Click Add with an empty box | "Please type a task first." |
| Add "Buy milk" | Appears at the top of Pending; count shows "1 pending" |
| Tick its checkbox | Moves to Completed with a "Completed …" time; "0 pending", "1 completed" |
| Edit then press Esc | Text unchanged |
| Edit to blank then Enter | Rejected; stays in edit mode |
| Delete a task | Slides out and is gone after refresh |
| Refresh the page | All tasks and timestamps are still there |
| Add `<b>hi</b>` | Displayed literally, not as bold |

## Submit (OIBSIP)
Copy this folder to `OIBSIP/WebDev-L2-TodoApp/`, add screenshots, record the demo (2-second title card first), post on LinkedIn with `#oasisinfobyte`, comment on two peers' videos, and submit the repo link.
