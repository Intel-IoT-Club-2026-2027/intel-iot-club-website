# Website Content & Asset Tasks (3-Person Split)

> **Important Rules Before Starting**
> 1. **Use the Club Report PDF** shared in the group for all real event details, photos, posters, faculty coordinator emails, and social links.
> 2. **DO NOT edit `content/team.json` using Page 18 of the PDF.** Page 18 lists the old Core Team. Our 2026–2027 leadership team is already set and must not be overwritten.
> 3. After making your changes, run `pnpm lint ; pnpm build ; pnpm typecheck ; pnpm verify:docs` in PowerShell and make sure everything passes before pushing.

---

## Person 1 — Real Events & Event Photos (`/events`)

**Goal:** Replace the placeholder/future 2026 events in `content/events.json` with the **5 real events from the PDF**, and extract the real photos/posters from the PDF so `/events` shows actual club work.

### Tasks
1. **Extract event photos & posters from the PDF** and save them inside a new `events` folder under `public/images`:
   - **SmartCityX – The AIoT Hackathon** (PDF pages 2–3): Save the breadboard prototype photo (p. 2) and/or hackathon poster (p. 3) as `smartcityx.jpg` / `smartcityx-poster.jpg`.
   - **Wokwi Simulator Workshop (Wokwi Verse)** (PDF pages 4–6): Save a workshop screenshot (p. 4 or p. 5) or poster (p. 6) as `wokwi-workshop.jpg`.
   - **AIoT Workshop – ESP32 & ESP32-CAM Hands-On-Workshop** (PDF pages 7–10): Save a classroom/group photo (p. 7, p. 8, or p. 9) or AIoT DeployX poster (p. 10) as `aiot-esp32-workshop.jpg`.
   - **ESP Nexus – ESP32 Communication Workshop** (PDF pages 11–14): Save a classroom/group photo (p. 11, p. 12, or p. 13) or ESP Nexus poster (p. 14) as `esp-nexus.jpg`.
   - **AR with IoT Workshop (ARcade)** (PDF pages 15–17): Save the hands-on workshop photo (p. 15) or ARcade poster (p. 17) as `ar-iot-workshop.jpg`.
   - *Make sure every photo matches its exact event — do not mix up hackathon and workshop images.*

2. **Update `content/events.json`** with the 5 real events from the PDF (set `"status": "concluded"` for past 2025 events, and add `"image"` pointing to the saved event photo/poster if supported by `src/components/EventCard.tsx` / `src/app/events/page.tsx`):
   - **SmartCityX – The AIoT Hackathon** — Date: `15 July 2025`, Mode: `Hybrid (Online + Offline Deployment)`, Participants: `123 Teams (446 students)`, Resource Person: `Sreeaswin R`, Summary from PDF p. 2.
   - **Wokwi Simulator Workshop (Wokwi Verse)** — Date: `14 July 2025`, Time: `8:00 PM`, Mode: `Online (Microsoft Teams)`, Resource Person: `Subarni M`, Summary from PDF p. 4.
   - **AIoT Workshop – ESP32 & ESP32-CAM Hands-On-Workshop** — Date: `17 July 2025`, Time: `1:30 PM – 4:30 PM`, Venue: `AB2 - E405`, Mode: `Offline`, Resource Persons: `Vaishak T, Aditya Menon`, Participants: `30 Students`, Summary from PDF p. 7.
   - **ESP Nexus – ESP32 Communication Workshop** — Date: `24 July 2025`, Time: `10:30 AM – 1:30 PM`, Venue: `AB2 - E405`, Resource Persons: `Vishal M, Mugilan, Sreeaswin R`, Participants: `27 Students`, Summary from PDF p. 11.
   - **AR with IoT Workshop (ARcade)** — Date: `7 August 2025`, Time: `10:30 AM – 1:00 PM`, Venue: `AB2 - E405`, Resource Person: `Senurettika`, Participants: `25 Students`, Summary from PDF p. 15.

3. **Verify `/events` in browser:** Check `src/app/events/page.tsx` and `src/components/EventCard.tsx` to make sure event images/posters render cleanly with no broken image links.

---

## Person 2 — Wing Banner Images (`/wings`)

**Goal:** `AI & Software` already has a banner image (`public/images/wings/ai-software.png`), while `Physical AI` and `PR` currently show an empty camera placeholder. Generate clean, relevant banner images for those two wings and wire them into `content/wings.json`.

### Tasks
1. **Generate 2 wing banner images** (matching the clean, modern tech aesthetic of `public/images/wings/ai-software.png`, landscape ~16:9 / 1200×400 ratio):
   - **Physical AI Wing:** Hardware/embedded/robotics visual (e.g., ESP32 microcontroller, edge sensors, robotic arm/rover, circuit traces in dark teal/slate palette). Save as `physical-ai.png` inside `public/images/wings/`.
   - **PR Wing:** Technical events, hackathons, community, and design/outreach visual (clean minimalist geometric/tech showcase theme in dark teal/slate palette, no garbled AI text). Save as `pr.png` inside `public/images/wings/`.

2. **Wire the images into `content/wings.json`:**
   - In the `"physical-ai"` object, add: `"image": "/images/wings/physical-ai.png"`
   - In the `"pr"` object, add: `"image": "/images/wings/pr.png"`

3. **Verify `/wings` in browser:** Confirm all three wings (`AI & Software`, `Physical AI`, `PR`) display crisp banners with no distortion or cropping issues in `src/components/WingCard.tsx`.

---

## Person 3 — Faculty Coordinators & Official Club Links (`/contact`, Footer, `/join`)

**Goal:** Add the real Faculty Coordinators and official social/Linktree links found in the PDF (pages 1, 3, and 18) without modifying the 2026–2027 student leadership in `content/team.json`.

### Tasks
1. **Add Faculty Coordinators to `src/app/contact/page.tsx`** (in the right-hand `Official Channels` / info sidebar):
   - **Dr. Anbazhagan Mahadevan** — CSE, Faculty Coordinator (`m_anbazhagan@cb.amrita.edu`)
   - **Dr. Anantha Narayanan V** — CSE, IoT Lab Faculty Incharge (`v_ananthanarayanan@cb.amrita.edu`)

2. **Add Official Social & Linktree Links** (from PDF p. 3 / p. 10 / p. 14):
   - **Instagram:** `@inteliotclub` (`https://www.instagram.com/inteliotclub/`)
   - **Linktree:** `https://linktr.ee/inteliotclub`
   - Update `src/components/SocialLinks.tsx` (used in `src/components/Footer.tsx`) to include Instagram and Linktree alongside GitHub, and replace any placeholder `https://www.linkedin.com` link if the club's real LinkedIn URL is available (or remove the generic placeholder).
   - Also list Instagram (`@inteliotclub`) and Linktree (`https://linktr.ee/inteliotclub`) in the sidebar of `src/app/contact/page.tsx`.

3. **Check `/join` (`src/app/join/page.tsx`):**
   - If the club uses Linktree (`https://linktr.ee/inteliotclub`) or a Google Form for inductions/registrations, link the Join button/section clearly to it.

4. **Reminder:** **Do NOT change `content/team.json`** using Page 18 of the PDF — those were the previous cycle's core team members.
