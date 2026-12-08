export interface BoardCertification {
  board: string;
  specialty: string;
  firstCertified: number;
  currentStatus: string;
  maintenanceRequired: boolean;
  mostRecentCertification?: number;
}

/**
 * The address in parts, so that the one-line string and the structured address
 * in JSON-LD are the same fact rather than two copies of it.
 *
 * JsonLd.astro used to hardcode `streetAddress: '330 W. Las Tunas Drive, Suite
 * 3'` twice, alongside `practice.address` here — three copies that had to be
 * edited together. Structured data is what Google and assistants read, so a
 * stale copy there sends patients somewhere the site does not say.
 */
export interface AddressParts {
  street: string;
  locality: string;
  region: string;
  postalCode: string;
  country: string;
}

const addressParts: AddressParts = {
  street: '330 W. Las Tunas Drive, Suite 3',
  locality: 'San Gabriel',
  region: 'CA',
  postalCode: '91776',
  country: 'US',
};

export interface ImmigrationExamFacts {
  appointmentOnly: boolean;
  flatFee: boolean;
  /** Display string including currency, e.g. '$350'. */
  feeAmount: string | null;
  vaccinesOnSite: boolean | null;
  typicalVisits: number | null;
}

export interface PracticeInfo {
  doctorName: string;
  /**
   * The name without the doctorate, for places where the full credential
   * string is too long or too loud — the header wordmark and the home page
   * headline. Derived from the same base as `doctorName` so the two cannot
   * drift; do not write it out by hand.
   */
  doctorNameShort: string;
  /**
   * Label shown under the icon when a visitor adds the homepage to a phone's
   * home screen (iOS `apple-mobile-web-app-title`, Android `application-name`
   * / manifest `short_name`). Neither platform documents a hard limit, but
   * both truncate past ~12 characters, so this stays short rather than using
   * `doctorNameShort` or `doctorName`. Derived from `doctorBaseName` so it
   * can't drift from the other name fields.
   */
  homeScreenTitle: string;
  credentials: string;
  /** California license. Restored 2026-08-06; see the comment block below. */
  medicalLicenseNumber: string;
  medicalLicenseStatus: string;
  npi: string;
  /** Derived from `addressParts`. Never edit this directly. */
  address: string;
  addressParts: AddressParts;
  phone: string;
  /**
   * Derived from `phone`. Always carries the +1 country code, so the link
   * also dials from outside the US (overseas family, WeChat callers). Every
   * `tel:` link on the site uses this; never build one inline.
   */
  phoneHref: string;
  email: string;
  /** WeChat ID (add-friend search / QR-scan handle), used in WeChatQR.astro and contact.astro. */
  wechatId: string;
  hours: {
    /** 24-hour, the format JSON-LD's openingHoursSpecification requires. */
    opens: string;
    closes: string;
    /** Derived from `opens`/`closes`. Never edit this directly. */
    weekday: string;
    weekend: string;
  };
  acceptingNewPatients: boolean;
  /**
   * USCIS-designated civil surgeon, authorized to complete Form I-693 for
   * adjustment of status. Confirmed 2026-07-29 via the USCIS Find a Doctor
   * locator. Note: "civil surgeon" is a USCIS designation for licensed
   * physicians of any specialty, not a surgical qualification.
   */
  civilSurgeon: boolean;
  /**
   * Form I-693 exam facts. `null` means UNKNOWN, and an unknown fact renders
   * nothing: see getExamFacts() in immigrationExam.ts. Do not fill a null in
   * without the office confirming it in writing.
   */
  immigrationExam: ImmigrationExamFacts;
  education: {
    medicalDegree: string;
    school: string;
    year: number;
    /** Each entry is one appointment, most recent last. */
    postgraduateTraining: string[];
  };
  practiceAreas: {
    primary: string[];
    secondary: string[];
  };
  languages: string[];
  /**
   * The languages Dr. Chang himself speaks with patients, as distinct from
   * `languages` above (what the office as a whole can serve). Matches site
   * copy published since commit 961f7de (2026-07-29), "results explained in
   * English or Mandarin" — not yet confirmed by the owner in writing.
   */
  doctorLanguages: string[];
  boardCertifications: BoardCertification[];
}

/*
  Removed 2026-08-05 at the owner's request, then PARTIALLY RESTORED on
  2026-08-06 when he supplied the same facts again. Recorded here so neither the
  removal nor the restoration reads as an accident:

  RESTORED 2026-08-06 — the license number, the American Board of Pathology
  certification, and the postgraduate training below. All three are now live.

  STILL REMOVED, deliberately:
  - `licenseExpiresDate` ('July 31, 2028'). A published expiry date goes stale
    silently and nobody will be watching the site the day it does.
  - `hospitalAffiliations` (San Gabriel Valley Medical Center, College Hospital
    Costa Mesa).

  `licenseIssuedDate` was 'February 13, 1979'. It stays unpublished but is
  preserved here: it is the best evidence for when Dr. Chang began practicing in
  California, and it is why the site says 1979 rather than the 1997 his own bio
  text gives.

  UNRESOLVED: the owner asked whether there is a Wake Forest University
  connection. Nothing was found in this file, on Healthgrades, on Doximity, or
  in a targeted search. His American Board of Family Medicine certification
  dates to 1978, five years after the pathology residency ended, so a family
  practice residency in that gap would fit — but that is a hypothesis, not a
  finding, and nothing may be published on it without Dr. Chang confirming it.
*/

/*
  The Ph.D. is asserted by Dr. Chang himself, relayed through the site owner on
  2026-08-05, and is recorded on that authority alone. It is NOT corroborated by
  anything else this repo has seen: practice.ts previously held M.D. only, and
  his Healthgrades and Doximity profiles both list M.D. only, with no doctoral
  degree. The concern was raised with the owner and he confirmed the request.

  The awarding institution, field and year are all unknown. That is why the
  Ph.D. appears only in `doctorName`/`credentials` and deliberately NOT in
  `education`, which records the National Taiwan University M.D. — attaching the
  Ph.D. there would assert that NTU granted it, which nobody has said. Fill in
  `education` properly once Dr. Chang supplies the institution, field and year.
*/
/**
 * '09:00' -> '9:00 AM', '13:00' -> '1:00 PM'.
 *
 * The office hours were stored in SEVEN places before 2026-08-06: practice.ts,
 * three locales, hours.astro, and twice in JsonLd.astro. The JSON-LD pair used
 * 24-hour format, so they survived a correction that fixed every visible page —
 * leaving the site telling patients 1:00 PM while telling Google noon. Deriving
 * the display string from the same two values makes that split impossible.
 */
function to12Hour(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const period = h < 12 ? 'AM' : 'PM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  // A no-break space (U+00A0) between the time and AM/PM, so "1:00 PM" can
  // never wrap as "1:00 / PM". Every English hours display derives from here.
  return `${hour12}:${String(m).padStart(2, '0')}\u00a0${period}`;
}

const hoursOpens = '09:00';
const hoursCloses = '13:00';

/*
  One base name, two renderings. The owner asked on 2026-08-19 for the header
  and the home page headline to drop the doctorate and read "Sheng Chang, M.D.",
  while the About page, every page title, the OG card and all nine JSON-LD
  fields keep the full form. Deriving both from `doctorBaseName` is what stops
  that becoming two hand-maintained copies of the same name.
*/
const doctorBaseName = 'Sheng Chang';
const phone = '(626) 573-0055';

export const practice: PracticeInfo = {
  doctorName: `${doctorBaseName}, M.D., Ph.D.`,
  doctorNameShort: `${doctorBaseName}, M.D.`,
  homeScreenTitle: doctorBaseName,
  credentials: 'M.D., Ph.D.',
  medicalLicenseNumber: 'A 33409',
  medicalLicenseStatus: 'Active',
  npi: '1871589903',
  address: `${addressParts.street}, ${addressParts.locality}, ${addressParts.region} ${addressParts.postalCode}`,
  addressParts,
  phone,
  phoneHref: `tel:+1${phone.replace(/\D/g, '')}`,
  email: 'shengchangmd@gmail.com',
  wechatId: 'shengchangmd',
  hours: {
    // 9:00 AM – 1:00 PM confirmed by the practice owner 2026-08-06.
    opens: hoursOpens,
    closes: hoursCloses,
    // The range stays on one line, so a phone breaks only after
    // "Monday–Friday" (design review, 2026-12-07). No-break spaces alone are
    // not enough: an en dash allows a break after it, and Unicode line
    // breaking (UAX #14, rule LB12a) lets that break happen even before a
    // no-break space. The word joiner \u2060 after the dash forbids it (LB11
    // outranks LB12a). The Chinese strings in locales.ts do the same.
    weekday: `Monday–Friday ${to12Hour(hoursOpens)}\u00a0–\u2060\u00a0${to12Hour(hoursCloses)}`,
    weekend: 'Closed Saturday and Sunday',
  },
  acceptingNewPatients: true,
  civilSurgeon: true,
  immigrationExam: {
    // Owner, 2026-09-21. No page or JSON-LD said otherwise (walk-in, same-day,
    // 現場, 免預約 searched in every locale before publishing).
    appointmentOnly: true,
    // Owner, 2026-09-21: one flat fee.
    flatFee: true,
    // These three stay null BY DECISION, not because they are pending. The
    // owner chose on 2026-09-21 to keep the page deliberately general and let
    // patients call to ask, rather than publish the fee, vaccine service or
    // visit count. Do not fill them in without the owner reversing that.
    // (services.astro used to claim "missing doses given" and "one visit
    // wherever possible" from the scaffold era; that copy was removed.)
    feeAmount: null,
    vaccinesOnSite: null,
    typicalVisits: null,
  },
  education: {
    medicalDegree: 'M.D.',
    school: 'National Taiwan University College of Medicine',
    year: 1967,
    // Source: Dr. Chang's Doximity profile
    // (https://www.doximity.com/pub/sheng-chang-md). The site previously
    // claimed "three years of postgraduate training in family medicine and
    // internal medicine at University of Alabama Hospital" — the "family
    // medicine and internal medicine" part was false. It was a pathology
    // residency, and it is labelled as one here.
    postgraduateTraining: [
      'Transitional Year internship, University of Chicago (NorthShore), 1969–1970',
      'Residency in Anatomic and Clinical Pathology, University of Alabama Medical Center, 1970–1973',
    ],
  },
  practiceAreas: {
    primary: ['Family Medicine'],
    secondary: ['General Practice'],
  },
  // Supplied by the owner 2026-08-05. This is a claim about what the office can
  // actually serve a patient in, not about Dr. Chang alone — if a language here
  // depends on a particular staff member being present, it should come off.
  languages: ['English', 'Mandarin', 'Cantonese', 'Spanish', 'Vietnamese'],
  // The languages Dr. Chang himself speaks with patients, as distinct from
  // `languages` above (what the office can serve). Matches site copy
  // published since commit 961f7de (2026-07-29), "results explained in
  // English or Mandarin". Confirmed by the owner 2026-09-21 ("He can do both").
  doctorLanguages: ['English', 'Mandarin'],
  boardCertifications: [
    {
      board: 'American Board of Family Medicine',
      specialty: 'Family Medicine',
      firstCertified: 1978,
      currentStatus: 'Certified',
      maintenanceRequired: true,
      // 2020, per Dr. Chang, relayed by the owner 2026-11-12. The site said 2026
      // from the initial scaffold (441f55e) until then — a year nobody supplied.
      mostRecentCertification: 2020,
    },
    {
      board: 'American Board of Pathology',
      // CONFIRMED BY DR. CHANG 2026-08-09, relayed by the owner, who put the
      // question to him directly. Approved as it stands — do not re-raise.
      //
      // The provenance is kept because it is unusual and worth knowing: this
      // specialty label originated in the ORIGINAL SCAFFOLD, the same source
      // that produced the fabricated map embed and carrier list, and it was
      // flagged here as unverified from 2026-08-07 until the confirmation.
      // It happened to be right. That is luck, not evidence, and it is not a
      // reason to trust the scaffold's other output.
      //
      // The 1973 date is independently corroborated: Dr. Chang's Doximity
      // profile puts his pathology residency at 1970–1973.
      specialty: 'Anatomic Pathology & Clinical Pathology',
      firstCertified: 1973,
      currentStatus: 'Certified',
      // Lifetime certificate. ABP did not issue time-limited certificates
      // until 2006, so there is no maintenance cycle for a 1973 certification.
      maintenanceRequired: false,
    },
  ],
};
