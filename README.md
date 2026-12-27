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
| `progress` | Construction progress: `updated` (text date), `pct`, `slabs` cast of `total`, `photo` (file in `img/`), and `milestones` as `[name, "done"/"now"/"next", note]` |
| `specs` | Specifications as `[category, [items]]` |
| `projects` | The developer's other projects: `t`, `loc`, `st` (`done` or `uc`), `note`, `img` (file in `img/`) |

You can also open the page with `?edit` at the end of the address, change things in **Edit details**, press **Copy settings** and paste the result into `config.json`. Without `?edit`, visitors never see the Edit button.

## Links to a view

Add `#tower`, `#residence`, `#penthouse`, `#arrival` or `#project` to the address.
