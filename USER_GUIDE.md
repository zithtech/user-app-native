# T2Drive User App — Detailed New User Workflow & Complete Ride Booking Guide

**App Name:** T2Drive (`Vdrive`)  
**What T2Drive Is:** An on-demand **driver-hiring platform** for car owners in India (`+91`). Instead of booking a taxi, you hire a background-verified driver (**Normal**, **Elite**, or **Premium**) to drive **your own car** for city rides, round trips, outstation journeys, or scheduled bookings.  
**Supported Platforms:** Android & iOS  

---

## Table of Contents

- [Part 1: What a New User Must Do (Step-by-Step Setup)](#part-1-what-a-new-user-must-do-step-by-step-setup)
  - [1.1 Permissions Required](#11-permissions-required)
  - [1.2 Launch & Welcome Screen](#12-launch--welcome-screen)
  - [1.3 Creating Your Account (Sign Up)](#13-creating-your-account-sign-up)
  - [1.4 Verifying Your Mobile Number (4-Digit OTP)](#14-verifying-your-mobile-number-4-digit-otp)
  - [1.5 Returning User Login & Session Edge Cases](#15-returning-user-login--session-edge-cases)
  - [1.6 First-Time Setup Checklist (Before Your First Ride)](#16-first-time-setup-checklist-before-your-first-ride)
- [Part 2: Understanding the Home Screen & Navigation](#part-2-understanding-the-home-screen--navigation)
- [Part 3: How to Book a Ride — Step-by-Step in Detail](#part-3-how-to-book-a-ride--step-by-step-in-detail)
  - [Step 1: Open the Booking Screen](#step-1-open-the-booking-screen)
  - [Step 2: Choose Ride Type & Who Is Riding](#step-2-choose-ride-type--who-is-riding)
  - [Step 3: Set Your Pickup & Destination Locations](#step-3-set-your-pickup--destination-locations)
  - [Step 4: Set Trip Preferences & Schedule (By Ride Type)](#step-4-set-trip-preferences--schedule-by-ride-type)
  - [Step 5: Enter Your Vehicle Details](#step-5-enter-your-vehicle-details)
  - [Step 6: Review Trip Summary (Distance & Estimated Time)](#step-6-review-trip-summary-distance--estimated-time)
  - [Step 7: Choose Your Driver Category](#step-7-choose-your-driver-category)
  - [Step 8: Add Optional Tips & Apply Coupons](#step-8-add-optional-tips--apply-coupons)
  - [Step 9: Confirm & Create Your Booking](#step-9-confirm--create-your-booking)
- [Part 4: What Happens After You Book (Full Trip Lifecycle)](#part-4-what-happens-after-you-book-full-trip-lifecycle)
  - [4.1 If You Booked a Scheduled / Outstation Ride](#41-if-you-booked-a-scheduled--outstation-ride)
  - [4.2 Finding Your Driver (Live Search & 5-Stage Radius Expansion)](#42-finding-your-driver-live-search--5-stage-radius-expansion)
  - [4.3 Driver Assigned, En Route & Arrival (Your 4-Digit Trip OTP)](#43-driver-assigned-en-route--arrival-your-4-digit-trip-otp)
  - [4.4 During the Ride (Live, Waiting, Day Halt & Return)](#44-during-the-ride-live-waiting-day-halt--return)
  - [4.5 Using the Emergency SOS & Safety Toolkit](#45-using-the-emergency-sos--safety-toolkit)
  - [4.6 Cancelling a Ride (Pre-Trip & Mid-Trip)](#46-cancelling-a-ride-pre-trip--mid-trip)
- [Part 5: Payment, Rating & Invoices](#part-5-payment-rating--invoices)
  - [5.1 Destination Reached & Checkout](#51-destination-reached--checkout)
  - [5.2 Rating Your Driver & Downloading Your Invoice](#52-rating-your-driver--downloading-your-invoice)
- [Part 6: Wallet, Billing Reports, Activity, Offers & Account Settings](#part-6-wallet-billing-reports-activity-offers--account-settings)
- [Part 7: Troubleshooting & Validation Quick Reference](#part-7-troubleshooting--validation-quick-reference)

---

## Part 1: What a New User Must Do (Step-by-Step Setup)

Follow these exact steps the first time you open **T2Drive**.

### 1.1 Permissions Required
To get the full experience, grant permissions when prompted:
1. **Location Permission (GPS):**
   - Required to automatically detect your **Pickup Location**, show nearby roads on the Home map, and track your driver in real time.
   - If you deny location permission, a **Location Permission Required** popup lets you tap **ENABLE IN SETTINGS**, **USE MANUAL LOCATION** (search and pick addresses manually), or **Later**.
2. **Push Notifications:**
   - Recommended so you receive real-time alerts for driver assignment, driver arrival, trip start/completion, payment confirmations, and promo codes.
3. **Contacts / Camera / Gallery (Optional, as needed):**
   - **Contacts:** Only requested if you choose to pick an emergency contact or book for someone else from your phonebook.
   - **Camera / Photos:** Only requested when uploading or cropping a profile picture.

---

### 1.2 Launch & Welcome Screen
1. Open the app — a **T2Drive** splash screen checks whether you already have an active login session.
2. As a new user, you land on the **Welcome Screen**, which shows:
   - An auto-scrolling 3-slide feature preview (**Book a Ride**, **Safe & Secure**, **Track Your Ride**).
   - **Get Started** *(primary blue button)* → Takes new users directly to the **Sign Up** screen.
   - **Log In** → Takes returning users to the **Login** screen.
   - **New here? Create an account** → Also opens the **Sign Up** screen.

---

### 1.3 Creating Your Account (`Sign Up`)
Tap **Get Started** (or **Create an account**) and complete every field carefully:

| Field | Required? | Rules & How to Fill |
| :--- | :---: | :--- |
| **First Name** | **Yes** | Enter **3–30 alphabetic characters** only (spaces allowed; no numbers or symbols). |
| **Last Name** | No | Optional; up to **30 alphabetic characters** (no numbers or symbols). |
| **Mobile Number** | **Yes** | Enter a valid **10-digit Indian (`+91`) mobile number**. Cannot start with `0`. *(T2Drive currently operates in India only.)* |
| **Email Address** | **Yes** | Enter a valid email (used for receipts/invoices). The app automatically warns you about common domain typos (e.g., `gmial.com`). |
| **Gender** | **Yes** | Tap **Male**, **Female**, or **Other**. |
| **Date of Birth** | **Yes** | Tap the field to pick from the calendar **or** tap the pencil icon to type manually as `DD / MM / YYYY`. **You must be at least 18 years old** and cannot enter a future date. |
| **Referral Code** | No | If a friend invited you, enter their code in uppercase and tap **Apply** to validate it before signing up. A valid code unlocks **₹50 off your first ride**. |
| **Terms & Privacy** | **Yes** | Ensure the checkbox is ticked. Tap **Terms & Conditions** or **Privacy Policy** to read them. |

Tap **Sign Up**.

> **Already have an account?**  
> If your phone number or email is already registered, an **"Account Already Exists"** alert appears — tap **Go to Login**.

---

### 1.4 Verifying Your Mobile Number (4-Digit OTP)
1. Immediately after **Sign Up**, T2Drive sends a **4-digit SMS OTP** to your mobile number and opens the **OTP Verification Screen**.
2. Type the **4 digits** into the boxes — verification submits **automatically** on the 4th digit.
3. **If the OTP doesn't arrive:** Wait for the **59-second timer** to reach `0:00`, then tap **Resend**.
4. **If you entered the wrong number:** Tap the back arrow or change-number option to go back and fix it.
5. **Lockout rule:** Multiple incorrect OTP attempts trigger a **5-minute security lock** (`Too many attempts. Your account is locked for 5 minutes.`).
6. **Verification Successful:** Once verified, a confirmation screen with a green checkmark displays for 2 seconds (or tap **CONTINUE**) and routes you to the **Home Screen**.

---

### 1.5 Returning User Login & Session Edge Cases
- **Logging Back In:** Tap **Log In** on the Welcome screen → enter your 10-digit `+91` number → tap **Send OTP** → enter the 4-digit OTP.
- **Single-Device Policy (`DEVICE_CONFLICT`):** Only one device can be logged in per account at a time. If you are logged in on another phone, tap confirm on *"Account is active on another device. Log out from that device?"* to switch sessions.
- **Incomplete Profile Resume:** If you verified your phone earlier (`phone_verified`) but exited before finishing your profile, logging in automatically returns you to **Sign Up** with your verified phone pre-filled so you can finish registration.
- **Restoring a Pending Deletion:** If you previously requested account deletion and log in within the 30-day grace period, tap **Yes, Restore** to cancel deletion and reactivate your account.
- **Account Restricted:** If your account is suspended or blocked, the **Suspension Screen** shows the reason and a **Contact Support** (`support@t2drive.com`) button.

---

### 1.6 First-Time Setup Checklist (Before Your First Ride)
Before booking your first driver, take 2 minutes to set up these recommended features in the **Profile** tab:

1. **Add Trusted Emergency Contacts (`Profile → Settings → Safety`):**
   - Tap **Add Contact** to pick from your phonebook or enter a contact manually, then choose their relationship (*Mother*, *Father*, *Sister*, *Brother*, *Spouse*, *Friend*, *Colleague*, *Guardian*).
   - These contacts appear inside the in-ride **SOS Safety Toolkit** for 1-tap SMS live-location sharing.
2. **Set Up Your 4-Digit Wallet PIN & Top Up (`Profile → My Wallet`):**
   - If you plan to pay via **T2Drive Wallet**, set your **4-digit Wallet PIN** (`Setup PIN`) and optionally add money via **Razorpay** (UPI / Cards / Netbanking).
3. **Save Favourite Locations (`Profile → Settings → Favourites` or while searching):**
   - Save up to **10 favourite locations** with custom labels like **Home**, **Work**, **Gym**, or **Parent's House** for 1-tap destination selection.
4. **Set Your Communication Preferences (`Profile → Settings → Preferences`):**
   - Toggle **Invoice Email**, **Promo Email**, **WhatsApp Updates**, **Push Notifications**, and **SMS Alerts**.
5. **Pick Your App Theme (`Profile → Settings → Theme`):**
   - Choose **Light Mode**, **Dark Mode**, or **System Default**.
6. **Upload a Profile Photo (`Profile` tab):**
   - Tap the camera badge on your avatar to take a photo or choose & crop one from your gallery.

---

## Part 2: Understanding the Home Screen & Navigation

Once signed in, you have a **5-item Bottom Tab Bar**:
- **Home** — Your main dashboard with:
  - **Top Bar:** Time-based greeting (*Good Morning / Afternoon / Evening*), your first name, passenger rating, and live **Active Trip** / **Scheduled Trip** status badges (if you have ongoing or upcoming trips).
  - **Low Balance Banner:** Shown if your wallet balance is low.
  - **Live Map:** Shows your current area (or outstation preview when Outstation is selected).
  - **Location Card:** Displays your auto-detected **Pickup location** and the **Where to? (`+`)** button.
  - **4 Ride Mode Buttons:** **One Way**, **Round Trip**, **Outstation**, **Schedule**.
    - Tapping any mode updates the dashboard section below it (e.g., recent trips, nearby place categories like *Airport*, *Tech Parks*, *Spiritual*, *Beaches*, *Shopping*, *Dining*, *Parks*, *Museums*, *Heritage*, or popular outstation destinations).
  - **How to Book a Driver:** Visual 4-step summary (*Choose Service → Enter Locations → Select Driver → Confirm & Go*).
- **Service** — Service card for hiring a **Driver** (*"Your Car, Our trusted driver"*), plus quick access to **Help**.
- **Book Ride** *(Center Floating Blue Car Button)* — Instant shortcut to start a **One Way** booking from anywhere.
- **Activity** (`Ride History`) — Displays a badge count for active trips and lets you view **Upcoming**, **Completed**, and **Cancelled** trips.
- **Profile** — Central hub for **Rating**, **My Wallet**, **Bills & Reports**, **Activity**, **Refer and Earn**, **Help & Support**, and **Settings**.

---

## Part 3: How to Book a Ride — Step-by-Step in Detail

### Step 1: Open the Booking Screen
You can start a booking in any of four ways:
1. Tap **Where to?** (or the `+` button) on the **Home** location card.
2. Tap the center floating **Book Ride** car button in the bottom navigation bar.
3. Tap **Hire Now** on the **Service** tab and choose a destination.
4. Tap a popular category/destination card inside one of the **Home** ride mode tabs (e.g., an Airport or Outstation destination), which pre-fills your destination.

---

### Step 2: Choose Ride Type & Who Is Riding
At the top of the booking screen (`LocationSelection`):

1. **Select Ride Type (Top-Left White Pill Dropdown):**
   - **OneWay** — City point-to-point trip (must be under **4 hours**).
   - **RoundedTrip** — Driver picks you up, waits while you finish your work/visit, and drives you back.
   - **Outstation** — Intercity travel (**Outstation One Way** or **Outstation Round Trip**).
   - **Schedule** — Pre-book a ride for a future date and time.

2. **Choose Who Is Riding (Top-Right Pill — defaults to `Myself`):**
   - Keep **Myself** if the driver is driving you.
   - To book **For Someone Else**:
     1. Tap the top-right **Myself** pill to open the **"Who is this ride for?"** bottom sheet.
     2. Choose an existing saved contact (up to **5 saved contacts** are stored; tap the trash icon to delete one) **or** tap **Add New Contact**.
     3. Enter the rider's name and phone number (or pick from your phonebook). The trip will be marked as booked for that passenger.

---

### Step 3: Set Your Pickup & Destination Locations
Inside the main white/dark card:

1. **Pickup Location (`PICKUP`):**
   - By default, T2Drive auto-fills your **Current GPS Location** when the screen opens.
   - To change it, tap the **PICKUP** row to open the search modal:
     - **Use Current Location:** Fetch fresh GPS coordinates.
     - **Search Box:** Type any street, landmark, area, or full address (Google Places Autocomplete). If you enter a detailed address, a yellow confirmation box may verify the exact geocoded address before applying.
     - **Favourites / Recents:** Tap any saved Favourite or Recent location.
   - You can also tap **Set location on map** below the Continue button to pinpoint your pickup directly on the map.

2. **Drop-off Location (`DESTINATION` — "Where to?"):**
   - Tap **Where to?** to open the search modal:
     - Search any address/landmark via Google Places.
     - **If booking Outstation:** Browse curated **Popular Outstation Destinations** filtered by **All**, **Hill Stations**, **Coastal**, **Heritage**, **Pilgrimage**, **Cities**, or **Nature** (e.g., *Ooty*, *Pondicherry*, *Mysore*, *Coorg*, *Tirupati*, *Bangalore*), or open the **Outstation Map** to pick visually.
     - **Save a Location as a Favourite:** Tap the heart icon on a search result, name it (*Home*, *Work*, *Gym*, *Parent's House*, or a custom name — max **10 favourites**).
     - **Tap a Favourite Chip:** Any saved favourite shown under **FAVOURITES** on the booking screen can be tapped to immediately fill your Destination.

3. **Swap Pickup & Drop (`⇅`):**
   - Tap the circular swap button on the right side of the location card to flip Pickup and Destination instantly.

---

### Step 4: Set Trip Preferences & Schedule (By Ride Type)
Once Pickup and Destination are set, T2Drive automatically calculates the route **distance (km)** and **estimated duration (minutes)** and enforces ride-type rules:

#### A. If Ride Type is `OneWay`
- **4-Hour Limit:** One-Way trips must have an estimated duration of **under 4 hours (`240` minutes)**. If your route is `>= 4 hours`, an error displays: *"OneWay rides are limited to 4 hours. Please select Outstation."*
- **Live vs. Advance Booking:** By default, **Advance Booking** is **OFF** (driver arrives immediately). Toggle **Advance Booking ON** if you want to schedule it for later.

#### B. If Ride Type is `RoundedTrip`
- Under **Trip Preferences**, tap **Package Hours** *(Required)* and select:
  - `2 Hours`, `4 Hours`, `6 Hours`, `8 Hours`, or `12 Hours`.
- **Advance Booking** can be left OFF (Live now) or toggled ON (Scheduled).

#### C. If Ride Type is `Outstation`
- Under **Trip Preferences**, fill **both** required dropdowns:
  1. **Trip Type:** Choose **One Way** or **Round Trip**.
  2. **Package Hours:**
     - *If Outstation One Way:* `4 Hrs`, `6 Hrs`, `8 Hrs`, `10 Hrs`, `12 Hrs`, `14 Hrs`, `16 Hrs`, or `18 Hrs`.
     - *If Outstation Round Trip:* `12 Hrs`, `16 Hrs`, `20 Hrs`, `1 Day` (24h), `2 Days` (48h), `3 Days` (72h), `4 Days` (96h), or `5 Days` (120h).
- **Mandatory Schedule:** **Advance Booking** is automatically locked **ON** for all Outstation trips (cannot be disabled).

#### D. Setting Date & Time (Whenever `Advance Booking` is ON or `Schedule` is selected)
1. Tap **Date** and pick a date.
2. Tap **Time** and pick a pickup time.
3. **Scheduling Rules:**
   - **No past dates/times:** Minimum scheduling lead time is **30 minutes** from the current time.
   - **Maximum horizon:** You can schedule up to **30 days** in advance.

---

### Step 5: Enter Your Vehicle Details
Because a T2Drive driver drives **your car**, you must specify your vehicle in the **Vehicle Card** (`SearchableCarPicker`):

1. **Vehicle Brand & Model *(Required)*:**
   - Tap **"Search for your car (e.g., Hyundai Creta)"** to open the searchable car list grouped by brand.
   - Search by brand or model. If your car isn't listed, type its name and tap the **Custom Vehicle** entry at the bottom.
2. **Body Type:**
   - Auto-fills from your car model, or tap a chip to adjust: `Hatchback`, `Sedan`, `SUV`, `MUV`, or `Luxury`.
3. **Transmission:**
   - Select `MANUAL`, `AUTOMATIC`, or `SEMI-AUTO`.
4. **Fuel Type:**
   - Select `Petrol`, `Diesel`, `CNG`, `EV`, or `Hybrid`.
5. **Car Number Plate *(Optional)*:**
   - Enter your vehicle registration number (automatically converted to uppercase, e.g., `TN 01 AB 1234`).

> **Auto-Saved for Next Time:** Your vehicle details are automatically saved on your device so you won't need to re-enter them on future bookings.

Tap **Continue** (active once Pickup, Destination, Vehicle, and any required Package Hours / Trip Type / Date & Time are filled).

---

### Step 6: Review Trip Summary (Distance & Estimated Time)
After tapping **Continue**, the **Selection Screen** opens showing:
- **First Ride Offer Banner** *(if you signed up with a valid referral code and haven't used your discount yet)*: *"🎉 First Ride Offer Available"*.
- **TRIP DETAILS Card:**
  - **Distance** (in `KM`) and **Estimated Duration** (`Min` / `Hr Min`).
  - **Selected Vehicle Summary** (Model • Transmission • Fuel • Plate).
  - **Note:** *"Fare may vary based on actual traffic or route changes."*
- *(To edit anything on the previous screen, tap the top header bar `"BOOK FOR MYSELF"` / back arrow to return.)*

---

### Step 7: Choose Your Driver Category
Below Trip Details, T2Drive fetches live pricing for **3 Driver Categories** (with **Elite** pre-selected as Recommended):

| Category | Badge | Rating & Exp | Best Suited For |
| :--- | :--- | :--- | :--- |
| **T2Drive Normal** | `STANDARD` | `4.0+ ★` • `2+ Yrs Exp` | Everyday city commutes, local errands, hatchbacks & sedans (MT/AT). Most economical fare. |
| **T2Drive Elite** | `RECOMMENDED` | `4.7+ ★` • `5+ Yrs Exp` | Long highway trips, outstation, night drives, ghat roads, SUVs/MPVs. Priority dispatch. |
| **T2Drive Premium** | `VIP EXECUTIVE` | `4.9+ ★` • `10+ Yrs Exp` | Uniformed executive chauffeurs for luxury cars (BMW, Audi, Mercedes, Volvo), weddings & corporate VIP travel. |

**Helpful Tools on Each Card:**
- **Compare All** *(top-right pill)*: Opens a side-by-side comparison table across Target Trip Type, Rating, Experience, Vehicle Handling, Grooming, Dispatch Priority, and Navigation.
- **Allowance** *(green pill)*: Explains the **Base Ride Cost + Driver Allowance** (driver's return travel allowance for fair pricing).
- **Benefits & Eligibility Criteria**: Full breakdown of driver vetting, skills, and eligibility requirements.
- **Fare Breakdown**: Itemized view of the selected category's fare components.

---

### Step 8: Add Optional Tips & Apply Coupons
In the bottom sticky footer before booking:
1. **Add a Tip *(Optional)*:** Tap `+20`, `+30`, or `+40` to add an optional tip to the driver's allowance (tap the same chip again to remove it).
2. **Apply an Offer / Coupon *(Optional)*:**
   - Tap **Offers** to open the **Apply Coupon** modal.
   - Either type a promo code manually and tap **Apply**, or tap any available coupon card from the list.
   - The discount is immediately deducted from the displayed fare.
   - *(Note: The **Cash** indicator shows pay-on-completion mode; your actual payment method—UPI, Wallet, or Cash—is chosen at Checkout after the ride.)*

---

### Step 9: Confirm & Create Your Booking
Tap the blue button at the bottom: **`Book Normal Driver`** / **`Book Elite Driver`** / **`Book Premium Driver`**.
- The app creates your trip, joins the real-time trip room, and navigates immediately to the **Trip Screen**.

---

## Part 4: What Happens After You Book (Full Trip Lifecycle)

### 4.1 If You Booked a Scheduled / Outstation Ride
1. You land on the **Scheduled Waiting Screen** confirming your booking details, ride type, trip code, and scheduled pickup date/time.
2. You can return to the Home screen anytime — your upcoming booking stays accessible from:
   - The **Scheduled Trip Badge** at the top right of the Home screen, or
   - **Activity → Upcoming**.
3. **Editing or Cancelling Before Pickup:** Open **Activity → Upcoming**, tap the ride, and edit **Pickup**, **Drop**, **Date/Time**, **Ride Type**, or **Vehicle**, or **Cancel** the booking.
4. When your scheduled pickup time approaches and goes live, the trip transitions into driver dispatch and live tracking.

---

### 4.2 Finding Your Driver (Live Search & 5-Stage Radius Expansion)
For live bookings (`REQUESTED`):
1. The **Searching for Driver** sheet displays over the route map.
2. T2Drive searches nearby drivers in **5 expanding radius stages** over **5 minutes (`300` seconds)**:
   - Stage 1 (`5:00–4:00`): `1 km`
   - Stage 2 (`4:00–3:00`): `3 km`
   - Stage 3 (`3:00–2:00`): `5 km`
   - Stage 4 (`2:00–1:00`): `7 km`
   - Stage 5 (`1:00–0:00`): `10 km`
3. **If no driver accepts within 5 minutes:**
   - A popup appears letting you **add an extra tip/allowance** and restart the search.
   - If no action is taken within the next **5-minute (`300s`) countdown**, the booking auto-cancels due to wait time.
4. You can tap **View cancellation policy** or **Cancel Request** at any time while searching.

---

### 4.3 Driver Assigned, En Route & Arrival (Your 4-Digit Trip OTP)
Once a driver accepts (`ACCEPTED` → `ARRIVING` → `ARRIVED`):
1. **Live Map Tracking:** Watch your driver's live location moving toward your pickup point with a live **ETA** (in minutes).
2. **Driver Profile Card:** Verify your driver's **Name**, **Verified badge**, **Rating**, **Total Rides**, and **Photo**.
3. **Contact & Share Tools:**
   - **Call** *(phone icon)*: Dial the driver directly.
   - **Chat** (`ChatScreen`): Message the driver inside the app.
   - **Share Location**: Send your exact pickup coordinates to the driver.
   - **Share Trip**: Share driver name, vehicle info, pickup/drop, and live tracking URL (`https://t2drive.in/trip/share/...`) via WhatsApp/SMS/etc.
4. **4-Digit Trip Start OTP (`Share OTP with Driver`):**
   - When the driver arrives (`ARRIVED`), read out the **4-digit OTP** displayed on your screen.
   - The driver enters this OTP on their app to start the ride (never share it before verifying the driver is with you at your car).

---

### 4.4 During the Ride (Live, Waiting, Day Halt & Return)
1. **`VERIFICATION_PENDING` → `LIVE`:** Once the OTP is verified, your ride goes **LIVE** with real-time map tracking toward your destination.
2. **Round-Trip & Outstation States:**
   - **`WAITING` (`RoundTripWaitingView`):** At your destination on a Round Trip, the driver waits with a live waiting timer until you are ready to head back.
   - **`DAY_HALT` (`DayHaltWaitingView`):** On multi-day Outstation Round-Trips, shows overnight halt status until the next leg begins.
   - **`RETURN_STARTED` (`ReturnStartedView`):** Live tracking during the return leg back to your origin.
3. **Trip Options (`⋮` button on bottom sheet):** Available after driver assignment to **View Cancellation Policy** or initiate a **Mid-Trip Cancellation**.

---

### 4.5 Using the Emergency SOS & Safety Toolkit
During any active phase (`ACCEPTED`, `ARRIVING`, `ARRIVED`, `LIVE`, `WAITING`, `DAY_HALT`, `RETURN_STARTED`), tap the red **SOS** button at the top of the Trip screen to open the **Safety Toolkit**:
- **Emergency SOS** *(top pill)*: Immediately sends an SOS alert to T2Drive's emergency system for your trip.
- **Call Police**: Confirms and dials **112**.
- **Share Trip**: Generates your live tracking link (`t2driveapp://trips/<trip_id>`).
- **Safety Line**: Connects you with T2Drive's safety support team.
- **Report Issue**: Report unsafe driving or concerns.
- **Trusted Contacts**: Tap any saved emergency contact to immediately open an SMS pre-filled with your destination and live tracking link (or tap **+ Add New** to add contacts).

---

### 4.6 Cancelling a Ride (Pre-Trip & Mid-Trip)
- **Before Pickup (`REQUESTED`):** Tap **Cancel Request** → choose a reason (*Driver is too far away*, *Wait time is too long*, *Mistake in pickup/drop address*, *Found another ride*, *Changed my mind*) → confirm.
- **After Driver Assigned / Mid-Trip:** Tap `⋮` (**Trip Options**) → choose a reason (*Unsafe driving*, *Driver behavior*, *Vehicle condition*, *Wrong route*, *Feeling unwell*, *Change plans*, *Taking too long*, *Vehicle mismatch*, *Fare concern*, *Found alternative*, *Other*) → confirm.

---

## Part 5: Payment, Rating & Invoices

### 5.1 Destination Reached & Checkout
1. When you reach your destination (`DESTINATION_REACHED` / `RETURN_REACHED`), the **Destination Reached** (`RideClosurePreview`) screen displays:
   - Pickup & Drop addresses, Distance, Duration, Driver details, **Total Fare**, and any applied coupon discount.
2. Tap **Proceed to Payment** to open **Checkout**:
   - **Referral First-Ride Discount:** Automatically checked and applied if you are eligible.
   - **Select a Payment Method:**
     1. **UPI Apps (`Google Pay`, `PhonePe`, `Paytm`, `Other UPI App`):** Opens your selected UPI app directly and automatically verifies the transaction with your bank (S2S polling).
     2. **T2Drive Wallet:** Uses your wallet balance and asks for your **4-digit Wallet PIN** to authorize payment.
     3. **Cash:** Pay the driver directly in cash. Once the driver marks payment received on their app, Checkout automatically advances to Payment Success.
3. After payment succeeds, **Payment Success** transitions to **Ride Completed**.

---

### 5.2 Rating Your Driver & Downloading Your Invoice
On the **Ride Completed** (or **Rating**) screen:
1. **Rate Your Driver:** Tap **1 to 5 stars**, optionally write feedback, and submit (or skip).
2. **Invoice Options:**
   - **View / Download PDF Invoice** (`PDFViewerScreen`) — Opens your itemized trip receipt PDF.
   - **Send Invoice via Email** — Emails the PDF invoice to your registered email address.

---

## Part 6: Wallet, Billing Reports, Activity, Offers & Account Settings

- **My Wallet (`Profile → My Wallet`):**
  - Check balance, view month-over-month spending trend, set/change your **4-digit Wallet PIN**, **Add Money** via Razorpay, configure **Auto-Reload** (min `₹50`, triggers when balance drops below your threshold), view transaction details, and download/share a **PDF Wallet Statement**.
- **Bills & Reports (`Profile → Bills & Reports`):**
  - View **Daily** summaries, **Monthly** summaries (last 12 months), and searchable **Transactions** filtered by status (`PAID`, `PENDING`, `FAILED`, `REFUNDED`) and method (`WALLET`, `ONLINE`, `UPI`, `CARD`, `CASH`), plus **PDF export**.
- **Activity (`Activity` Tab):**
  - Browse **Upcoming**, **Completed**, and **Cancelled** trips, filter by **Date**, **Location**, or **Ride Type**, view **Ride Details**, or edit/cancel scheduled trips.
- **Offers (`Settings → Offers`):**
  - Browse active promo coupons and tap to copy codes.
- **Refer & Earn (`Profile → Refer and Earn`):**
  - Share your referral code via WhatsApp, Telegram, Email, or system share. Your friend gets **₹50 off** their first ride, and you earn **₹100** when they complete a ride.
- **Help & Support (`Profile → Help & Support` or `Settings → Support`):**
  - **Call Us**, **Email Us** (`support@t2drive.com`), browse **Ride / Driver / Payment FAQs**, or ask the **FAQ Chatbot**.
- **Delete Account (`Profile → Settings → Delete Account`):**
  - 5-step flow (*Info → Reason → OTP Verification → Confirm → Success*). Requires zero active rides and zero pending balances; provides a **30-day grace period** to restore via login, while retaining trip/payment records for 7 years per legal requirements.

---

## Part 7: Troubleshooting & Validation Quick Reference

| Message / Issue | Why It Happens | How to Resolve |
| :--- | :--- | :--- |
| **"Location permission denied"** | Device GPS permission is off for T2Drive. | Tap **ENABLE IN SETTINGS** and allow Location access, or tap **USE MANUAL LOCATION**. |
| **"You must be at least 18 years old"** | Entered DOB is under 18. | T2Drive accounts require users to be 18+. |
| **"OneWay rides are limited to 4 hours. Please select Outstation."** | Route travel time is `>= 240` minutes. | Switch the Ride Type dropdown from **OneWay** to **Outstation**. |
| **"Advance bookings can only be made up to 30 days..."** | Scheduled date is past or >30 days out. | Choose a date/time between **30 minutes from now** and **30 days ahead**. |
| **"You cannot disable advance booking..."** | Outstation trips require advance scheduling. | Keep Advance Booking enabled for all Outstation bookings. |
| **"T2Drive is currently available in India only"** | Tapped country code selector on Login/SignUp. | Enter a valid 10-digit Indian (`+91`) mobile number (cannot start with `0`). |
| **"Account is active on another device"** | Logged in on another phone (`DEVICE_CONFLICT`). | Confirm logging out of the other device to continue on this phone. |
| **"Too many attempts. Your account is locked for 5 minutes."** | Multiple incorrect OTP entries. | Wait 5 minutes before requesting a fresh OTP. |
| **"Insufficient Wallet Balance"** | Wallet balance is below the trip payable fare. | Top up your wallet via Razorpay or pay via UPI / Cash at Checkout. |
| **Offline / Network Banner** | Internet connection dropped. | Reconnect to Wi-Fi or mobile data so live maps, driver matching, and payments sync properly. |
