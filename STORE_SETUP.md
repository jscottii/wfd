# Getting WFD to testers (TestFlight and Google Play)

Everything below is a one-time setup. After it, a new test build is: **GitHub → Actions → Release to testers → Run workflow**.

## iPhone (TestFlight)
1. Join the **Apple Developer Program** ($99/year) at developer.apple.com/programs with your Apple ID.
2. In **App Store Connect → Apps → +**, create the app: name *WFD Meals*, bundle ID **app.wfdmeals**, SKU `wfdmeals`.
3. **App Store Connect → Users and Access → Integrations → App Store Connect API → +**: create a **team key** with **Admin** access (App Manager keys can't sign App Store builds from GitHub). Download the `.p8` file (you only get one chance). Note the **Key ID** and **Issuer ID**.
4. Find your **Team ID** at developer.apple.com → Membership details.
5. In GitHub → **jscottii/wfd → Settings → Secrets and variables → Actions**, add:
   - `ASC_KEY_ID` — the Key ID
   - `ASC_ISSUER_ID` — the Issuer ID
   - `ASC_KEY_P8_BASE64` — the .p8 file, base64-encoded (Mac: `base64 -i AuthKey_XXXX.p8 | pbcopy`)
   - `APPLE_TEAM_ID` — the Team ID
6. Run the workflow. It also builds the **Lock Screen / Apple Watch cook-day card** (the `LiveActivity` widget, bundle ID `app.wfdmeals.LiveActivity`); Apple registers that ID for you on the first run. About 15 minutes after it finishes, the build appears in **TestFlight**. Add yourself (and up to 100 people on your team) as **internal testers**; they install the TestFlight app and get an invite.
7. For testers outside your team (**external testing**), fill in the test info and submit the build for Beta App Review (usually a day).

## Android (Google Play internal testing)
1. Create a **Google Play Console** developer account ($25 once) at play.google.com/console. New personal accounts must run a **closed test with at least 12 testers for 14 days** before the app can go public; internal testing has no such wait.
2. **Create app**: *WFD Meals*, app, free.
3. Make an **upload key** (once, keep it safe — it's how Google knows updates are yours):
   `keytool -genkeypair -v -keystore upload.jks -alias wfd -keyalg RSA -keysize 2048 -validity 10000`
4. Add GitHub secrets: `ANDROID_KEYSTORE_BASE64` (`base64 -i upload.jks`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`wfd`), `ANDROID_KEY_PASSWORD`.
5. Run the workflow once. Download **wfd-android-release** (the `.aab`) from the run's Artifacts and upload it by hand in **Testing → Internal testing → Create release** (Google requires the very first upload to be manual). Opt in to **Play App Signing** when asked.
6. For automatic uploads after that: Google Cloud Console → create a **service account**, download its JSON key; in Play Console → **Users and permissions → Invite** that service-account email with *Release to testing tracks*. Add the JSON as the `PLAY_SERVICE_ACCOUNT_JSON` secret.
7. In **Internal testing → Testers**, add an email list; send testers the opt-in link.

## Store listing (needed before either store goes public)
- Privacy policy: https://wfdmeals.app/privacy.html · Support: https://wfdmeals.app/support.html
- Screenshots (iPhone 6.9", iPad 13"; Android phone), a 1024×1024 icon (already in `app/resources`), a short and full description.
- Data-safety / privacy answers: email (account), recipes/plans/pantry (app function), approximate location (store search, not tracked). If ads are switched on: device ID for advertising, and Apple's tracking prompt.
- Account deletion is in the app (More → Settings → Delete account), which both stores require.

## Ads and WFD Plus (money)
Nothing below changes until the IDs are filled in. The app code is ready for each one.

### Web ads — Google AdSense
1. Sign up at adsense.google.com with the Google account you want paid to, and add the site **jscottii.github.io**. GitHub Pages sites on a shared domain are often refused; a custom domain (e.g. whatsfordinner.app pointed at GitHub Pages) gets approved much more easily.
2. Google asks you to paste a verification snippet into the site's `<head>`. Send it to Claude and it'll add it to `index.html`.
3. Once approved: **Ads → By ad unit → Display ads**. Make one called *WFD in-page* (responsive). Optionally make a second called *WFD pinned* for the bar above the tab bar.
4. Put the IDs in `app/src/lib/config.js`: `ADSENSE_CLIENT` (ca-pub-…), `ADSENSE_SLOT`, and optionally `ADSENSE_ANCHOR_SLOT`. Then push.
5. AdSense also needs an `ads.txt` file at the site root. Claude adds it from your publisher ID.

### Phone-app ads — Google AdMob
1. Sign up at admob.google.com (same Google account is fine). **Apps → Add app** twice: iOS (*WFD*, link it once it's on the App Store) and Android (`app.wfdmeals`).
2. For each app, make one **Banner** ad unit.
3. Give Claude the two **app IDs** (ca-app-pub-…~…) and two **banner unit IDs** (ca-app-pub-…/…). They go in `Info.plist`, `AndroidManifest.xml` and `config.js`. Until then the phone app shows Google's **test ads**, which earn nothing and are safe to tap.
4. AdMob → **Privacy & messaging**: create a **GDPR** message (needed for EU/UK users; the app shows it automatically) and an **IDFA explainer** for iPhone.
5. In the App Store privacy answers, add "Device ID — third-party advertising" and keep the tracking prompt (already in the app).

### WFD Plus (ad-free) — Stripe on the web
1. Sign up at stripe.com and finish the business details (Stripe asks for your bank account and tax info; do this yourself).
2. **Product catalog → Add product**: *WFD Plus*, recurring, e.g. $2.99/month. Create a **Payment Link** for it. Under **After payment**, choose to redirect to https://jscottii.github.io/wfd/#more.
3. **Settings → Billing → Customer portal**: turn it on and copy its link.
4. Put both links in `config.js` (`STRIPE_PAYMENT_LINK`, `STRIPE_PORTAL_LINK`).
5. Supabase → Edge Functions → Secrets: add `STRIPE_SECRET_KEY`, deploy `stripe-webhook` with JWT verification off, then in Stripe **Developers → Webhooks → Add endpoint** `https://osyhpifmegqotdfdlave.supabase.co/functions/v1/stripe-webhook` for `checkout.session.completed`, `customer.subscription.updated` and `customer.subscription.deleted`. Add its signing secret as `STRIPE_WEBHOOK_SECRET`.
6. In the iPhone/Android apps, Apple and Google require their own in-app purchase for ad-free, so the Stripe button is hidden there. Store subscriptions are a later step.

## Your own domain (e.g. wfdapp.com)
A domain of your own looks better in the stores and gets AdSense approved much more easily than a github.io address.
1. Buy the domain from any registrar (Cloudflare, Namecheap, Porkbun, Squarespace Domains). A .com or .app is about $10–15 a year.
2. In the registrar's DNS settings add:
   - four **A** records for the bare domain (`@`): 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153
   - a **CNAME** record for `www` pointing to `jscottii.github.io`
3. Tell Claude the domain. It changes the one line in `app/site.config.js`, which handles the CNAME file, the paths, invite links and the install manifest, then deploys.
4. GitHub → jscottii/wfd → **Settings → Pages**: enter the domain under *Custom domain*, wait for the DNS check, then tick **Enforce HTTPS**. Old jscottii.github.io/wfd links forward to the new address automatically.
5. Supabase → **Authentication → URL Configuration**: set *Site URL* to the new address and add it under *Redirect URLs* (keep the old one too for a while).
6. Update the privacy-policy and support URLs in App Store Connect and Google Play, and the "after payment" link on the Stripe Payment Link if you've made one.
People who added WFD to their home screen from the old address should add it again from the new one. Their account and data are unchanged.
