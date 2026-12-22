import type { Resource } from "../../shared/types";
export const resources: Resource[] = [
  {
    id: "vicemergency",
    name: "VicEmergency",
    url: "https://www.emergency.vic.gov.au/",
    category: "Public information",
    description: "Official Victorian emergency warnings and incidents.",
  },
  {
    id: "bom",
    name: "Bureau of Meteorology",
    url: "https://www.bom.gov.au/",
    category: "Weather",
    description: "Official forecasts, warnings, observations and radar.",
  },
  {
    id: "traffic",
    name: "VicTraffic",
    url: "https://traffic.transport.vic.gov.au/",
    category: "Public information",
    description:
      "Published road disruptions. Missing closures never imply accessibility.",
  },
  {
    id: "pocketbook",
    name: "CFA Pocketbook",
    url: "https://play.google.com/store/apps/details?id=au.com.cfa.pocketbook",
    category: "Member systems",
    description:
      "Official CFA app listing. For iPhone, find CFA Pocketbook in the App Store. Member access may be required.",
  },
  {
    id: "members",
    name: "CFA Members Online",
    url: "https://www.members.cfa.vic.gov.au/",
    category: "Member systems",
    description: "Official member portal. Authorised sign-in required.",
  },
  {
    id: "emcop",
    name: "EM-COP",
    url: "https://cop.em.vic.gov.au/",
    category: "Member systems",
    description:
      "Emergency Management Common Operating Picture. Authorised access only.",
  },
  {
    id: "fireweb",
    name: "FireWeb",
    url: "https://fireweb.ffm.vic.gov.au/Account/Login",
    category: "Member systems",
    description: "FFMVic FireWeb. Authorised access only.",
  },
  {
    id: "sas",
    name: "Supplementary Alerting Service",
    url: "https://sas.em.vic.gov.au/",
    category: "Member systems",
    description: "Official SAS website. Authorised access only.",
  },
  {
    id: "jobyyy",
    name: "Jobyyy",
    url: "https://jobyyy.net/",
    category: "Member systems",
    description:
      "External shortcut. No pager messages imported or logins automated.",
  },
  {
    id: "windy",
    name: "Windy",
    url: "https://www.windy.com/",
    category: "Weather",
    description:
      "External weather visualisation. Check model and update times.",
  },
  {
    id: "dea",
    name: "DEA Hotspots",
    url: "https://hotspots.dea.ga.gov.au/",
    category: "Mapping",
    description:
      "Geoscience Australia thermal detections. Not for safety of life decisions.",
  },
  {
    id: "firms",
    name: "NASA FIRMS",
    url: "https://firms.modaps.eosdis.nasa.gov/",
    category: "Mapping",
    description:
      "Satellite thermal detections and their observation timestamps.",
  },
  {
    id: "vicmap",
    name: "Vicmap Viewer",
    url: "https://vicmaptopo.land.vic.gov.au/",
    category: "Mapping",
    description: "Official Victorian topographic map viewer.",
  },
  {
    id: "avenza",
    name: "Avenza Maps",
    url: "https://www.avenza.com/avenza-maps/",
    category: "Mapping",
    description:
      "Separate offline mapping app; its own licences and prices apply.",
  },
  {
    id: "firemapper",
    name: "FireMapper",
    url: "https://www.firemapper.app/",
    category: "Mapping",
    description: "Separate mapping product; its own licences and prices apply.",
  },
  {
    id: "emergencyplus",
    name: "Emergency Plus",
    url: "https://www.emergencyplus.com.au/",
    category: "Public information",
    description: "Official Emergency+ app information.",
  },
  {
    id: "epa",
    name: "EPA Victoria air quality",
    url: "https://www.epa.vic.gov.au/check-air-and-water-quality",
    category: "Public information",
    description:
      "Official air monitoring, source limitations and update information.",
  },
];
