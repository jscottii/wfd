# WFD Meals · Changelog

Versions are MAJOR.MINOR.PATCH:
- **PATCH** (1.1.x) — small tweaks and fixes.
- **MINOR** (1.x.0) — new features.
- **MAJOR** (x.0.0) — big milestones (e.g. the app-store launch, a redesign).

## 1.50.0 - Dec 28, 2026
- New households start with five recipes written for WFD: overnight oats, chicken fajitas, turkey chili, lemon-garlic salmon and baked ziti. Your saved recipes aren't touched.
- There's a Terms of Use page, linked at the bottom of every screen. It and the privacy policy explain that receipt, shelf and fridge photos may be read by Anthropic's AI.
- On the full-screen cooking view, the recipe no longer shows through between the Back and Next buttons and a running timer.

## 1.49.0 - Dec 1, 2026
- Receipts read much better. A receipt photo now goes to the same photo reader the pantry uses, which handles crumpled paper, store abbreviations ("GRK YOG PLN" is plain Greek yogurt) and "2 @ 1.99" lines, and picks out the store and date. If that reader isn't on, the phone reads it itself, now with a cleaned-up, high-contrast copy of the photo.
- Add what the scan missed. "＋ Add something it missed" adds a row where you pick the item (or type a new one) and the price. Any receipt line that isn't on your list has "Add as a new item", and "＋ New item…" is in every row's menu. New items are added to your shopping items when you save.
- You can take the receipt photo before picking the store, and WFD picks the store from the receipt when it can. The review shows what you bought in total next to the receipt total.
- Start a timer from the WFD button on the Prep page, or with the new ⏱ Timer button on the full-screen cooking view. Pick a time (1 minute to 1 hour) or type minutes and seconds, and name it. It runs and rings with your other timers.

## 1.48.3 - Dec 1, 2026
- The app is called WFD Meals everywhere now, including under the icon on iPhone and Android, which used to say just "WFD". The Chrome extension (1.2.3) uses the full name too.

## 1.48.2 - Nov 30, 2026
- The iPhone app has its real AdMob IDs now, so it can show real ads once the App Store version is approved and linked in AdMob. Builds made with "npm run cap:sync:testads" keep showing Google's test ads for trying it on your own phone.

## 1.48.1 - Nov 30, 2026
- "Scan into cart" is on the WFD button on the Shop page now, with your other three options.
- Scanning into your cart shows the pack details too: what it comes in, how many are inside and the size (like 1 box of 3 × 0.5 gal). Whatever you put there goes into your pantry with that amount.

## 1.48.0 - Nov 30, 2026
- Scan into your cart. On the shopping list, tap "▦ Scan into cart" while you shop, pick the store you're at, and scan barcodes. Each one shows what it matches on your list (or that it'll be added), how many, and the price, filled in from what you've paid there before. Change any of it, then Add to cart. The item gets checked off with that store, quantity and price, and next time the price is already known. WFD remembers which list item a barcode goes with.
- Packs with smaller ones inside. A pantry amount can now say how many are in each box or pack, like 1 box of 3 × 0.5 gal of milk. There's a small box for it next to the size, on the Pantry page and when you scan. Gallons and quarts are size choices now too, and scans that list "3 x 64 fl oz" fill it in for you.

## 1.47.0 - Nov 30, 2026
- On Plan, swipe a meal left to take it off that day, or right to take it off the whole week. Swiping anywhere else still moves between days. Undo works for both. The day view in the calendar has the same swipes.
- If the app can't reach WFD while it opens, it no longer sits on "Loading…" forever. After a few seconds you get Try again and Clear and reload. Clear and reload fetches a fresh copy of the app, and your plans and lists stay put.
- Planning a trip is quicker again. Stores without a saved address are skipped, except Costco, which WFD looks up on its own.

## 1.46.0 - Nov 30, 2026
- Ingredients you type into a recipe now make it onto the shopping list. When you save, each new line gets linked to the matching thing you already buy ("1 lb chicken thighs" goes with Boneless chicken thighs), or becomes a new shopping item if there isn't one. Salt, water, oil and lines like "For the sauce:" are skipped. Saving tells you what was added.

## 1.45.1 - Nov 30, 2026
- Checking things off the shopping list is instant now. The whole list used to reload after each one, because a checked-off item goes into your pantry and that set off a re-plan. Now the item just gets checked and slides to the bottom of its store, and the rest of the list stays right where it was on your screen.

## 1.45.0 - Nov 30, 2026
- Bought something at a different store than the list planned? Tap its picture on the shopping list and choose "Got it at another store", then pick where. It's checked off and the price is saved for that store, so next week's plan knows it. Your cart shows "at Safeway" (or wherever) next to it. "Got it elsewhere" under Not covered asks the same way.

## 1.44.0 - Nov 30, 2026
- Costco can show up in your trip now. Before, it was left out for three reasons: it was off unless you were set as a member, it needed a saved address, and it never got a price unless you'd entered one. Now WFD finds the nearest Costco on its own, and estimates Costco prices from what things cost elsewhere.
- Costco prices are estimated the way you'd actually buy there. For things that keep (pantry, frozen, household), it counts the lower price per unit, since the rest goes in your pantry. For fresh food, you pay for the whole bigger pack, so Costco only wins when you need a lot of it.
- If Costco isn't in your trip, the Shop page says why ("you're not set as a member" or "turned off"), with one tap to include it.

## 1.43.0 - Nov 30, 2026
- The shopping list shows what each item is for. Things for this week's recipes say which ones ("For Farro Bowl, Pulled Chicken"). Everyday groceries say "Weekly staple" or "You added it".
- New buttons above the list to show everything, just what's for recipes, or just groceries.

## 1.42.0 - Nov 30, 2026
- Swipe items on the shopping list. Swipe right if you already have something: it goes into your pantry and comes off the list. Swipe left to take it off this week's list without adding it to the pantry. Either way, Undo shows at the bottom for a few seconds.

## 1.41.4 - Nov 30, 2026
- Took out the ½ button in the pantry and when scanning. Type any amount you want instead, like 0.5 or 1.25.

## 1.41.3 - Nov 30, 2026
- Pantry amounts take any decimal now, like 0.25 or 1.75, when you scan as well as on the Pantry page. When scanning, − goes from 1 to ½ to ¼.

## 1.41.2 - Nov 30, 2026
- Halves in the pantry. When you scan, the count now goes in halves too: tap − at 1 for ½, or tap the ½ button for an opened bag or a half-used jar (1 becomes 1½). You can also type 0.5 or 2.5.
- On the Pantry page, each amount has a ½ button next to it that adds or takes off a half.

## 1.41.1 - Nov 30, 2026
- The pantry knows canned, frozen, dried and fresh apart. Canned salmon no longer counts as the fresh salmon a recipe needs, and frozen spinach doesn't cover baby spinach. WFD goes by the name first ("canned", "frozen", "dried"), then where the pantry item is kept (freezer, fridge or shelf) and which aisle the shopping item is in.
- This applies to the shopping list, "Pick for me" when it uses your pantry, recipe ideas from the pantry, and cooking a project list from the pantry.
- On the shopping list, canned, frozen or dried items get a small tag when the name doesn't already say so.

## 1.41.0 - Nov 30, 2026
- Your pantry and shopping list stay in step. Add something to the pantry and it comes off the list. Mark it low or out and it goes back on. The trip re-plans on its own, and Pantry tells you what moved. This also works for things you scanned or typed that weren't linked to a shopping item, matched by name.
- Tap the picture next to anything on the shopping list to see a bigger photo, with how many to buy and where. Photos come from TheMealDB. When there isn't one, you get a simple icon instead.
- Couldn't find something at the store? Tap its picture and choose "They didn't have it." It moves to a new "Not covered" section under your stores, and that store gets skipped for it next time. Things none of your stores carry show up there too. "Got it elsewhere" checks it off.
- The Shop page title now shows the week you're planning.

## 1.40.6 - Nov 29, 2026
- A © line at the bottom of every screen, and on the privacy and help pages.
- Cleaned up the wording on the home page, recipes, guides, about page and help page so it reads plainer.
- The privacy policy now says scanned barcodes are saved with your pantry items.

## 1.40.5 - Nov 29, 2026
- Plan skips days that are already over. Midweek, the week starts today (on a Wednesday you plan Wednesday to Friday), and Plan says which days it skipped. From your last planned day of the week (usually Friday) on, you're planning next week.
- The update message is now a small see-through bubble that pops in at the top, instead of a bar across the screen.

## 1.40.4 - Nov 29, 2026
- Fixed: after "Pick for me", the summary box no longer floats over the page and slides around before settling. It only stays pinned while you're browsing recipes to pick your own. From the WFD button, the page jumps straight to your picks once they're ready.
- The dates on Plan now match the week you're planning. From Saturday on, that's next week, so on a Sunday the days read Mon 30 to Fri 4 instead of last week's dates. The calendar and "Add to a day" use the same week.

## 1.40.3 - Nov 29, 2026
- The update bar at the top is see-through now, so it doesn't cover as much.
- One tap on Update is enough. It waits for the new version to finish loading, then reopens the app.
- Fixed: "What's new" stopped showing after an update. It's back.

## 1.40.2 - Nov 29, 2026
- On Plan, each meal is now one box. Anything served with the main dish (a side, or a dish you added) is listed inside that box under "with", so it's clear it's part of the meal. Meals stack one per row instead of sitting side by side.
- House suggestions have a "Suggestion" label and stay outside the meal box, so they don't look like they're already planned.

## 1.40.1 - Nov 29, 2026
- On Plan, "Add another dish" is now a small + in the corner of each planned meal, so the meals themselves stand out. Side suggestions under a meal are smaller too.

## 1.40.0 - Nov 29, 2026
- Swap two meals on the week's plan. Tap a meal and pick "Swap with another day" to see the week's other meals and trade places with one. Or press and hold a meal, then drag it onto a day in the strip at the top. The side and any extra dishes move with it, and Undo puts it back.
- When you change a meal, swapping and project lists now come first, before the recipe list. Your project lists show as buttons, and "New project list" puts the new one right on that meal.
- Special meals are called project lists again.
- Fixed: some buttons on a meal's recipe card (like Change meal) could fail to open.

## 1.39.0 - Nov 29, 2026
- "Which meal, which day" on Plan now shows one day at a time. Swipe left or right for the next or previous day, use the arrows, or tap a day in the strip across the top. A dot under a day means it has meals planned.
- To empty a meal or take a recipe off the plan, tap the meal and pick it from there. (Swiping a meal used to do this, but swiping now moves between days.)
- "Add another dish" opens the same recipe picker as everywhere else: your recipes, Find new, or a link. There's also a Special tab for special meals. It stays open so you can add a few dishes in a row.

## 1.38.0 - Nov 29, 2026
- Scanned pantry items now keep their barcode, so scanning the same product again tops up the one you have instead of adding a second row. (Needs the new pantry barcode column in the database. Until it's added, scans save the same way they did before.)
- On Plan, extra dishes now sit right under their meal, above any house suggestions.
- Chrome extension 1.2.2: the store name now reads "WFD Meals - Save recipes".

## 1.37.0 - Nov 29, 2026
- A meal can have more than one dish now. Tap "＋ Add another dish" under any meal on Plan or in the day view to add a side, a salad or a second main. Extras count toward the shopping list and the calorie totals, and you can take any one out with ✕.
- "Project lists" are now called special meals, and they're easier to put on the plan. When you make one, pick the date and meal and it goes right on the plan, next to whatever's already there. An open special meal shows where it is on the plan, or lets you add it from there.
- Cook a special meal from your pantry. If things on its list are already at home, one tap takes them off the list and out of the total. When you're done, WFD can mark what you used as running low.
- A blue bar at the top tells you when there's a newer version of WFD than the one you have, with an Update button.

## 1.36.0 - Nov 29, 2026
- New "Fill in package sizes" button on Pantry for things you added before sizes were a thing. Older barcode scans already saved the label size (like "15 oz (425 g)"), so those get their real size back as "1 can (15 oz)". Items with no amount get a typical size for that food, which you can tap to fix. Anything you typed an amount for yourself is left alone.

## 1.35.0 — Nov 29, 2026
- Barcode scans now fill in the package size. WFD reads the size from the product info (like "15 oz") and guesses what it comes in (can, bag, box, jar…), so the pantry gets "2 can (15 oz)" instead of just the name. Change either one before adding if it's off.
- Pop-up messages now run the full width of the screen at the bottom, so they're easier to read.

## 1.34.0 — Nov 29, 2026
- Change a meal right from the day view. Open a date in Plan ahead, tap Change (or ＋ Add) next to a meal and pick a recipe, a project list or nothing. It saves right away, for this week or a later one.
- Scanning the same barcode again now tells you: a quick message says the count went up, and the row flashes. Tap − if it was a mistake.
- Pop-up messages now show on top of open windows like the scanner. Before, they could get hidden behind them.
- Cleaned up wording across the app so it reads plainer.

## 1.33.0 — Nov 29, 2026
- **A meal can be a project:** on Plan, tap a meal spot (or Change meal) and pick one of your project lists, like a party or potluck. That spot shows the project, with a button to open its list, and it's shopped for separately from the week.
- **Day view:** in Plan ahead (📅+), tap any date to see that day's meals. Swipe left or right, or use the arrows, for the next or previous day, and jump back to Today. From there, open the week to change it.
- The calendar now shows each plan in the week it was made for (a plan for next week no longer shows up under this week).

## 1.32.1 — Nov 29, 2026
- The WFD button on Plan now has "🛍️ New shopping cart", which starts a separate list for a party, event or one-off meal. (Plan ahead is still the 📅+ button at the top of Plan.)

## 1.32.0 — Nov 29, 2026
- **Staples:** set the things you buy every week (milk, eggs, bananas…) once, and they go on every week's list on their own, even without a meal plan. Find them on Shop under ⭐ Staples, or tap the WFD button → Edit staples. Change how many with − and +, or ✕ to stop. When adding to the list, tick "⭐ Every week" to make something a staple.

## 1.31.1 — Nov 29, 2026
- The barcode scanner turns the camera on by itself once you've allowed camera access; no more tapping "Start camera" every time.

## 1.31.0 — Nov 29, 2026
- **Suggest a meal for a day:** open a recipe and tap 💡 Suggest for a day, then choose the day and meal. The suggestion shows right on that spot in Plan's week, and everyone in the house can 👍 upvote it. Tap "Use it" (or "Swap in") to put it on the plan.
- When someone suggests a meal you haven't upvoted yet, a reminder points you to it.
- **Barcode scans:** change how many of each item you have with − and + (or type a number) before adding them to your pantry.
- The "What the house wants" list is gone; Plan now has a smaller "Plan with the house" card for polls and tips.

## 1.30.0 — Nov 29, 2026
- **Household polls:** start a poll from Plan → "Plan with the house". WFD suggests three dinners with different proteins (swap or choose any), everyone taps to vote, and you see who voted for what. Put the winner on a day in one tap, or share the poll with your household.
- **Plan next week before Sunday:** from Thursday to Sunday, if next week isn't planned yet, a reminder offers "Plan next week", "Ask the house" (starts a poll) or "Remind me Saturdays" (adds a weekly reminder to your calendar).
- When someone starts a poll you haven't voted on, a reminder asks you to vote.
- **Barcode scanning:** fixed the product lookup that kept spinning after a barcode was read; lookups now give up after a few seconds and try the other form of US barcodes. Holding a barcode in view no longer counts it twice.
- **Pantry:** long names get their own line on phones instead of being cut off. Suggestions while you type now come from open grocery databases (TheMealDB's ingredient list and Open Food Facts) instead of your usual items.
- Votes and polls save safely when two people use them at the same time.

## 1.29.0 — Nov 29, 2026
- **Pick meals together:** anyone in your household can open a recipe and tap 👍 Suggest for this week. Plan shows "What the house wants" with who suggested what. Add a suggestion to a day or to this week's picks, or invite your household if it's just you.
- **Add just one meal:** open any recipe and tap 📅 Add to a day to put it on one day's breakfast, lunch or dinner. No need to plan the whole week.
- **Barcode scanning is more reliable:** uses the phone's own barcode reader when it has one, a sharper camera with continuous focus, and is tuned for grocery barcodes. If the live camera won't read, take a photo of the barcode or type the numbers.
- **Pantry search by kind of food:** search "pasta" to see your rigatoni and pappardelle, or "cheese", "veggies", "beans" and more.
- **Autocomplete when adding to the pantry:** as you type, tap a suggestion to finish the word.
- The Plan page now updates when a meal is added from elsewhere.

## 1.28.0 — Nov 29, 2026
- **Pick for me works like I'll pick:** the same summary, big cuisine buttons, this week's picks as cards (♥ the ones to keep, then repick the rest) and "Swap in something else" with suggestions.
- **Extra meals:** if you pick more recipes than the week needs (or lower the number of meals), the summary shows how many extra you have.
- **Cost and budget while you pick:** the summary shows about what the week will cost and how far over or under your budget you are. It also says how many ingredients your picks share; when they share few, it names the meal that adds the most one-off shopping and points you to better matches.
- **Each recipe's cost:** recipe cards show about what one batch costs to make and the price per serving.
- **Less scrolling:** once you've picked enough, the recipe browser folds away and "See your week ↓" takes you straight to the days. "Add or swap" opens it again.
- The separate floating shopping-list bar is replaced by the summary while you pick.

## 1.27.0 — Nov 29, 2026
- **A new way to pick your meals (Plan → I'll pick):** a bar at the top shows how many recipes are left to pick; big cuisine and main-ingredient buttons replace the small chips and the meal-type filter; recipes show as large cards with a photo and a big "+ Add to week" button.
- **Goes well with your picks:** WFD suggests meals from any cuisine that share ingredients you're already buying, with a different protein or cuisine for variety, and says why.
- The shopping-list estimate no longer balloons while you're still picking.

## 1.26.2 — Nov 29, 2026
- Fixed: the app could get stuck on "Loading…" and the Plan page wouldn't open (a setting was read before it was ready).

## 1.26.1 — Nov 29, 2026
- Going back works: the phone's back gesture and the browser's back button now return to the page you were on (for example from Recipes back to Plan). Recipes also shows a "← Back to Plan" button when you opened it from another page.

## 1.26.0 — Nov 29, 2026
- **Hand out cook-day tasks:** in the detailed (big group) prep view, a new *Who's helping* card lists everyone in your household plus helpers you add by name (no account needed). Give a whole recipe to someone with the 👤 menu on the recipe, or hand out single tasks with the 👤 menu next to each one. Tap a name to see only that person's tasks, or *Split the recipes evenly* to share them out. Everyone in the household sees the same assignments, kept separately for each list.
- **Shopping list mode is now per person:** each person picks *Meal planning & prep* or *Just a shopping list* for themselves.
- Your first name now shows to the rest of your household, so they can hand you tasks.

## 1.25.0 — Nov 29, 2026
- **Just a shopping list:** in More → Settings, choose how you use WFD Meals: *Meal planning & prep* (everything) or *Just a shopping list*. The list mode hides Plan, Prep and Recipes and keeps a shared household list with prices, the best store trip, your pantry and receipts. Add things with the WFD button. Your recipes and plans are kept if you switch back.
- The welcome questions now start with the same choice; picking the shopping list skips straight to your name.

## 1.24.0 — Nov 29, 2026
- **Your edits stay yours:** when you edit a recipe you brought in from a link or the finder, WFD asks you to name your version and saves it as its own recipe. The original stays as it was, and bringing in the same link again only refreshes the original, never your version. (You can still choose to change the original instead.)
- Bringing in a recipe you already have keeps it on or off this week's list, instead of switching it off.
- Chrome extension 1.2.1: same protection; it won't overwrite a recipe you made or changed.

## 1.23.0 — Nov 28, 2026
- **Owner dashboard, "Where & stores":** a map of where shopping trips start (rounded to about 10 km), whether people start from home, where they are or a typed address, households' home towns (town and state only), the store chains households use and the ones that end up on planned trips.
- Privacy policy updated to say trips record their general starting area and store chains.

## 1.22.1 — Nov 28, 2026
- The Shop map no longer covers the WFD button, the menus or pop-ups.
- "Retake the welcome questions" is now a full button in More → Settings.

## 1.22.0 — Nov 28, 2026
- **Plan's cost bar now matches Shop:** once your trip is planned, the bar shows the trip's own grocery total. While you're still changing meals it estimates the same way the trip does (it was counting some items twice). If you set a weekly budget, it shows how far over or under you are.
- **The WFD button:** bigger, centered letters, and at most three options with larger, easier-to-read labels, each one about the page you're on (Plan: pick meals, add a recipe, plan ahead · Shop: add to list, switch list, scan a receipt · Pantry: add, scan, use what expires soon · Recipes: add from a link, find new, type one in).
- **Greeting:** a bigger "Good morning, Jon 👋" that shows once, on the first page you open.
- **Welcome questions:** "What matters most" adds *I have dietary restrictions* (asks which diets or allergies) and *Picky eaters at home* (Pick for me skips spicy or unusual dishes). A new question combines how you like to cook (quick meals, a few nights a week, or one big prep day) with an optional weekly budget. Your name is now the last question.

## 1.21.0 — Nov 28, 2026
- **The WFD button:** a round WFD button now sits in the middle of the bottom bar on every page. Tap it for what you can add from there: a recipe, something for the shopping list, something for the pantry, a meal pick, a receipt. It replaces the separate + and cart buttons.
- **Running cost on Plan:** as you pick meals, a bar shows roughly what the shopping list will cost, from the prices you've paid and typical prices.
- **Quick look at any recipe:** tap a recipe's photo anywhere (Recipes, Find new, Prep) for the same preview as the Plan page.
- **Shop:** where you start comes first, then the trip, the map and the list. The title shows the week, like "Nov 30 week's list".
- **Recipes:** filters fit on one line.
- **Your name:** add your first name when you sign up (or any time in Settings), and each page greets you.
- **Welcome questions:** new accounts and guests get five quick, skippable questions (your name, how much detail, leftovers, what matters most, who you cook for) that set things up for you.
- **Repeat meals:** a new setting for how often one meal can show up in a week: never, twice (leftovers once) or up to three times.
- A gentle nudge to name your household if it's still called "Our household".

## 1.20.0 — Nov 27, 2026
- **WFD Meals:** the app's official name, with a new logo ("meals" under the WFD letters) on the app icon, home screen, website and Chrome extension.
- **Plan:** swipe a meal left to empty just that spot, or right to take it out of the week's plan, with Undo. Tap a meal for a quick preview: ingredients, steps, the flow chart and nutrition.
- **Shop:** starting from "Here" or a typed address now finds stores near that place, not near home, and the route ends where you started.
- **Delivery:** no store sign-ins anymore. Copy your list, open the grocery app you already use (Instacart, Walmart, Amazon Fresh, Target, Safeway…) and paste it in.
- **Your own items on the list:** add anything you want to buy, even if it's not for a meal. It stays on the list until you buy it.
- **Prep:** open sections are shaded so you can tell what's open, and a note at the top says which view you're in, with a switch to the other.
- **Settings:** "Who you cook for" is now "How much detail": Simplified, or Give me all the details. There's now just one Prices section.
- **Pantry:** your pantry comes first, with places folded up to keep it tidy. One line shows how many things expire soon, with Update and "Use in this week's plan". Add items with the + button. No cart button on this page.
- **Recipes:** filter by ingredients you type in and by cuisine, sort (newest, A–Z, favorites, calories, protein), and tap ♡ to favorite.
- Chrome extension 1.2: new name and icon.

## 1.19.0 — Nov 26, 2026
- **Save from more websites:** pasting a recipe link now works on sites that lay their recipe out their own way (an "Ingredients" list with "Directions" or "Step 1, Step 2…"), not just the sites that publish it in Google's recipe format.
- **Clearer search results:** when nothing matches exactly, WFD says so ("No recipes called deep fried turkey") and shows similar recipes instead, plus any matches from your own saved recipes. If a website won't let WFD read its page, you'll see why and what to do.
- Searching your saved recipes with no match offers to search for it in Find new.
- Chrome extension 1.1: reads the same page layouts, including recipes that load after the page opens.

## 1.18.1 — Nov 25, 2026
- Ad spaces are hidden until Google approves the site, so there are no empty boxes in the app or on the website.

## 1.18.0 — Nov 25, 2026
- wfdmeals.app now opens on a home page that shows what WFD does, with recipes and guides anyone can read. Signed-in people still go straight to the app.
- New recipes and guides written for WFD, each recipe with estimated nutrition and a flow chart.
- Ads are switched on for the free version (they'll appear once Google approves the site).
- The privacy policy now covers guest mode and the 14-day deletion.
- Fixed: the app works offline again on the new address.

## 1.17.1 — Nov 25, 2026
- Guests can look at the Pantry and Settings but not change them; **Create an account** unlocks both.
- Guest data is deleted 14 days after the guest started.

## 1.17.0 — Nov 25, 2026
- **Try it without an account:** tap *Continue without an account* on the sign-in screen. Everyone who does gets their own private space, so many people can try it at once without seeing each other's meals.
- Guest meals aren't saved to an account: they stay only in that browser. Tap **Create an account** any time to keep everything.
- Guest data is deleted after 14 days.

## 1.16.2 — Nov 25, 2026
- Connected the site to Google AdSense (waiting for Google's review; no ads show yet).

## 1.16.1 — Nov 25, 2026
- You can now email us at support@wfdmeals.app (listed on the Help and Privacy pages).

## 1.16.0 — Nov 25, 2026
- Flow chart, easier to read: steps keep their own wording ("Crisp the bacon", "Make the guacamole sauce") instead of losing the ingredient names, and recipe headings like "FOR THE TACOS" no longer get mixed in.
- Long recipes, or charts too wide for your screen, show step by step, top to bottom, with the ingredients each step brings in. Switch between **Chart** and **Step by step** any time.
- Ingredients no step mentions (salt, pepper…) are listed under the chart instead of leaving empty rows; setup steps ("Preheat the oven") sit above it.
- New colors that match the rest of the app.

## 1.15.2 — Nov 25, 2026
- WFD has its own address: **wfdmeals.app**. The old link forwards there; sign in once more on the new address.

## 1.15.1 — Nov 25, 2026
- Flow chart: catches tips that an imported recipe glued onto the next step, and keeps setup steps ("Heat oven to 350°F") readable on wide charts.

## 1.15.0 — Nov 25, 2026
- Prices refresh on their own every Monday for the stores you shop at, so the list totals stay current without you tapping anything. Prices you typed in, locked, or got from a recent receipt are never overwritten.
- Cook-day timers now start only for hands-off steps (bake, simmer, roast, marinate, rest, rise, steep, chill…), not for stirring, frying or searing.
- Flow chart: tips, swaps and serving notes ("you can use broth instead…") no longer show up as steps.

## 1.14.1 — Nov 24, 2026
- Flow chart: tidier column widths so the steps fit on screen.

## 1.14.0 — Nov 24, 2026
- Recipes as a flow chart: open any recipe and switch to 🔀 Flow chart to see ingredients down the left and each step as a block joining what it uses (setup like "Preheat the oven" across the top). Tap a step for its full text. Also on Prep's recipe cards, with amounts scaled to your batch.
- Project carts: "+ Add a recipe" opens the same picker as everywhere else — search your recipes (typos are fine) with photos and nutrition, find new ones, or paste a link.

## 1.13.0 — Nov 24, 2026
- Change how many of anything to buy: every item on the Shop list has − / + buttons. Your number sticks for this week ("reset" goes back to what the recipes need) and the trip and total update.

## 1.12.1 — Nov 24, 2026
- Fix: recipes saved from the recipe finder no longer ask for hundreds of packages (gram amounts were being counted as packages), and leftover unit words like "Tblsp" are cleaned off item names.
- Every item gets a price estimate now, even unusual ones (a typical price for its aisle when there's nothing closer).

## 1.12.0 — Nov 24, 2026
- Price estimates for everything: items nobody has priced yet get a typical price, adjusted for each store (cheaper at Costco, Walmart, Grocery Outlet and Trader Joe's; more at Safeway, Raley's and Whole Foods), marked "est." Receipts, prices you type and live lookups still win.
- Shopping amounts make sense: one jar of a spice or sauce is enough however many times you make the recipe, and imported amounts in grams no longer turn into "buy 100".
- Cleaner item names from new recipes ("Finely chopped Carrots" → "Carrots", "100g Minced Beef" → "Minced Beef"), and your existing items are tidied up once.
- Typos are understood: Find new searches "chiken tika masala" as "chicken tikka masala" (with a "search for what I typed" link), Saved recipes search forgives slips, and the Pantry box suggests the item you meant as you type.
- Shopping trips start from home and end at your last store. Want a round trip? Turn it on in Settings or with one tap on Shop.

## 1.11.2 — Nov 24, 2026
- Fix: the app could get stuck on "Loading…" (and the bottom bar stopped working) once a side dish like Steamed rice was saved. Sorry about that.
- Fix: tapping a text box on iPhone no longer zooms the screen in.

## 1.11.1 — Nov 24, 2026
- Privacy policy now covers barcode scanning (Open Food Facts) and shelf photos (Anthropic).

## 1.11.0 — Nov 24, 2026
- Pick for me gives real variety: it no longer gets stuck on the same two or three dishes. It looks for 1.5× as many fitting recipes as it needs (bringing in new ones from your cuisines, then from any cuisine), and mixes proteins and styles.
- Repick: tap ♡ on the meals you like and "Keep ♥, repick the rest", or "Repick all" for a fresh set of different options. Changing cuisines also gives new picks.
- Fairer diet checks: Diabetes-friendly now looks at carbs and added sugar per serving (a teaspoon of sugar or a squeeze of lemon no longer rules a dish out). Low-FODMAP suggests swaps for onion and garlic (green onion tops, garlic-infused oil) instead of rejecting the dish. Pregnancy-safe no longer flags sushi rice, and cooking wine is a note, not a no.
- Sides: Pick for me adds a side (rice, bread, potatoes, tortillas…) to light lunches and dinners, so meals are filling. Remove any side with ✕, or add one with a tap. Sides go on the shopping list and in Prep, and count toward nutrition.
- Ready for your own web address: change one setting and the app, invite links and install icon all move to it.

## 1.10.1 — Nov 24, 2026
- Find new checks more recipes against your diets, so strict diets (like low-FODMAP) still get a full page of ones that fit.

## 1.10.0 — Nov 24, 2026
- Find new hides recipes that don't fit your diets or allergies (with a "show them" link), and every result shows its calories, protein and diet badges.
- Correct a recipe's nutrition: when editing a recipe, type your own calories, protein, carbs and fat per serving (blank = keep the estimate). Servings were already editable there.
- Week at a glance: the Plan shows average calories, protein, carbs and fat per person per day for the meals you've placed, and how many meals miss your goals.
- Protein goal: alongside the calorie goal, set a minimum protein per meal. Pick for me only chooses (and finds) main meals that meet both.

## 1.9.0 — Nov 24, 2026
- Tap your household's name at the top to switch households or start a new one, without going into Settings. The name now shows even if you're in just one household.

## 1.8.0 — Nov 24, 2026
- Pull down from the top of any screen to refresh: it installs a newer version of the app if there is one, otherwise it fetches the latest plans, lists, recipes and pantry.

## 1.7.1 — Nov 24, 2026
- The floating cart button no longer shows on More / Settings.

## 1.7.0 — Nov 24, 2026
- Recipes in the bottom bar: one place for My recipes and Find new.
- Faster recipe finding: results are remembered, so tapping cuisines and meal types back and forth is instant, and only the newest search's results show.
- Search actually finds things now: it looks for the dish name (tacos → taco), each word, and recipes that use it as an ingredient (salmon, chickpeas), best matches first. Results appear as you type, and recipe-website results are labeled separately.

## 1.6.2 — Nov 24, 2026
- The links at the bottom (Privacy, Help, Contact us, What's new, version) now show on every screen, including sign-in.
- Help and Privacy pages have a ← Back to WFD button, and open in the app instead of a new browser tab.

## 1.6.1 — Nov 24, 2026
- Health note now mentions heart conditions and high blood pressure, and that nutrition numbers are estimates.
- Invite codes: Settings always shows the code for the household you're in (it refreshes when you switch), says which household it's for, and the "join" box no longer shows a sample code that looked like a real one.

## 1.6.0 — Nov 24, 2026
- Nutrition for every meal: estimated calories, protein, carbs and fat per serving, worked out from the ingredients. Shown on saved recipes, the meal picker, each meal and day total in the week plan, and the Prep recipe cards.
- Clearer diet and allergy checks: each recipe now says exactly which ingredient doesn't fit ("Not Low-FODMAP — garlic, onion"), and shows a ✓ for the diets it does fit. Look-alikes no longer trip the checks (garlic-infused oil, lactose-free milk, green beans, butternut squash, almond flour, a bunch of cilantro). Keto, low-carb, low-fat and high-protein are judged from the nutrition numbers instead of word lists.
- Starter stores are now plain chains (no addresses); your home address finds the real ones near you.

## 1.5.3 — Nov 23, 2026
- The example household name is now "Smith Family".

## 1.5.2 — Nov 23, 2026
- Up to 3 ads per screen: the pinned bar, one near the top, and one at the bottom of Plan, Shop, Pantry and Prep. Saved recipes has two in the list. Still none between cooking steps.

## 1.5.1 — Nov 23, 2026
- What's new now also shows for people who were already using WFD before it existed.

## 1.5.0 — Nov 23, 2026
- Ads in more visible places: a slim banner pinned above the tab bar on Plan, Shop, Pantry and Saved recipes (✕ hides it for the visit), and in-page ads moved near the top of each screen. In the phone app the pinned banner is an AdMob ad (test ads until the real IDs are in).
- Cook day on your Lock Screen: in the iPhone app, a live card shows the step you're on, progress, what's next and the next timer counting down. It also appears in the Dynamic Island and on Apple Watch. Turn on ⌚ Phone & watch updates in Prep.
- Pantry updates itself after cooking: finishing the last step takes out the fresh things you used and adds the cooked meals, with Undo. It now catches scanned items too. You can switch it off.
- What's new: after an update you'll see this list once; it's also linked at the bottom of More.
- Phone app: camera permission covers pantry scanning.

## 1.4.1 — Nov 23, 2026
- Fix: the pantry picker on Plan didn't appear when some saved recipes used none of your pantry items.

## 1.4.0 — Nov 23, 2026
- Pantry → 📷 Add with the camera: scan barcodes one after another (product names looked up automatically; scan twice to count 2), check the list, then add. A "photo of a shelf or fridge" option turns on once photo recognition is set up on the server.
- Plan → Cook from your pantry: pick which pantry items to use (use-soon items picked for you). Each item shows how many of your saved recipes it goes in; saved recipes rank by how many of your picks they use; "New recipes using these" finds fresh ideas that use them, and + saves one straight into this week. Pick for me favors your picks too.
- New accounts are asked to name their household first (shown on invites and the household switcher).

## 1.3.0 — Nov 23, 2026
- Full-screen cooking: big step text and buttons, progress bar, "up next", swipe or ← → keys (Enter = Done → Next, Esc = exit); works on phone, iPad and desktop; timers stay visible.
- Phone & watch updates: a notification each time you finish a step (and when timers go off) — shows on Apple Watch when the iPhone is locked.
- Ads allowed on Prep (bottom banner, and a small banner in full screen); privacy policy updated.

## 1.2.3 — Nov 21, 2026
- Fix: popups (first-time setup, receipt, etc.) scroll on small screens, so their buttons are always reachable; setup buttons stay pinned at the bottom.

## 1.2.2 — Nov 21, 2026
- Home addresses on streets not yet on the map now work: the app uses the town/ZIP for distances and says so.

## 1.2.1 — Nov 21, 2026
- Leftovers land on a random later meal 1–3 days after cooking (not always the next day's lunch).

## 1.2.0 — Nov 21, 2026
- Pick for me: choose cuisines for the week (starts from your favorites); finds and saves new recipes when saved ones run short.
- Every recipe is eaten at most twice: cooked once, leftovers once at the next meal (tonight's dinner → tomorrow's lunch).

## 1.1.0 — Nov 21, 2026
- Dietary needs (Diabetes-friendly, Heart-healthy, Low-sodium, Low-FODMAP, Low-fat, Kidney-friendly, Pregnancy-safe), Halal, Kosher, High-protein; "not medical advice" note.
- Owner dashboards: usage, ads, data storage; first-party usage analytics.
- Ad slots (Plan, Shop, Pantry, Saved recipes, Find recipes) with admin previews; never on Prep.
- Freezer meals option always visible in Prep.
- Privacy policy updated for analytics, ads, partners and health info.

## 1.0.0 — Nov 21, 2026
- Version number in the footer; Contact us form (app + support page); email removed from help pages.
- Recipe photos, meal preferences and allergies, friendlier day planner, Start / Save Draft / Delete Plan.
- 25-mile adjustable store range, one meal vs full meal prep, household-named list, freezer meals.
- "Where's home?" setup, invite links always join, fixed "no household" errors.
