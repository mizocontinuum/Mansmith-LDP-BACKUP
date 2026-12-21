# Mansmith Executive 3D Showcase (`mansmith_v2`)

Pure frontend Odoo Website module structure for Mansmith and Fielders, Inc. — ready to copy manually into your Odoo `addons/` folder while still running live in the preview server.

## Odoo Module Structure

```text
mansmith_v2/
├── __init__.py
├── __manifest__.py
├── controllers/
│   ├── __init__.py
│   └── main.py                  # Serves /mansmith with bundled HTML templates
├── views/
│   └── website_templates.xml    # QWeb page template & Website menu item
└── static/
    ├── lib/
    │   └── three/
    │       └── three-studio-vendor.js
    └── src/
        ├── css/
        │   └── mansmith.css
        ├── doc/
        │   └── Mansmith_-_Who_We_Are_3fb031ca.pdf
        ├── img/                 # All site images, slides, book covers & media/
        ├── js/
        │   ├── app.js           # Pure browser ES module entry point
        │   ├── core/            # Lightweight reactive UI runtime
        │   ├── data/            # Catalog data
        │   ├── services/        # Client-side localStorage store & motion utilities
        │   ├── stage3d/         # Three.js WebGL 3D stages
        │   └── components/      # Modular ES JS components (00_layout .. 08_privacy_policy)
        └── templates/           # Modular HTML templates (00_layout .. 08_privacy_policy)
```

## Manual Odoo Setup

1. Copy the entire `mansmith_v2/` folder into your Odoo custom addons path.
2. Restart Odoo, update the Apps list, and install **Mansmith Executive 3D Showcase** (`mansmith_v2`).
3. Visit `/mansmith` on your Odoo website (a **Mansmith Showcase** menu link is added automatically).

## Local Preview Scripts

- `npm run dev` — Serves `mansmith_v2/` directly on port 3000
- `npm run build` — Outputs a standalone static frontend build to `dist/`
- `npm run lint` — Type-checks with TypeScript
