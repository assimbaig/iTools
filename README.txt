iTools — Free online tools

The directory includes 1,186 free tools across 21 main categories, including
107 additional formula calculators, two keypad calculators, 960 dedicated unit
conversions, 16 document/image/OCR tools and a daily-updated currency converter.
The desktop layout shows main categories, subcategories and results side by side.

Production files
  index.html
  style.css
  tools.js
  expansion.js
  documents.js
  currency.js
  keypad.js
  visuals.js
  app.js
  itools-logo.svg
  itools-icon.svg

Hostinger
Back up the existing site and confirm its serving directory in hPanel.
Upload the eleven production files together to a staging directory first.
Verify desktop and mobile category navigation, search, direct links, calculators,
and document downloads. Then publish the files together to the serving directory
and check the domain over HTTPS. Restore the previous files if release fails.

Dependencies and file processing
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
