iTools 100-tool release

Open index.html in a modern browser with the three adjacent assets. No account,
server-side runtime, database, or external API is required. Tool values are used
in the browser and are never added to shareable tool links.

Production files
  index.html
  style.css
  tools.js
  app.js

Hostinger
Back up the existing site and confirm its serving directory in hPanel.
Upload the four production files together to a staging directory first.
Verify search, category filters, calculator results, direct links, clipboard,
and keyboard access on desktop and mobile. Then publish the four files together
to the serving directory and check https://itools.live/ over HTTPS.
If the new release fails on the public site, restore the previous files.

Verification source
Run node verify.cjs to check the catalog, all 100 sample outputs, and six
invalid-input cases. The verification script is not needed in production.

The construction tools estimate quantities. Their outputs use the dimensions,
material factors, and assumptions shown in each tool.
