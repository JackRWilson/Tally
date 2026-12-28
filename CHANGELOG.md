# Changelog

Tally's version is shown in the bottom bar (`APP_VERSION` in `assets/app.js`).
New features bump the middle number; fixes and styling bump the last.

## 1.46.0
- Tally opens with today's box in view, as close to the middle of the window as it can be, instead of at the top of the month

## 1.45.4
- The bar above your notes is just the rounded bar: the box behind it, whose edges showed around it, is gone

## 1.45.3
- The bar above your notes (the folder's name, sorting, layout and search) is a rounded bar with room around its text, instead of ending abruptly at its edges

## 1.45.2
- On phones, a note's top bar (Done and its tags) stays on screen while you type, instead of now and then sliding up out of sight
- The little buddy glides back down onto its bar when the keyboard closes, instead of waiting a moment and then jumping

## 1.45.1
- Tally is open source under the MIT license (see LICENSE)

## 1.45.0
- Notes take photos and videos: from the note's menu on the desktop, the camera button on phones. They're kept on the device and in your account, so they show everywhere
- Weeks can start on Monday, following the dashboard's setting
- The little buddy keeps to its bar, and walks back onto it if it ends up beside it

## 1.44.1
Fixed:
- The settings button uses the same gear icon as Orbit, Tempo and Plateful

## 1.44.0
For the Life Dashboard, which runs Tally in one of its tabs. On its own, Tally works as before.
- The little buddy treats the dashboard's sidebar as a wall: it bounces off it instead of sliding behind it
- Theme and settings can be chosen in the dashboard, once for every app

## 1.43.1
Fixed:
- Two Tally tabs open at once no longer undo each other's changes. Each tab takes in what the other saved
- A damaged backup file can't stop Tally from opening. What can be read is kept and the rest is repaired
- Folders moved into each other on two devices no longer freeze the notes. A folder whose parent was deleted shows up at the top again
- The last words typed in a note are saved when the tab is closed right after
- Signing out sends your last changes to your account first, also from the settings window

Security:
- A sign-in can only be finished in the browser that started it, so a link from someone else can't sign you in to their account
- Signing out offers to remove your tasks and notes from that device, for shared computers
- Pages only run Tally's own files and only send data to this site and the account server
- The PC helper only serves the app's own files, only takes changes from its own address, and other websites can't load anything from it. Restart the helper to get this

## 1.43.0
- Switching from the notes back to the calendar returns to where you were scrolled, instead of the top
- The little buddy gets its night cap out and puts it on before it falls asleep. When you come back it takes the cap off, and the cap fades away. It only wears it to sleep now, not all night
- New thing it does while you're away: a stretching routine

## 1.42.1
What the little buddy does while you're away:
- It keeps a beanbag up with its feet, instead of a soccer ball on its head
- It chases the butterfly up and down the bar and swings the net at it, until it gets it (briefly)
- The workout is jumping jacks, a run on a treadmill and a barbell it actually holds on to. It no longer tires itself out
- The igloo has no missing blocks

## 1.42.0
The little buddy:
- Three new special acts for every month, 36 in all: the snowman loses its head, the pumpkin meets a spider, the turkey plays dead, the firework counts down badly
- While you're away it doesn't only sleep. After a minute or two it may read, fish, stargaze, work out, have a picnic, juggle a ball or chase a butterfly, or do something of its month's own, like building an igloo or digging itself in. Come back and it drops everything
- Small moments now and then: it trips and checks if anyone saw, gets blown backward, inspects an ant, dances, overstretches, checks its watch, and jumps when the cursor whizzes over it
- Bigger acts are rarer, and an act rests for a while before it can come back

## 1.41.1
- Alt+` switches between the calendar and notes while typing. Ctrl+` is taken by Opera, for its own tabs

Quick Sticky (Ctrl+Alt+N):
- Save and Discard work again after signing in. Signing in happens in a window of its own now, so this one can still close itself
- It shows which account you're signed in as, with a Sign out button, and you can sign back in (with the same account or another) in the same window
- Bullets ("- ") and checkboxes ("[] ") format themselves, as in Tally's notes. Click a box to tick it

## 1.41.0
- Press ` (the key above Tab) to switch between the calendar and notes. Ctrl+` does it even while typing
- The account (sign in, sign out) is in the Notes settings too

Notes:
- Align text: left, center or right for the selected lines, and top, middle or bottom for the whole note. In a table, both work on the cell, or on every cell you drag across
- The table buttons are icons now, and pop up at the table when you click anywhere in it
- Fixed: the table buttons could stay greyed out after cutting, or when clicking an empty cell or near a cell's border

Quick Sticky (Ctrl+Alt+N):
- The window signs in for itself, so stickies reach your account even when it opens in another browser than the one you use Tally in. Until then it says so, and keeps them
- Save is at the bottom right, Discard at the bottom left

## 1.40.0
Tables in notes:
- A second row of buttons appears when a note has a table: add a row above or below, add a column left or right, delete rows, columns or the whole table
- Drag across cells to pick several, then color, highlight, format, copy or clear them all at once. With the cursor in one cell, Highlight colors that cell
- A new table no longer has its first row highlighted. The Header button turns that on

Fixes:
- Quick Sticky (Ctrl+Alt+N) saves to your account again. It was still saving to the old copy on the PC. Run tools/quick-sticky-shortcut.ps1 again to update the hotkey
- Keyboard shortcuts window: every one-line row is the same height, with keys and text centered

## 1.39.0
Formatting in full notes, with a row of buttons over the open note:
- Bold, italic, underline and strikethrough (Ctrl+B, Ctrl+I, Ctrl+U, Ctrl+Shift+X)
- Text sizes, text colors and highlights, readable in light and dark
- Tables: pick the size, then add or delete rows and columns, switch the header row, and drag any line to resize. Tab moves between cells and adds a row at the end
- Buttons for bullets and checklists, and one that clears formatting
- Pasting from Word, Google Docs, Excel or a web page keeps its formatting and tables. Ctrl+Shift+V pastes plain
- Formatting shows on the note's card and on the phone, and goes along in the Markdown download

## 1.38.7
- Keyboard shortcuts with more than one key combination (like Redo) list them one under the other, clear of the text beside them

## 1.38.6
- Auto time works without the "m": "Dentist 10a", "Dinner 6:30 p", "Gym 2-4p". Words that only start with a or p are left alone ("10 people", "5 animals"), and so are "Room 4a" and "2 a day"

## 1.38.5
Notes:
- A long note's title is no longer cut off on its card in the Dynamic layout
- Choosing a layout while a note is open goes back to the list in that layout
- Clicking outside an open note closes it, like Back and Esc
- Long notes and stickies scroll, and keep the line you're typing in view. Finding a word scrolls to it too

Little buddy:
- July's fuse is on the other side, so it no longer looks like the sticky note is on fire

## 1.38.4
More fixes and some crashes for the little buddy:
- Tricks that cross the bar can end in a crash: it hits the wall or the floor at full speed, spins, and lies there dizzy, with the same physics as throwing it. Surfing (the wave carries on without it), skating, skiing, the kite, the boat, the bee, the broomstick and sledding
- The lightning bolt blows it sky high, and the jack-in-the-box knocks it flying
- After crossing the bar it wanders off to a different spot each time, not always the same one
- The March jig no longer jumps sideways at the start and end
- The thundercloud stops while it throws a bolt, so the bolt isn't left hanging
- The May flower has a stem, so it isn't a floating head when its petals are off

## 1.38.3
Polish for the little buddy's monthly tricks:
- New for January: hat on, goggles down, and it skis the length of the bar with skis and poles, bumps, flags and a backflip
- Tricks use the whole bar, and some the whole screen. It starts where it's standing and heads for the far end: skating, the kite, the boat, the thundercloud, the bee, surfing, the leak, the parade, the seagull, the cutlery and sledding
- The broomstick does a lap of the whole screen before it crashes. The rainbow spans the bar, and it climbs over it into the pot of gold
- It keeps its proportions when it grows or shrinks (the flower, the turkey, the beach ball, the snowman)
- No more speech in the tricks, except HO HO HO and the EAT MORE PIZZA sign
- On a phone it walks to the nearer end first, so there's room to cross

## 1.38.2
The little buddy has 36 new tricks, three for every month on top of what it already did:
- January: a snowball that comes back down, ice skating, melting in the sun
- February: playing Cupid, one very big heartbeat, fainting over a love letter
- March: a rainbow with a pot of gold, a jig, a kite that flies it
- April: an umbrella, a paper boat, its own thundercloud
- May: a bee chase, watering itself, loves me / loves me not
- June: surfing, springing a leak, a sandcastle and the tide
- July: a sparkler, flipping burgers, a one-firework parade
- August: brain freeze, extra sprinkles, a seagull after its cherry
- September: studying, a leaf pile, a field goal
- October: a ghost, a broomstick ride, trick or treat
- November: a disguise, too much pie, chased by the cutlery
- December: Santa, a jack-in-the-box, sledding
- It does its monthly tricks a bit more often, and never the same one twice in a row

## 1.38.1
- Removed email and password sign-in (and its emailed code) from 1.37.0 and 1.38.0. Sign-in is Google only again, as in 1.36.4

## 1.38.0
- Two-step sign-in for email accounts: after the password, Tally emails a sign-in code and you type it in to finish (**Send a new code** and **Use a different account** are there too). Until the code is entered the account doesn't sync, and the database refuses a password-only sign-in. Google sign-ins skip this; Google has its own two-step
- If you close Tally halfway, it asks for the code again next time

## 1.37.0
- Sign in with an email and password as well as Google. The sign-in window (and the phone's sign-in sheet) has **Continue with Google**, then email and password boxes with **Sign in** and **Create account**. Settings > Sign in opens the same window
- Clear messages for a wrong password, an email that already has an account, or one that still needs confirming

## 1.36.4
Phone fixes:
- Tasks have a Description box when you edit them (same descriptions as on the PC). Tasks with one show three small bars next to their tag
- Writing a sticky: the editor now fits above the keyboard, so you can see what you type and the tag, star and delete buttons stay in view. Bigger text in stickies

## 1.36.3
- Periods at the end of each line in the tour and the "i" bubbles, so separate sentences read as separate

## 1.36.2
- Tour cards and "i" bubbles: short lines with a little space between them instead of bullets; real bullets only for lists of options (Holidays, Show notes as)

## 1.36.1
- Shorter tour: a line or a few bullets per step
- Shorter Settings labels (e.g. "Continuous scroll", "Rows per day", "Little buddy", "Month colors"), with the details moved into the "i" bubbles as short bullets. Same for Notes settings and the phone's Settings

## 1.36.0
- A quick tour the first time someone uses Tally (after signing in, or choosing to go without an account). It dims the page and lights up one thing at a time: adding and checking off tasks, views, moving around, Notes, Settings, shortcuts and the save/sync/backup icons on the PC; adding, swiping, the week, the date picker, Notes and the gear on the phone. Next, Back, Skip, or the arrow keys and Esc
- Take it again from Settings (Help > Take the tour on the PC, Take the tour on the phone). The PC's Settings also got a Keyboard shortcuts button
- README rewritten around using Tally from its link; hosting your own copy and the local Windows helper are now optional sections

## 1.35.0
Phone app:
- A settings gear in the top right replaces the Sign in / Synced button. It shows a small dot when something isn't synced right (red when sync fails, amber when offline). Settings has the account (sign in, sign out, sync status, Sync now), a Theme for this phone (System, Light or Dark), a switch for the little buddy, and Add to Home Screen
- Tap the date at the top to jump to any day: a month calendar with dots on days that have tasks left, arrows or a swipe to change month, and a Today button
- Swipe a task left for **Tomorrow** (or **Next day**) and **Delete**; repeating tasks get **Skip**. Both can be undone from the message
- Pull down on the list to sync right away (or to sign in, when not signed in)
- The little buddy from the PC now lives on the empty screens (no tasks for the day, no notes), standing on the add bar. Tap empty space and it walks over, tap it to make it hop, or pick it up, swing it and toss it. It keeps its night cap, coffee and sticky note like on the PC and follows the Buddy setting

## 1.34.2
- Phone: tap above the sign-in or Add to Home Screen sheet to close it, like the task sheet

## 1.34.1
- The phone page, opened in the browser, first suggests adding Tally to the Home Screen with steps for iPhone (Share > Add to Home Screen) and Android (an Install button when Chrome offers one), then sign-in happens inside the Home Screen app. "Use in browser" skips it for good
- Shorter sign-in text
- Fixed phone messages ending in "null" (like "Signed out null")
- A daily GitHub Action makes one tiny database call so the free Supabase project never pauses from lack of use, even if nobody opens Tally for a while. It re-enables itself on every run, so GitHub's 60-days-without-commits rule doesn't switch it off

## 1.34.0
- Sign in with Google to sync your tasks and notes across every device you use, PC and phone, through Supabase. No PC or helper needs to be running, and nothing to install
- The sign-in is remembered on each device until you sign out. First visit offers it once ("Use without an account" keeps everything in the browser, as before); Settings > Account has Sign in and Sign out
- First sign-in merges the device's tasks into the account, so existing tasks move up. If someone else signs in on the same device later, it switches to their tasks; the first person's stay safe in their account
- Each person can only read and write their own tasks (row level security in Supabase)
- Phones opening the PC page go to the phone page (add `?desktop` to the address to stay). The phone page has its own sign-in sheet, and the sync button shows Synced, Offline or Not synced
- The PC helper and Tailscale phone sync still work when you're not signed in

## 1.33.0
- Works as a website (e.g. GitHub Pages) for other people: when opened from a web address instead of the helper or a file, there's no "plain file" banner or "helper isn't running" warning
- Automatic backups on the website (Chrome and Edge): choose a backup folder once and Tally saves tally-backup-YYYY-MM-DD.json there every day and a few seconds after each change, keeping the last 30 days, just like the helper does. The folder is remembered between visits; if the browser asks again, a banner says backups are paused with an Allow button. Change or stop it in Backups
- First visit on the website suggests choosing a folder (dismissable). Other browsers get Download a copy and Restore from file
- The site's front page (index.html) opens Tally, so the plain Pages address works
- Buddy keeps its night cap and its morning coffee on the Notes page: it holds the sticky note in one hand and the coffee in the other (and sips from it) instead of swapping them out

## 1.32.0
- Week view is now the roomy, readable one: bigger text and rows, and each task's description shown in full underneath it (up to 6 lines) instead of the small notes mark. The month view stays compact
- The week still fits on one screen: when descriptions make days taller, empty rows are trimmed evenly
- Find (Ctrl+F) highlights a match inside a shown description

## 1.31.0
- Holidays are decorated: the holiday's name and a small icon on the date bar, and a border in its colors. Christmas, Christmas Eve, New Year's Eve and Day, Valentine's Day, St. Patrick's Day, Easter, Independence Day, Halloween and Thanksgiving
- Two styles, picked in Settings > Holidays:
  - Subtle (default): the day's outline drawn thin in the holiday's colors, like green with the odd red berry on Christmas, tiny colored lights on Christmas Eve, red and blue on Independence Day
  - Festive: a full garland in the gap around the day, like holly with red bows on Christmas, bunting on Independence Day, pumpkins and bats on Halloween
- Borders are drawn behind the day, so they never cover a task. Works in month (and continuous) and week views, light and dark. "Off" turns it all off

## 1.30.1
- Backups: after the computer wakes up, a failed backup is retried within seconds (5, 15, 30s) instead of showing "helper not running" straight away; it only turns red if it keeps failing
- Backups: fixed "Backing up…." having an extra period on hover

## 1.30.0
- Quick Sticky from anywhere on the PC: a hotkey (Ctrl+Alt+N by default) opens a small window; Ctrl+Enter, Esc or closing it saves the sticky to Notes > Unfiled, and an open Tally tab picks it up within seconds. Set it up with `tools/quick-sticky-shortcut.ps1`
- Buddy: the night cap fits each character properly (sized to its head; the snowman's top hat and the tree's star come off for it)

## 1.29.2
- Buddy stays in front of the calendar while it slides from month to month (it was half hidden behind the tasks)
- September's maple leaf is broader, with big lower lobes

## 1.29.1
- Buddy: September is a (slightly plump) maple leaf now; August's ice cream is vanilla; July's firework has its fuse at the bottom; June's beach ball is red, yellow and blue
- Calmer: it mostly sits (25–55 seconds at a time) and does something only every so often; waves much less (when your cursor comes by, only now and then)
- Wanders farther, anywhere along the bar, instead of staying near home on the right
- No more landing on calendar tasks: it always comes back down to the bar

## 1.29.0
- Buddy sits on the bar by default, leaning on one arm, and keeps itself busy with little routines strung together: strolls along the bar with stops, waves (also when your cursor comes by), scratches its head, stretches, looks around, turns to look up at the tasks, swings its legs, then sits somewhere new or heads home
- A special for every month: January's snowman sneezes its hat off, February's heart floats little hearts, March's clover twirls in a sparkle of luck, April's raindrop splashes in a puddle, May's flower gets a butterfly visitor, June's beach ball puts on sunglasses, July's firework lights its fuse (and pats it out, or takes off, crashes into the wall and explodes), August's ice cream drips, September's leaf gets blown away by a gust, October's pumpkin glows (all night, too), November's turkey fans its tail and gobbles, December's tree twinkles
- Time of day: coffee in the morning on weekdays (with sips and steam), a night cap on weekend mornings and at night, yawns, and it dozes off (z z z) when you've been away a while, waking with a start when you come back
- Cheers with confetti when you check off the last of today's tasks
- Holds a sticky note on the Notes page and scribbles on it
- Drop it onto a task in the calendar and it sits there for a bit before hopping down
- New characters: four-leaf clover (March), beach ball (June), firework (July), oak leaf (September), turkey (November)
- Easier to grab (bigger hit area) and smoother to drag
- Settings: "Show the little buddy" turns it off

## 1.28.0
- A little buddy stands on the bottom bar above the version number, a different one each month (snowman, heart, shamrock, raindrop, flower, sun, watermelon, ice cream, apple, pumpkin, acorn, Christmas tree)
- Click it to make it hop; grab it and it dangles from where you hold it (spin it and it swings out); throw it and it flies, bounces, flails its arms, gets back up and walks home

## 1.27.1
- Bottom bar: Saved, Synced and Backed up are now small icons (save, two circling arrows, backup box); hover one to see when it last happened

## 1.27.0
- iPhone app (`mobile.html`, add it to the Home Screen): check off and add tasks, swipe between days, edit or skip a task, and jot quick stickies
- Sync between the PC and the phone through the helper (reached over Tailscale); changes made on both sides are merged piece by piece, and the bottom bar shows when it last synced
- Works offline on the phone and catches up when the PC is reachable again

## 1.26.4
- Quick Sticky: star it and pick its tag (Normal to start) right in the box

## 1.26.3
- Recently Deleted: Delete forever and Empty (with a trash can) are proper buttons; when it was deleted sits on the left and the days left are centred over Restore

## 1.26.2
- "All Notes" and "Recently Deleted" are capitalized
- Recently Deleted cards: days left on the right, Delete forever at the bottom left, Restore at the bottom right

## 1.26.1
- Fixed: opening Settings no longer shows the first ⓘ tip by itself

## 1.26.0
- Recently deleted (bottom of the folder list): deleted notes and folders are kept for 30 days and can be restored or deleted forever; dropping a note on it deletes it
- Checklists: "[] " starts a ☐ item, click the box to tick it (done items are struck through); Enter, Tab and Backspace work like bullets
- Quick sticky: press Q on the calendar to jot something down; it's saved to Unfiled when the box closes (Discard throws it away)
- Links in notes are underlined and open with Ctrl+click; "# " lines show as headings
- Each note's ⋯ menu: star, its own color (over the folder's), download as Markdown, delete
- Custom order: drag a note onto another to put it there (the sort switches to Custom order)
- Download a folder from its ⋯ menu, or all notes from Notes settings, as Markdown

## 1.25.0
- Star a note or sticky with the ☆ in its top-right corner: starred notes stay at the top of every list (whatever the sort), and all of them are listed under Starred, below All notes
- Drop a note on Starred to star it; new notes made there start starred

## 1.24.0
- Unfiled, under All notes: every note and sticky that isn't in a folder (drop a note there to take it out of its folder; new notes made there stay unfiled)
- Sort button (⇅) next to the layout switch, on All notes, Unfiled, folders and search: newest, oldest, recently edited, title A–Z, longest, shortest or by tag; plus show only one tag. Remembered between visits
- Notes take the calendar's tags: every note and sticky starts as Normal (existing ones too); click the dot in a note's bottom-right corner to change it (a split note keeps its tag)

## 1.23.0
- Notes have their own settings window (the gear on the Notes page): Autocorrect, Capitalize first word, Automatic bullets (all on by default) and the layout
- Autocorrect fixes common slips as you type ("teh", "dont", "alot", lone "i"…), keeping how you capitalized the word
- Capitalize first word: each line and each sentence starts with a capital (words like "iPhone" are left alone)
- Bullets: "- " starts one, Enter continues the list, Enter on an empty bullet steps out (sub-bullet → bullet → plain text), Tab / Shift+Tab indent and outdent, Backspace after a bullet removes it, Shift+Enter is a plain new line
- Ctrl+Shift+− splits a sticky or full note at the cursor into two notes (one undo step to put it back)
- Every automatic change can be undone with Ctrl+Z while typing

## 1.22.0
- Notes layout choice next to the search: Sections (as before) or Dynamic
- Dynamic packs stickies and full notes together on one board, newest first: every card is as tall as its writing, full notes take two columns and show their text at close to full size, and everything re-packs as notes grow
- Click a full note to open it big and edit; the layout you pick is remembered

## 1.21.0
- Two kinds of notes: + Note (N) makes a full note that opens as a whole page (first line is its title), + Sticky (S) makes a quick sticky card
- + Note and + Sticky sit above the folders; the folder panel runs to the bottom of the screen and scrolls when it's long
- Keyboard shortcuts window has a Calendar tab and a Notes tab (opens on the page you're on); the Notes tab lists making notes, search, folders, undo and mouse
- Calendar and Notes switch is now two icons, named on hover; switching slides like changing months
- Fixed: the top bar no longer shifts on the notes page, and the bottom bar's save, backup and version stay on the right

## 1.20.0
- Notes: a page of its own (Calendar | Notes switch at the top) for quick plain-text sticky notes
- Folders on the left: nest folders inside folders, rename (double-click or ⋯ menu), pick a color (subfolders without one take their parent's), delete with undo
- Drag a note by its bottom edge onto a folder to move it; drag a folder onto another to nest it (or onto All notes to bring it to the top)
- Notes save as you type; leaving a note makes it one undo step, and an empty note disappears
- Ctrl+F on the notes page searches every note (match case, whole word, Enter / Shift+Enter through matches); the calendar's Ctrl+F still searches only tasks
- Notes are part of the saved data, so they're in the daily backups

## 1.19.2
- Typing while a box is highlighted with the arrow keys writes straight into it: an empty row starts a new task, a task's wording is replaced (Esc cancels)
- Enter after writing or editing a task saves it and highlights the row below instead of opening it: keep typing to fill it in, or move away with the arrow keys

## 1.19.1
- The Scheduled panel is always the same height, so scrolling up shows several past appointments even when little is coming up

## 1.19.0
- Find (Ctrl+F): search task wording and descriptions in this month, this year or everything; match count, next / previous (Enter, Shift+Enter, F3), match case and whole word
- Find and replace (Ctrl+H): Replace (and go to the next) or Replace all, with one-step undo
- Moving around while searching (Today, arrows, picker) searches where you land
- Time auto-detect: "Dentist 1pm" becomes "Dentist" at 1:00pm; handles 1:00 pm, p.m., P.M, 1;00, ranges like 2-4pm, noon, 14:00 (setting, on by default)
- "Detect times in existing tasks" converts tasks you already have, after showing what it found
- Auto-capitalize the first letter of a task (setting, on by default)
- Settings: a Typing section, and explanations moved into ⓘ bubbles
- Bell: scroll up for past appointments, 5 at a time with "Show 5 earlier", as far back as your tasks go

## 1.18.0
- Year view: each day's color gets brighter with the share of its tasks done (4/6 is brighter than 1/5), not just all-or-nothing
- Year view: the scroll wheel steps to the previous / next year
- Tab on a highlighted task, or while typing one, starts a new task on the next day (Shift+Tab: the day before)
- .gitignore tidied (the school spreadsheet is listed once, with the other personal data)

## 1.17.4
- Spreadsheet importer reads semester tabs (e.g. "Fall 2024") as well as month tabs, skipping "(Online)" checklists and the "Blank Calendar" template
- The school spreadsheet is kept out of git

## 1.17.3
- Backup helper: a second copy now exits instead of quietly sharing the port on Windows (copies were piling up)
- The helper can start with Windows (Startup folder shortcut, no browser tab)

## 1.17.2
- A tab left open makes each new day's backup on its own: checked every minute, right after midnight and when the computer wakes; failed tries are retried
- "Saving…" / "✓ Saved" in the bottom bar shows when changes are saved in this browser

## 1.17.1
- Removed the old calendar app icons; the app manifest now uses the new Tally logo

## 1.17.0
- Day view: double-click a day's date bar or an empty row to see everything on it, with times, tags, full descriptions and checkboxes
- Click a task there to edit it, type to add one, step days with the arrows; the window stays the same size and scrolls when a day is full
- Delete from the day view with the trash can or the Delete key (repeating tasks are skipped for that day)
- Undo works inside open windows: the toast's Undo button and Ctrl+Z / Ctrl+Y

## 1.16.0
- New setting: continuous scroll in month view. Months stack into one long list of weeks that keeps loading as you scroll up or down
- The title, month color, logo and season follow the month you've scrolled to; days outside it are greyed out
- Arrows, Today and the month picker scroll to the month instead of switching pages
- The top bar now stays pinned on long pages

## 1.15.0
- The month's color is now the app's theme color: logo, Today, highlight, selection, bell dot, buttons and a finished progress bar all follow it
- New logo (a T with a check mark), freestanding with no box; the browser tab icon follows the month too
- Today's progress is a segmented bar, one segment per task
- "Backed up" is neutral gray; red is kept for problems only
- Removed the old blue icon files

## 1.14.0
- Scheduled bell next to Settings: lists tasks with a time, grouped Today, Tomorrow, This week, Next week, Later; it opens at the next upcoming one, with past ones greyed out above
- Blue dot on the bell (and on each item) for something today or tomorrow you haven't looked at; hovering it marks it seen
- Clicking an appointment jumps to it and highlights it
- Clicking outside any pop-up or dialog closes it

## 1.13.0
- Seasonal dark theme
- Theme switch moved to the bottom bar: ‹ icon › — arrows cycle themes, clicking the icon opens a menu of all of them
- Seasonal particles are very sparse and faint; mascot removed
- Seasonal colors are all shades of the month's color, so date bars and check-off highlights match

## 1.12.0
- Seasonal theme: the page takes on the viewed month's color, with drifting snow, petals, sparkles or leaves
- Description marker is centred on the task line

## 1.11.4
- Date bars stand out more from the first task: lighter, bold, with an edge and a small gap

## 1.11.3
- A task's time pill uses its tag's color

## 1.11.2
- Clearer lines between tasks, stronger hover, a little more space per row
- Task rows set apart from the day card; darker, VS Code-like neutrals
- No "New task" placeholder while typing

## 1.11.1
- Checked-off tasks show their tag pill in soft gray, so it doesn't clash with the month color
- Softer, less neon tag colors
- Removed the dropdown arrow next to the title

## 1.11.0
- Bottom bar shows today's progress (e.g. "Today 4/6 done") with a slim bar that turns green with a check when everything is done; click it to jump to today

## 1.10.0
- Previous/next arrows sit right beside the title
- Click the title to pick a month (or a whole year) from a small picker

## 1.9.0
- Tag colors: Relaxed green, Normal blue, Urgent red
- Tag indicator is a slim pill instead of a dot

## 1.8.1
- Alt+dragging a task onto its own day no longer duplicates it

## 1.8.0
- Select several days with Ctrl+click on a date bar or empty space, or a Ctrl+drag box started there
- Ctrl+V pastes the copied task(s) into every selected day at once (one undo step)

## 1.7.1
- Keyboard actions (Enter, Delete, Ctrl+C/X/V…) always use the highlight box, never the mouse position
- Clicking a day's date bar or empty space moves the highlight there
- Hover is a faint grey tint; a message appears if a key needs a highlight first

## 1.7.0
- Smooth animated transitions between periods and between week, month and year views
- Optional description on tasks, marked with a small ≡ on the task
- Moving the highlight scrolls a week at a time so the dates stay visible
- Select several tasks with Ctrl+click or a Ctrl+drag box, then copy, cut, delete or drag them together
- Alt+drag copies a task instead of moving it
- One highlight box while typing (was two)

## 1.6.0
- Arrow keys move a highlight between tasks and days; Enter edits, Space checks off, Esc hides it
- Ctrl+arrows jump to the first/last task of a day or the start/end of the week
- Shift+click or Shift+Enter cycles a task's tag: Urgent, Relaxed, Normal
- Delete key removes the highlighted task (repeating tasks skip that day)
- Keyboard shortcuts page (? key or the bottom bar)
- Ctrl+X cuts a task to paste elsewhere
- Click highlights a task; double-click opens its editing window
- Tags listed Urgent, Normal, Relaxed
- Top bar stays at the top while scrolling; bottom bar always on screen

## 1.5.0
- Week view (Week / Month / Year switch, W key)
- Bottom bar with undo, redo, backup status (with time) and version
- Redo (Ctrl+Y or Ctrl+Shift+Z)
- Backups get their own window, opened from the backup status
- More prominent Today button

## 1.4.0
- Copy and paste tasks (Ctrl+C / Ctrl+V, Copy button, Ctrl+drag); tags and times are kept
- Day-of-week header stays at the top while scrolling

## 1.3.0
- Load any saved backup from the app
- Gray checkboxes; softer checked-off highlight

## 1.2.1
- Neutral gray theme, full-page year view, smaller task text, rounded checkboxes

## 1.2.0
- Year view
- Tag legend removed from the top bar; green backup status; blue Relaxed tag

## 1.1.1
- Browser tab title is just "Tally"

## 1.1.0
- Renamed from To Do Calendar to Tally; app icons
- Local backup helper writes daily backups to the backups folder

## 1.0.0
- To-do calendar page: monthly grid, tags, times, repeating tasks, drag and drop, dark mode, seasonal month colors
