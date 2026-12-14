# Data Sources and Content Policy

## Status

Static v1 data is implemented under `apps/mobility-concierge/data/`. The records are
curated, dated and source-linked. They are not live data.

## Scope

Implemented data covers:

- eight published Sajha short routes;
- seven Kathmandu Valley heritage destinations;
- source records with authority levels and supported claims for route and fee provenance;
- separate heritage-site and museum fee reports.

The release does **not** claim or provide live tracking, real-time schedules, live fares,
travel times, confirmed transfers, ticket availability, purchasing, payments or
bookings.

## Sources

| Source id | Publisher | Authority | URL | Date policy |
| --- | --- | --- | --- | --- |
| `sajha-short-routes` | Sajha Yatayat | `official_operator` | <https://sajhayatayat.com.np/short-routes/> | No exposed source date; retrieval date 2026-12-13. |
| `ntb-heritage-fees` | Nepal Tourism Board | `government_aggregator` | <https://ntb.gov.np/plan-your-trip/before-you-come/heritage-site-entry-fees> | Reported aggregate; retrieval date 2026-12-13. |
| `patan-museum-fees` | Patan Museum | `official_site` | <https://patanmuseum.gov.np/content/36/2020/61667565> | Source date 2025-09-18; fee effective 2025-09-17. |
| `bhaktapur-entry-fee` | Bhaktapur Municipality | `municipal_government` | <https://infobhaktapur.com/information/tourist-entry-fee/> | Source date 2025-07-17. |
| `pashupati-official` | Pashupati Area Development Trust | `official_site` | <https://pashupati.gov.np/> | Visitor rules and puja rates; no matching fee table found. |
| `changu-entry-fee-report` | RSS via OnlineKhabar English | `secondary_reporting` | <https://english.onlinekhabar.com/changunarayan-temple-welcomes-more-than-31000-tourists.html> | Source date 2025-07-31. |
| `unesco-kathmandu-valley` | UNESCO World Heritage Centre | `international_heritage_body` | <https://whc.unesco.org/en/list/121> | Heritage-property context only. |

### Authority levels

- `official_operator`: the organization that publishes and operates the route service.
- `government_aggregator`: a government source that aggregates amounts supplied by site authorities.
- `official_site`: the official site of the institution that manages the destination or museum.
- `municipal_government`: the municipal government responsible for the fee.
- `secondary_reporting`: a news report or third-party account, not the fee-setting authority.
- `international_heritage_body`: a source used for heritage-property context, not fees.

### Supported claims

- `sajha-short-routes`: published route names and stop order for the eight short routes.
- `ntb-heritage-fees`: reported heritage-site amounts for the seven destinations and the museum-only scope of Nepalese Patan fees.
- `patan-museum-fees`: Patan Museum one-door entrance fees effective 2025-09-17.
- `bhaktapur-entry-fee`: Bhaktapur entry amount, seven-day extension and multiple-entry pass rules.
- `pashupati-official`: PADT visitor rules, main-sanctum access and separate puja rates.
- `changu-entry-fee-report`: secondary 2025 report of Changu Narayan foreign NPR 400 and SAARC NPR 300 amounts.
- `unesco-kathmandu-valley`: UNESCO World Heritage context for the seven monument zones.

## Data rules

Every record includes:

- a stable ID and human-readable name;
- the route stop list or destination summary;
- source ids;
- a retrieval date;
- a source date only when the source exposes one;
- an authority level and a non-empty list of supported claims for each source;
- notes for uncertainty, conflicts and limitations.

A fee amount may be `null` when the cited source does not support a value for that
category. A null amount is rendered as `Unknown`; it is never rendered as `Free` or
`NPR 0`.

Route order is reproduced from the source. The catalog does not add distance, geometry,
schedules, frequencies, fares, travel times or reverse-service claims.

Fee records use a status:

| Status | Meaning |
| --- | --- |
| `verified` | The amount is attributed directly to the publisher's own fee page. |
| `reported` | An aggregate source reports the amount; confirm at the site. |
| `combined_with_museum` | The source describes a combined heritage-and-museum ticket. |
| `conflicting` | Sources disagree, or a secondary report conflicts with an aggregate source. |
| `unknown` | No amount is asserted for that category. |

## Known conflicts and gaps

- **Bhaktapur:** The official Bhaktapur page reports NPR 2,000 (US$15) for foreign
  nationals effective 2025-07-17. Nepal Tourism Board reports NPR 1,800 (US$18). Both
  reports are preserved as conflicting.
- **Patan:** Nepal Tourism Board describes a combined Patan Durbar Square ticket including
  Patan Museum, but states that Nepalese entry fees apply only to Patan Museum. The
  combined Nepali amount is stored as `null` and rendered as `Unknown`. Patan Museum
  separately publishes its own entrance fees. The records remain separate.
- **Pashupatinath:** Nepal Tourism Board reports the entry amounts. The official PADT site
  confirms that non-Hindu visitors may not enter the main sanctum, that the ghats are open
  to all, and that puja rates are separate. It does not publish a matching entry-fee
  table, so the entry amount remains status `reported`.
- **Changu Narayan:** Nepal Tourism Board reports NPR 300 foreign / NPR 100 SAARC. A
  2025-07-31 RSS report published by OnlineKhabar reports NPR 400 foreign / NPR 300
  SAARC. No official municipal fee page was located. The second source is recorded as
  `secondary_reporting`, and both reports remain under status `conflicting`.
- **Opening hours and accessibility:** not verified for this release.

## Source-date policy

A `source_date` is stored only when the source exposes a publication, update or effective
date. Otherwise `source_date` is `null` and `retrieved_date` records when this project
checked the source. A retrieval date is not a claim that the source changed on that date.

## Prohibited data

- Live vehicle positions, predictions or dispatch data.
- Schedules presented as confirmed timetables.
- Personal data, visitor queries, contact details or model keys.
- Ticket availability, booking references or payment data.
- Data from the Desktop bus route finder.
- A copied third-party dataset unless its redistribution terms permit it.

## Review checklist

- [x] Each record has a stable ID.
- [x] Each source has a URL, retrieval date, authority level and supported claims.
- [x] Conflicts and uncertainty are labeled.
- [x] Unknown amounts are stored as `null` and rendered as `Unknown`.
- [x] Heritage and museum fees are separate.
- [x] No live, booking or payment claim is made.
- [x] No personal data or secret is present.
- [ ] Re-check fee sources before a public deployment.
