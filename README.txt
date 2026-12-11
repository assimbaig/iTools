iTools — Free online tools

The directory includes 1,332 free tools across 21 main categories, including
107 additional formula calculators, two keypad calculators, 960 dedicated unit
conversions, 22 document/image/OCR tools and a daily-updated currency converter.
The homepage introduces five tool collections and searches the dedicated directory.
The directory shows main categories, subcategories and results side by side on desktop.

Stage 2
  Edit guide-data.js, then run node build-guides.cjs to rebuild guide pages,
  directory routes, BOQ mappings, engineering links and both sitemaps.
  Run node verify-guides.cjs and the existing verify*.cjs tests.
  Change lastmod on substantive edits only. Keep the sponsor slot hidden until
  a separate advertising and consent rollout is approved.

Foundation and earthwork
  Run node build-foundation.cjs after modifying foundation-model.js.
  Run node verify-foundation.cjs to verify examples and BOQ transfers.

Reinforcement and concrete
  Run node build-reinforcement.cjs after modifying reinforcement-model.js.
  Run node verify-reinforcement.cjs for quantity, schedule and transfer checks.

Masonry, finishes and interiors
  Run node build-finishes.cjs after modifying finishes-model.js.
  Run node verify-finishes.cjs for quantity and transfer checks.

Roads and infrastructure
  Run node build-roads.cjs after modifying roads-model.js.
  Run node verify-roads.cjs for quantity and transfer checks.

Electrical, mechanical and solar estimates
  Run node build-services.cjs after modifying services-model.js.
  Run node verify-services.cjs for example, validation and transfer checks.

Project management and commercial estimating
  Run node build-project.cjs after modifying project-model.js.
  Run node verify-project.cjs for worked examples and validation.
  Price a fully rated BOQ as a tender to prefill direct costs and currency.

Finance and business estimates
  Run node build-finance.cjs after modifying finance-model.js.
  Run node verify-finance.cjs for example, validation and schedule checks.

PDF, OCR and document tools
  Run node build-document-catalog.cjs and node build-document-pages.cjs
  after editing document tool definitions. Run node verify-documents-stage.cjs.

Arabic and Urdu pages
  Run node build-locales.cjs after editing locale copy or rebuilding the
  English footing, solar or loan pages. Publish both language folders.

Partnerships
  Run node build-partnerships.cjs after rebuilding the Engineering hub,
  homepage, footing estimate or solar roof fit to restore sponsorship markup.
  See PARTNERSHIPS.md for placement configuration and testing.

Tool Finder
  Run node verify-tool-discovery.cjs to check the local request matching,
  localized workflows and case-sensitive unit searches.

Tool ticker and compact site map
  Run node build-compact-sitemap.cjs after editing sitemap.xml to refresh
  the grouped HTML site map. Run node build-tool-ticker.cjs after rebuilding
  English or localized pages that include the moving tool bar.

Production files
  tool-ticker.css
  tool-ticker.js
  compact-sitemap.css
  compact-sitemap.js
  tool-finder.html
  tool-finder.js
  tool-finder.css
  tool-discovery.js
  partnerships.html
  partnerships.css
  partner-inquiry.js
  sponsors-config.js
  sponsors.js
  ar/
  ur/
  localized.css
  localized-number.js
  localized-page.js
  document-page.js
  pdf-organizer.js
  documents-stage.css
  Tool pages listed in document-routes.json
  finance-model.js
  finance-page.js
  finance.css
  New tool pages listed in finance-routes.json
  project-model.js
  project-page.js
  project.css
  New tools pages listed in project-routes.json
  services-model.js
  services-page.js
  services.css
  New tools pages listed in services-routes.json
  roads-model.js
  roads-page.js
  roads.css
  New tools pages listed in roads-routes.json
  finishes-model.js
  finishes-page.js
  finishes.css
  New tools pages listed in finishes-routes.json
  reinforcement-model.js
  reinforcement-page.js
  reinforcement-view.js
  reinforcement-handoff.js
  reinforcement.css
  bbs.js
  New tools pages listed in reinforcement-routes.json
  foundation-model.js
  foundation-page.js
  foundation-view.js
  foundation.css
  New tools pages listed in foundation-routes.json
  tools/isolated-footing.html
  isolated.js
  isolated-model.js
  isolated.css
  ads.txt
  guide-links.js
  guide-model.js
  guides.js
  guides.css
  takeoff.js
  All 34 generated tools/*.html pages listed in guide-routes.json
  index.html
  directory.html
  engineering.html
  documents.html
  calculators.html
  converters.html
  everyday.html
  navigation.css
  home-entry.js
  boq.html
  boq.css
  boq.js
  boq-handoff.js
  style.css
  palette.css
  palette.js
  home-layout.css
  tool-layout.css
  estimate-pages.css
  estimate-pages.js
  tools/rebar-weight.html
  tools/concrete-volume.html
  tools/excavation-volume.html
  tools.js
  expansion.js
  document-catalog.js
  documents.js
  currency.js
  keypad.js
  visuals.js
  app.js
  itools-logo.svg
  itools-icon.svg
  about.html
  contact.html
  terms.html
  privacy.html
  robots.txt
  sitemap.html
  sitemap.xml
  llms.txt
  index.md
  webmcp.js
  ticker.js
  .htaccess
  representation.php
  mcp.php
  .well-known/mcp/.htaccess
  .well-known/mcp/server-card.json
  .well-known/mcp/server-card.schema.json

Hostinger
Back up the existing site and confirm its serving directory in hPanel.
Upload the production files together before testing on staging, including the
two .htaccess files and the nested .well-known directory. If the destination
already has .htaccess rules, merge the iTools rules with them and keep unrelated
hosting settings. The homepage is static for ordinary visits. Markdown
negotiation and remote MCP require a PHP-enabled Apache or LiteSpeed hosting
target, with rewrite and response-header directives allowed. Check that the CDN
does not serve cached HTML for Markdown requests or vice versa.
Verify desktop and mobile category navigation, search, direct links, calculators,
and document downloads. Then publish the files together to the serving directory
and check the domain over HTTPS. Restore the previous files if release fails.

Dependencies and file processing
After editing documents.js, run node build-document-catalog.cjs and include
the generated document-catalog.js with the deployment. Document processing
code loads on the first document run. Calculator visualizations load after
the first successful result.
The calculator directory has no external runtime dependency. PDF tools,
DOCX extraction and OCR load versioned libraries on demand from jsDelivr.
OCR also downloads model assets and language files. Document and image files
are processed in the browser. Internet is needed for first use of these engines.
The site does not send user files to a processing API. The currency converter
requests daily rates from the open-source Currency API.

Verification
Run node verify.cjs and node verify-expansion.cjs. These files are for development
and are not needed in the hosting directory.

The construction tools estimate quantities using the inputs and assumptions shown
in each tool. Unit factors follow NIST SP 330 and NIST Handbook 44.

The Construction BOQ builder exports editable XLSX formulas and a paginated
PDF report. Export engines load on demand and estimates stay in the browser.

Agent discovery verification
Run python3 verify-agent.py https://YOUR-STAGING-DOMAIN against staging after
deployment, and run it again against https://itools.live after publication.
The script checks response types and headers, crawl files, page metadata,
accessible links, and the remote MCP handshake and tools.
The sitemap entries are full HTML pages. Calculator and converter links
using /#slug are client-side views of the homepage. Update a URL's sitemap
lastmod date when its content, metadata or structured data changes
significantly. Use the date of the change, and leave unchanged URLs alone.
WebMCP can search the browser catalog and calculate a percentage. The separate
remote service at /mcp.php provides the featured links and percentage tools.
The server card follows the proposed SEP-1649 format and points to a local
schema for the fields this site publishes. WebMCP availability depends on the
browser. The proposed robots.txt policy permits search and signals
ai-train=no. It does not specify an ai-input preference.

Run node verify-webmcp.cjs to check the WebMCP adapters with simulated browser
APIs. For native verification use a compatible Chromium with WebMCP enabled.
A browser without WebMCP support will continue to show the interactive site,
with no WebMCP tools registered.

Send to BOQ transfers dimensions from the three standalone calculators. Enter
a unit rate in the worksheet to price each imported line. Worksheet edits are
kept in session storage where available, so you can use the linked calculators
in the same tab and return to the draft. No estimate data is sent to a server.
