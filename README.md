# Saanjh Residences explorer

An interactive sales demo for a seafront residential tower: pick a floor on the tower, step into a cutaway of the residence, open the measured floor plan, slide from afternoon to night, see the view from each floor, open 360° room views, browse the penthouse and arrival court, read the specifications, construction progress and the developer's track record, and book a viewing on WhatsApp.

Everything shown (project, prices, plans and images) is sample content. The images are AI-generated and match no real building or approved plan.

## Change the details for every visitor

Edit `config.json`:

| Key | Meaning |
| --- | --- |
| `name`, `loc`, `brand` | Project name, location, developer or broker |
| `base` | Price of the floor 6 residence, in crore (each floor above adds 0.12) |
| `ph` | Penthouse price, in crore |
| `wa` | Sales WhatsApp number with country code, e.g. `919820000000`. Empty keeps enquiries in demo mode |
| `status` | Each floor (6 to 27, and 29 for the penthouse): `avail`, `hold` or `sold` |
| `rera` | MahaRERA registration number, shown on the Project tab. Empty shows a placeholder line |
| `progress` | Construction progress: `updated` (text date), `pct`, `slabs` cast of `total`, `photo` (file in `img/`), `sample` (`true` labels the photo as an AI sample; remove it for a real site photo), and `milestones` as `[name, "done"/"now"/"next", note]` |
| `specs` | Specifications as `[category, [items]]` |
| `materials` | Materials and brands. Each entry: `cat` (group), `m` (material), `b` (brand), `g` (grade), `w` (where it goes), `st` (`used`, `ordered` or `planned`), `std` (Indian Standard, optional) and `doc` (optional `https://` link, or a file under `docs/`, for the bill or test certificate). An empty list hides the section |
| `projects` | The developer's other projects: `t`, `loc`, `st` (`done` or `uc`), `note`, `img` (file in `img/`) |

You can also open the page with `?edit` at the end of the address, change things in **Edit details**, press **Copy settings** and paste the result into `config.json`. Without `?edit`, visitors never see the Edit button.

## Links to a view

Add `#tower`, `#residence`, `#penthouse`, `#arrival` or `#project` to the address.

## Buyer insights (analytics and leads in a Google Sheet)

The site can record what visitors do (floors opened, rooms viewed in 360°, plans, view-by-floor and drone views, booking requests) and every enquiry, in a Google Sheet you own. `dashboard.html` turns that into charts. Until you connect a sheet, the dashboard shows clearly marked sample data.

1. Create a new, empty Google Sheet in the Google account that should own the data.
2. In the sheet, open **Extensions → Apps Script**, delete what is there, and paste all of `analytics/apps-script.gs`.
3. Change `KEY` at the top to a secret of your own. Do not put your real key in this repository.
4. **Deploy → New deployment → Web app**, with **Execute as: Me** and **Who has access: Anyone**. Approve the permission prompt.
5. Copy the web app URL (it starts with `https://script.google.com/macros/s/`) into `"analytics"` in `config.json` and commit.
6. Open `https://<your-site>/dashboard.html`, type your key and press **Connect**.

Visits made with `?edit` in the address are never counted. To stop counting your own phone or laptop, open **Edit details** and tick "Don't count my visits from this device".

Enquiries land in the sheet's **Leads** tab with name, mobile, unit and preferred day. Anyone with edit access to that sheet can see them, so share it carefully. Under India's DPDP Act you are responsible for using these details only to follow up on the enquiry.

## Drone views

Each residence card has **View from …**; in that window, **Drone 360° at this height** opens an aerial 360° at about 30, 61 or 95 metres. In this demo they are AI-made samples. On a live project they are drone shots taken on site at each height, which near airports needs DGCA permission through Digital Sky.

## Property dealer demo (`dealer/`)

A separate demo for brokers. `dealer/` shows the dealer's phone and the client's phone side by side; `dealer/dealer.html` is the dealer app alone; `dealer/c.html#...` is the link a client gets.

- There is no server. The chosen flats, client name and dealer name travel inside the link, after the `#`.
- Pages open in the same browser update each other live. From another phone, the client's answers come back as a WhatsApp message with a link that adds them to the dealer's dashboard.
- Clients, visits and added flats are stored only in the dealer's browser.
- All flats, prices and photos are samples. The photos are renders of 3D models. Listings are in `dealer/common.js`.

## 3D walkthrough, test version (`3d/`)

Tower, then floor, then a cutaway of the home, then four rooms, all from one 3D model of the 3 BHK plan. Movement runs live in the browser; when the camera stops in a room it fades to a 360° render of the same model.

- `3d/city.js` builds the neighbourhood round the tower (podium, roads, trees, sea front) from `assets/city.json` and the lit ground map `assets/city.webp`. It is invented, not a real place.
- `3d/app.js` is the viewer, `3d/assets/` holds the model, baked light and 360° renders, `3d/vendor/three.min.js` is three.js (MIT).
- Name, prices and floor status come from `config.json`. Open a floor directly with `3d/#22`.
- The view outside the windows is the AI-made drone panorama from the main site. The project is a sample.
