# Lesson decks for the iPad: always

Every deck in this repo is used on an iPad with Apple Pencil. Each new or changed deck must have both of these:

1. **Apple Pencil on every slide and every page** (tasks, cover and results):
   - the Pencil draws red ink on its own (`pointerType==='pen'`) and a red dot follows it;
   - fingers never draw;
   - a Pencil on a draggable word drags the word instead of drawing;
   - a "🗑 Стереть" button shows only while there is ink, and ink clears when the slide changes.

   For a shell of tabs and iframes, paste `ipad-kit/shell-pen.html` before `</body>`. It handles the `.pane .stg` pages, and the iframes keep their own ink.
2. **Protection against swipes and accidental touches**: paste `ipad-kit/guard.html` into every HTML document before `</body>`, including every iframe or srcdoc deck. It does the following:
   - ignores finger and palm touches while the Pencil is down and for 0.9 s after it;
   - ignores a second finger and wide (palm) contacts;
   - blocks pinch zoom, double-tap zoom, scrolling, pull-to-refresh, text selection, the long-press menu and image dragging.

   In iframes it tells the parent that the Pencil is in use (`{nikpen:1}`), so the shell blocks palm touches too.

Before you show the deck, test with Playwright:
- a touch just after the Pencil is ignored;
- a tap later works;
- mouse and drag still work;
- Pencil strokes leave ink on every task.

Safari's back swipe from the screen edge can't be blocked. Advise opening the deck full screen or from the Home screen.
