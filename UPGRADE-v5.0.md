# Star Village v5.0 — WhatsApp-style chat, real URLs, easier navigation

## What changed
**Chat (app.vue, services/chat.js, services/firebase.js, assets/chat-v5.css)**
- One screen at a time on phones (list → room), two panes on desktop. Single header, no stacked bars.
- Right-aligned own bubbles, grouped messages, day separators, "N unread messages" divider, jump-to-latest button, delivery ticks.
- Chat list: avatar, last-message preview, time, unread badge, search, All / Unread / My groups filters. Groups you have not joined appear under "Groups you can join" with a one-tap Join (no gate page).
- Edit message (owner, within 15 minutes, shows "edited"), delete message ("This message was deleted"), reply with quote, copy text. Reactions are parked.
- Group info drawer: members joined, total messages, active recently, your recent messages, who is chatting, Leave group (not the main chat), admin "Refresh group statistics".
- Home shows live chat totals; the bottom bar shows an unread badge on Chats.

**Routing**
- Hash routes: `#/chat`, `#/chat/community`, `#/admin/Members`, `#/village/Help`, `#/community/Polls`. Refresh, Back/Forward and shared links now land on the same screen (services/router.js).
- After live sign-in the app restores the URL instead of always opening Home.
- Demo mode now survives a refresh (sessionStorage flag).

**Navigation and accessibility**
- Sidebar sections are all open by default (no one-at-a-time accordion).
- Phone bottom bar: Home · Chats · Explore · Access · All. "All" opens an Everything in Star Village sheet with every feature as a tile, plus Larger text, Dark mode and Search.
- Quick actions moved to the top of Home; smaller hero on phones.
- Skip link, visible focus rings, 44px+ tap targets, larger tab labels, reduced-motion support, Larger text option.

## Free-plan (Spark) cost design
- Only the open room has a live listener (30 messages). The chat list and Home read one small `roomStats/{room}` doc per room, at most once a minute.
- Unread counts are kept on the device (localStorage), not in Firestore.
- No Storage, no Cloud Functions.

## Deploy checklist (please do these in order)
1. Review and deploy `firestore.rules` to a **staging** project first. The new rules (roomStats, message edit, leave room, reply) could not be run in the Firebase emulator here, so they are untested against real Firestore.
2. Deploy hosting as usual.
3. Sign in as an Admin, open any chat → group info → **Refresh group statistics** once. This creates `roomStats` for every room from real counts. Until then member/message totals show "—" or start from zero.
4. If an old build is cached on phones, users may need one refresh (service worker).

## Known limits
- Totals in a room header update on send and when the list reloads, not in real time for other people's messages (to protect the free read quota).
- Edit is limited to 15 minutes by the rules.
- Unread counts are per device.

## Addendum — System view, approval flow, findability
- **Admin → System view** (`#/admin/System`, also first item under Administration): 8 clickable summary tiles (residents, awaiting approval, open panic alerts, open reports, businesses, chat groups with members/messages, expired subscriptions, audit entries) and one table for Activity log (admin actions + gate scans), Residents, Requests, Reports, Panic alerts, Businesses and Chat groups. Search, status filter, date range, "Show more", CSV export (spreadsheet-formula safe). On phones rows become stacked cards.
- Live mode: tile totals use Firestore count queries (about 10 reads per refresh, throttled to once a minute). **This needed `firestore.rules` changes** (`adminCount()`): administrators may run unlimited-size count queries on members, requests, reports, audit, listings, panic alerts and room messages. Test on staging. The audit list now loads newest-first with "Load older activity".
- Gate logs now live in their own key; before, they overwrote the admin audit list in the same slot.
- **New sign-ups are logged in** and see a "your account needs to be approved" banner and a Home page with a progress tracker. Only Home is available; no data listeners are started, so no failed reads. When an admin approves them, the app upgrades to full access on its own.
- Findability: bottom bar highlight fixed (no permanent pill; "All" only lights up when open), search button on phones, bigger scrollable filter chips.

## Addendum 2 — Community reports inbox
Admin overview → "Community reports & enquiries" is now an inbox: Open / Resolved / All filters with counts, search, category badges, full message text, **who sent it** (name, house, extension, email when known), time and "x ago", Mark resolved / Reopen, and Remove reported message for chat reports. New reports also store the sender's name, house and extension (older reports are matched to residents by their account ID, so they show a name only when that resident is loaded in the directory). The System view's Reports table has a From column.

## Addendum 3 — "Someone is at the gate" (house number lookup + notify household)
Flow: guard types the house number (existing "Look up a household"), sees the approved residents, vehicle and portrait, and the visitor confirms their name. If they can't, the guard taps **Notify household** (optional visitor name and reason). Residents of that house see a banner on whatever screen they are on — **Let them in** or **Not expecting anyone**. The guard's screen updates live; after a yes the guard taps **Record entry**, which writes a gate-log entry tied to the request. Guards can cancel; requests older than 20 minutes stop showing to residents.
- New collection `gateRequests` and a new gate-log kind `HouseApproved` — **firestore.rules changed; test on staging first** (not emulator-tested).
- Cost: one small listener per signed-in resident (max 5 waiting requests) and one document listener on the guard's open request.
- Limit: with no push notifications on the free plan, the household only sees the request while the app is open (the phone also vibrates). Guards should still phone or call out for urgent cases and wait for the answer before admitting.

---

## Addendum 4 — In-app inbox (free-plan friendly)

The bell in the top bar is now an **Inbox** for every signed-in person, including people still waiting for approval (the bell also shows on phones now).

**What lands in it**
- Someone is at your gate (written to every linked resident of that house when security taps *Notify household*).
- A reply to your community report, and "your report was resolved".
- Your account / household member / vehicle request approved or declined (with the admin's reason).
- Community notices (from the existing notice board — stored once, not copied per person).

**What people see**
- Unread count on the bell, the browser tab title `(2) Star Village`, and the home-screen app badge where the device supports it.
- A toast (and short vibration) when a new message arrives while the app is open.
- Today / Yesterday / Earlier groups, All / Unread tabs, *Mark all as read*, and tapping a message opens the right page.
- Admins can type a reply on each report card (*Send reply* or *Reply & resolve*); the resident gets it in their inbox.

**Cost on the free Spark plan (about 80 users)**
- One listener per person on `inbox/{uid}/items`, latest 20 only: ~20 reads when the app opens, then 1 read per new message.
- Notices are shared, so a notice to everyone costs 0 extra writes; unread state for notices lives on the device.
- A gate alert is 1 write per resident in the house; a report reply is 1 write. Nowhere near 20,000 writes a day.

**Limits to be honest about**
- It only shows while the app is open or reopened. It is an inbox, not a push notification — a locked phone will not buzz. Push still needs the external sender (Cloudflare Worker) or Blaze.
- Only people with a linked account in the household record (`residents[].uid`) receive gate messages. Household members added without their own account have no inbox.
- Old messages are not deleted automatically; the app only ever loads the latest 20.

**Files:** `services/inbox.js` (new), `services/firebase.js` (`watchInbox`, `markInboxRead`, `replyReport`, notify + approval write inbox items), `firestore.rules` (new `inbox/{uid}/items` match; reports may carry `reply`), `app.vue`, `assets/chat-v5.css`, `tests/inbox.test.mjs`, `tests/admin-gateway.test.mjs`.

**Firestore rules are untested against the emulator — try them on a staging project first.** Check: a resident cannot read another person's inbox; a resident cannot create inbox items; security can only create `gate` items for someone whose `householdId` matches; an admin can create `report`/`approval`/`message` items; the owner can only flip `read` to true.

## Addendum 5: Village Rewards (daily wheel, prize draws, referrals, share)

**What people see**
- **Rewards → Play & win:** the single prize for the open draw, "your entries / entries in the hat / neighbours playing", your chance as a bar and a sentence, the lucky wheel (one spin a day, 1 to 5 entries), ways to earn, your referral code, top ticket holders and past winners.
- **Share:** a "Share this group" button in each chat's info drawer, "Invite neighbours" and "Share" on the Rewards page. Phones open the native share sheet; computers get WhatsApp, Facebook and copy. Links look like `https://your-app/?ref=SV-XXXXX`. A new visitor's code is remembered and prefilled on the join form.
- **Winner inbox:** the winner gets a "You won" inbox message; everyone else who entered gets "Draw result is in".
- **Admin → Draws:** open one draw (prize, details, emoji, optional close date), see who entered and their chances, confirm and draw the winner, or cancel. Only one draw can be open at a time; one prize per draw.

**How entries and odds work**
- Each entry is one ticket. The winner is a weighted random pick over all tickets, so more entries mean better odds. The winning ticket number is stored for audit.
- **Spin frequency is set by the admin** (Draws tab): every day, 2, 3, 4, 5, 7, 10, 14, 21 or 30 days, chosen when opening a draw and changeable while it is open. Spin periods count from the South African day the draw opened, so everyone gets a full first period. Changing the setting mid-draw re-bases the periods from that point of view, so some people may be able to spin again straight away. Shares stay once a day.
- Ways to earn: spin (1 to 5, averages 2, as often as the admin allows), daily share (+1), referral (+10 to the inviter once an admin approves the new member), welcome bonus (+3 to the new member).
- The day resets at midnight South African time.

**Free-plan design:** no Cloud Functions. Rewards load once per visit (no live listeners). Draw winner picking runs in the admin's browser and reads at most 500 entries.

**Things to know before going live**
1. **Firestore rules are untested.** New rules for `draws`, `draws/*/entries`, `draws/*/claims`, `referralCodes`, `referralOwners`, and the spin-period rule (`spinKey`, uses `createdAt.toMillis()` and `math.floor`) could not be run on the emulator here. Deploy to a staging project first and try: spin twice, share twice, tamper with an entry count, non-admin creating a draw.
2. **Share claims are honour-based.** The app cannot verify that someone really shared. The cap is +1 a day.
3. **The wheel result is chosen in the browser.** The rules cap it at 5 per spin and one spin per day, but a technical user could always choose 5. Real fairness needs a Cloud Function (Blaze plan).
4. **Referral rewards need an open draw at approval time.** If none is open when the admin approves, the bonus is skipped.
5. **Winner messages need linked accounts.** People who have not signed in with their own account cannot receive an inbox message.
6. The old admin-published feed (Upcoming / Our winners / Archived) is unchanged. The new draws live in a separate `draws` collection.

## Addendum 6: System view covers Rewards, and every row opens its details

**New in Admin → System view**
- Tiles: *Entries in the open draw*, *Winners drawn*, *Invite entries earned*.
- Record lists: **Prize draws** (opened, prize, status, wheel spin frequency, entries, neighbours, winner, winning ticket) and **Draw entries** (tickets, chance, and where they came from: spins, shares, referrals, welcome bonus). Both support search, status filter and CSV export like the others.
- In live mode the entries list is loaded once when System opens (up to 200 entrants of the open draw). Draw counts use the draws already loaded, so no extra reads per tile.

**Clickable rows**
Tap (or press Enter on) any row in a System table, or in the Prize draws tables, to open a details panel with all its fields, the person involved and the next action:
- Residents: full details and Open profile.
- Requests: Review request.
- Reports: read, reply, and Reply & resolve (the reply reaches the resident's inbox).
- Panic alerts: Acknowledge alert.
- Businesses: Manage business. Chat groups: Open chat or Manage group.
- Prize draws and entries: how the winner was drawn, how tickets were earned, and Go to Prize draws.
- Activity log: the details and the person who acted.
If the person is not in the loaded directory the panel says so and offers "Look up this person" (live mode).

No Firestore rules changed in this addendum.

## Addendum 7: Admin-built wheel, free spins, prize slice, and a clearer spin

**Admin → Prize draws → Lucky wheel**
- Build the wheel with 2 to 10 slices. Each slice is **No win**, **Entries** (+1 to +5), **Free spin** or **Win the prize** (give it a name, e.g. "R10 voucher"), with a "How often" weight (1 to 20). The editor shows the chance of each slice and a live preview. "Use the sample wheel" gives No win / +1 / Free spin / +3 / Lost / +2 / Free spin / R10 voucher.
- The wheel is set when you open a draw and can be changed while it is open ("Save the wheel").
- **Free spin:** the neighbour spins again straight away. Never more than 3 in a row. It costs nothing and writes nothing.
- **No win:** the spin is used and nothing is added.
- **Win the prize:** held as a *pending wheel win*. The neighbour sees "You landed R10 voucher, waiting for an administrator". The admin sees it under "Wheel wins waiting for you" and presses **Confirm winner**. That names them the winner, tells them and everyone else in their inbox, and **closes the wheel**.
- **The wheel closes** when a winner is drawn or a wheel win is confirmed, and when a draw is cancelled. It shows CLOSED and says who won.

**Why an admin confirms a prize-slice win:** the spin result is produced on the neighbour's phone, because the free plan has no server code. Rules can cap and limit it but cannot prove it was random. The confirmation step is the check; a win on a first spin by a brand-new account is worth a second look. Real fairness needs a Cloud Function (Blaze).

**Spin fixes**
- The wheel now turns immediately and the result is saved while it spins. A failed save shows the real reason and a short code, for example `[permission-denied]`, instead of "already collected".
- Entries now record the resident's real name and house (previously the house was blank).

**Firestore rules changed (untested on the emulator, try on staging first):** the draw's `wheel` list (2 to 10 slices) on create and while open; spin claims may be worth 0 and carry `result`, `label` and `name`; a prize result must have amount 0 and a label; admins may list claims (max 100) to see pending prize wins; a drawn draw may record `method`. **Publish the new `firestore.rules`.**


### Addendum 7b: spin rule fix (UNTESTED, try on a staging project first)

The published rules were current, yet the spin write was still refused. The old rule built the period with `string(math.floor(a / b))`, which depends on how the rules engine types a division result, and called `get(draw)` three times.
Now the client writes the period number in a `period` field on the spin claim, and the rule only checks that
`period * spinEveryDays <= whole days since the draw opened < (period + 1) * spinEveryDays`, comparing numbers only. The claim id must be `<uid>_spin_p<period>`, and `day` must equal `p<period>`.
The entry rule reads the period from the claim (`ownEntry`), so the claim, entry and draw counters still have to agree.
Republish `firestore.rules`. If a spin is still refused, the app message ends with `[code: message]`; send that back.


### Addendum 7c: wheel turns on phones, centre button fixed
The rotation now sits on a wrapper `div.rw-turntable` (with -webkit- prefixes and `touch-action: manipulation` on the SPIN button) instead of on the root `<svg>`, which some mobile browsers do not animate. Checked on a 390px touch viewport in Chromium; Safari/iOS could not be tested here.
The SPIN/CLOSED hub is now centred with inset:0 and margin:auto (not translate), and its pulse uses the `scale` property, so nothing can displace it.

### Addendum 7d: visible error banner
If a page fails while drawing, a red banner now names the error instead of leaving the page blank. Send the banner text back for diagnosis.

### Addendum 7e: Draws page blank in production
`sysDate()` used `systemDateTime` without importing it. The demo build joins all files together, so the demo hid it; the real build threw 'systemDateTime is not defined' and left the Draws page blank. It is now imported. The same check found no other missing imports.
