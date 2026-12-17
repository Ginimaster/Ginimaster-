export type MarqueeSpeed = '0.5' | '1' | '2';

export interface TutorTextSettings {
  nameKa: string;
  nameEn: string;
  genderLabelKa: string;
  genderLabelEn: string;
  styleKa: string;
  greetingPreviewKa: string;
}

export interface SiteSettings {
  brandName: string;
  headerTagline: string;
  marqueeEnabled: boolean;
  marqueeText: string;
  marqueeSpeed: MarqueeSpeed;
  heroEyebrow: string;
  heroTitle: string;
  heroDescription: string;
  tutors: {
    gini: TutorTextSettings;
    gina: TutorTextSettings;
  };
  contact: {
    showContact: boolean;
    phone: string;
    email: string;
    address: string;
    websiteOrSocial: string;
  };
  footerNote: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brandName: 'Ginimaster',
  headerTagline: 'ქართულენოვანი AI რეპეტიტორი',
  marqueeEnabled: true,
  marqueeText:
    'მოგესალმებით Ginimaster-ში — აირჩიე მასწავლებელი და დაიწყე ცოცხალი ინგლისურის პრაქტიკა დღესვე!',
  marqueeSpeed: '1',
  heroEyebrow: 'ცოცხალი ხმოვანი პრაქტიკა · English Voice Tutor',
  heroTitle: 'ისაუბრე ინგლისურად თავისუფლად შენს პერსონალურ მასწავლებელთან',
  heroDescription:
    'აირჩიე სასურველი მასწავლებელი. გაკვეთილი იწყება ქართულად, განსაზღვრავს შენს დონეს და გეხმარება ბუნებრივი საუბრით.',
  tutors: {
    gini: {
      nameKa: 'ჯინი',
      nameEn: 'Gini',
      genderLabelKa: 'მამაკაცის ხმა',
      genderLabelEn: 'Male voice',
      styleKa: 'მშვიდი, მომთმენი და მეგობრული დიალოგი ყოველდღიურ თემებზე',
      greetingPreviewKa: '„გამარჯობა! მე ჯინი ვარ — მზად ხარ ინგლისურში სასაუბროდ?“',
    },
    gina: {
      nameKa: 'ჯინა',
      nameEn: 'Gina',
      genderLabelKa: 'ქალის ხმა',
      genderLabelEn: 'Female voice',
      styleKa: 'თბილი, ენერგიული და ცოცხალი პრაქტიკა ნებისმიერ დონეზე',
      greetingPreviewKa:
        '„გამარჯობა! მე ჯინა ვარ — ერთად ავალაპარაკოთ შენი ინგლისური!“',
    },
  },
  contact: {
    showContact: true,
    phone: '+995 599 00 00 00',
    email: 'hello@ginimaster.ge',
    address: 'თბილისი, საქართველო',
    websiteOrSocial: '@ginimaster.ge',
  },
  footerNote: 'Ginimaster · პერსონალური AI ინგლისურის რეპეტიტორი',
};
