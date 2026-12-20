# 2026-12-21 — Monitoring-siblings consolidation plan (rank-2 groundwork)

## The swarm, honestly read

weather-radar (V3, pipeline state) already advertises Climate/Grid/Network/Aircraft
as absorbed domains. The siblings are all the same stack (Electron+React+Leaflet)
— this is an evolutionary swarm where consolidation is already half-done in practice
but never finished or recorded.

## Disposition per sibling

| sibling | verdict |
|---|---|
| vessel-tracker | fold → hub vessels/AIS domain. Verify feature parity first (what unique feeds?) |
| skywatch | fold → hub aircraft domain |
| grid-monitor | fold → hub grid domain |
| network-monitor | fold → hub network domain |
| climate-tracker | fold → hub climate domain — BUT it claims extras: buoys, Argo, CO2 moorings, lightning. Verify these exist in hub before archiving |
| unified-dashboard | ARCHIVE AS CAUTIONARY ARTIFACT — a previous consolidation attempt that itself became a sibling. The estate's repeat-offender pattern in one entity |
| osint-dashboard | NOT a weather-hub sibling — OSINT/threat-intel function. Belongs in the osint lane consolidation (osint-sentinel-workstation orbit), reassign |
| scam-radar | NOT a situational-awareness domain — anti-scam honeypot validator, genuinely different function. Same osint-lane reassignment |

## The consolidation mechanism (per estate doctrine)

1. Feature-parity evidence per fold: list sibling-unique feeds, confirm in hub or port them — measure don't assume
2. Archive shells only after parity verified — shells keep git bundles, registry state archived
3. The hub absorbs nothing it cannot maintain — seven half-domains are worse than four whole ones
4. osint pair reassigned to correct lane rather than force-folded — consolidation means correct scoping, not everything-in-one-pot

## The meta-lesson

unified-dashboard exists because someone already tried this once and the attempt
itself became clutter. The failure mode last time: consolidation as a NEW APP
instead of absorption into the strongest sibling. This time the hub already won
— the work is verification and honest archival, not building.
