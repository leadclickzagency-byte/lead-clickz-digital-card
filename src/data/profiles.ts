import sparcLines from './sparc-lines.json';
import { asset } from '../asset';

export type ProfileSlug = 'thomas' | 'tiffany';

export type SparcCaption = { at: number; text: string };

export type SparcLine = {
  /** Audio file in /public. Missing audio falls back to captions only. */
  audio?: string;
  captions: SparcCaption[];
};

export type LeadClickzSite = { label: string; blurb: string; url: string; logo: string };

const PRO: LeadClickzSite = { label: 'Pro', blurb: 'Home services', url: 'https://leadclickz.com/pro', logo: asset('/brand/products/pro.webp') };
const OCTANE: LeadClickzSite = { label: 'Octane', blurb: 'Auto shops', url: 'https://leadclickz.com/octane', logo: asset('/brand/products/octane.webp') };
const STUDIO: LeadClickzSite = { label: 'Studio', blurb: 'Artists & studios', url: 'https://leadclickz.com/studio', logo: asset('/brand/products/studio.webp') };

/** Lead Clickz's Google Business Profile review link (from "Ask for reviews" → Copy link). */
export const GOOGLE_REVIEW_URL = 'https://g.page/r/CcDLm5VUAjcQEBM/review';

/** Lead Clickz products, linked from every card. */
export const leadClickzSites: LeadClickzSite[] = [PRO, OCTANE, STUDIO];

export type LeadClickzProfile = {
  slug: ProfileSlug;
  name: string;
  firstName: string;
  title: string;
  /** Short credential for headlines, e.g. "Founder". */
  role: string;
  company: string;
  mobilePhone: string;
  officePhone: string;
  email: string;
  linkedInUrl: string;
  website: string;
  /** Lead Clickz product sites shown as their own links on the card. */
  sites: LeadClickzSite[];
  vcfPath: string;
  /** What SPARC says once the card has landed. */
  sparc: SparcLine[];
};

type SparcLinesFile = {
  shared: SparcLine;
  profiles: Record<ProfileSlug, SparcLine>;
};

const lines = sparcLines as SparcLinesFile;

/** SPARC's pitch (his real voice), then the person's own line once it has been voiced. */
function sparcFor(slug: ProfileSlug): SparcLine[] {
  const own = lines.profiles[slug];
  return own?.audio ? [lines.shared, own] : [lines.shared];
}

export const leadClickzProfiles: Record<ProfileSlug, LeadClickzProfile> = {
  thomas: {
    slug: 'thomas',
    name: 'Thomas Lopez',
    firstName: 'Thomas',
    title: 'Owner / Founder',
    role: 'Founder',
    company: 'Lead Clickz™',
    mobilePhone: '281-770-6927',
    officePhone: '832-585-7538',
    email: 'Thomas@leadclickz.com',
    linkedInUrl: 'https://www.linkedin.com/in/thlopez/',
    website: 'https://leadclickz.com',
    sites: leadClickzSites,
    vcfPath: asset('/contacts/thomas-lopez.vcf'),
    sparc: sparcFor('thomas'),
  },
  tiffany: {
    slug: 'tiffany',
    name: 'Tiffany Lopez',
    firstName: 'Tiffany',
    title: 'Co-Owner / CEO',
    role: 'CEO',
    company: 'Lead Clickz™',
    mobilePhone: '832-444-8398',
    officePhone: '832-585-7538',
    email: 'T.Lopez@leadclickz.com',
    linkedInUrl: 'https://www.linkedin.com/in/tiffany-lopez',
    website: 'https://leadclickz.com',
    // Tiffany's card is the Studio card, so Studio leads.
    sites: [STUDIO, PRO, OCTANE],
    vcfPath: asset('/contacts/tiffany-lopez.vcf'),
    sparc: sparcFor('tiffany'),
  },
};

export function getLeadClickzProfile(slug: string): LeadClickzProfile | undefined {
  const key = slug.toLowerCase() as ProfileSlug;
  return Object.hasOwn(leadClickzProfiles, key) ? leadClickzProfiles[key] : undefined;
}

export function profileUrl(profile: LeadClickzProfile) {
  return `${window.location.origin}/${profile.slug}`;
}
