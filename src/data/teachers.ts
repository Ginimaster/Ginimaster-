import { TeacherId, TeacherProfile } from '../types/lesson';

export const TEACHER_PROFILES: Record<TeacherId, TeacherProfile> = {
  gini: {
    id: 'gini',
    nameKa: 'ჯინი',
    nameEn: 'Gini',
    genderLabelKa: 'მამაკაცის ხმა',
    genderLabelEn: 'Male voice',
    styleKa: 'მშვიდი, მომთმენი და მეგობრული დიალოგი ყოველდღიურ თემებზე',
    greetingPreviewKa: '„გამარჯობა! მე ჯინი ვარ — მზად ხარ ინგლისურში სასაუბროდ?“',
    portraitUrl: '/src/assets/images/gini_brad_pitt_portrait_1797499359507.jpg',
    accentHex: '#F59E0B',
    secondaryHex: '#6366F1',
  },
  gina: {
    id: 'gina',
    nameKa: 'ჯინა',
    nameEn: 'Gina',
    genderLabelKa: 'ქალის ხმა',
    genderLabelEn: 'Female voice',
    styleKa: 'თბილი, ენერგიული და ცოცხალი პრაქტიკა ნებისმიერ დონეზე',
    greetingPreviewKa: '„გამარჯობა! მე ჯინა ვარ — ერთად ავალაპარაკოთ შენი ინგლისური!“',
    portraitUrl: '/src/assets/images/gina_angelina_jolie_portrait_1797499361244.jpg',
    accentHex: '#FB7185',
    secondaryHex: '#8B5CF6',
  },
};

export const CEFR_DESCRIPTIONS_KA: Record<string, string> = {
  A1: 'დამწყები',
  A2: 'საბაზისო',
  B1: 'საშუალო',
  B2: 'მაღალი საშუალო',
  C1: 'თავისუფალი',
  C2: 'პროფესიული',
};
