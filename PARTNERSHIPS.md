# iTools sponsorship pilot

Offer one four-week pilot in Engineering, Footing Estimate or Solar Roof Fit. Agree the placement, fee, dates, link, copy and reporting before scheduling. Quote the pilot after reviewing available traffic data. Track confirmed sponsorship revenue against the first USD 100 monthly target.

## Prepare the offer

1. Check the trailing 28 days for the proposed page using available analytics or hosting logs. Identify the date range and distinguish page views, clicks and enquiries when reporting. Share measured traffic only. The placement does not collect its own impressions or click data.
2. Choose a provider or supplier whose service fits the page. Agree a short factual call to action and the destination URL. Share aggregate reports if the agreed data is available.
3. For a single pilot, use the flat campaign fee as the first pricing model. Record the currency, billing period and what the fee covers.
4. Ask visitors to use the Partnerships page for inquiries. Its form prepares an email for them to send.

## Configure a confirmed sponsor

Add an entry to `sponsorPlacements` in `sponsors-config.js` under one of these zone names.

| Zone | Page |
|---|---|
| `engineering` | `/engineering.html` |
| `footing` | `/tools/footing-estimate.html` |
| `solar` | `/tools/solar-roof-fit.html` |

Use `name` (up to 80 characters), `description` (up to 180 characters), an approved `url` using HTTPS, and `start` and `end` dates as `YYYY-MM-DD` in UTC, inclusive. Missing and expired entries are hidden. Placements render below tool content with a paid sponsorship label.

Keep the `ads.txt` publisher record at the site root. For a future AdSense rollout, verify the site’s status in AdSense and review applicable consent requirements with Google’s [publisher guidance](https://support.google.com/adsense/answer/13554116) before adding an ad script.

## Verify before releasing a placement

- Run `node verify-partnerships.cjs`.
- Check the label, approved destination, dates and positioning on mobile and desktop.
- Verify calculator controls, keyboard navigation and result exports.
- Check the live `ads.txt` record after deployment.
