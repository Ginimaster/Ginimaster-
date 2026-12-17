import { CurriculumBookId, TeachingMethodId } from '../types/lesson';

export interface MethodOption {
  id: TeachingMethodId;
  label: string;
  descriptionKa: string;
}

export interface BookOption {
  id: CurriculumBookId;
  label: string;
  publisher?: string;
  descriptionKa: string;
}

export const TEACHING_METHODS: MethodOption[] = [
  {
    id: 'auto',
    label: 'ყველა (მიქსი)',
    descriptionKa:
      'ოთხივე მეთოდის ბუნებრივი სინთეზი: Roleplay, Shadowing, Chunking და i+1.',
  },
  {
    id: 'roleplay',
    label: 'Roleplay',
    descriptionKa:
      'რეალური სიტუაციების სცენარები და ცოცხალი კითხვა-პასუხი თეორიის გარეშე.',
  },
  {
    id: 'shadowing',
    label: 'Shadowing',
    descriptionKa:
      'მოკლე ფრაზების ხმამაღლა გამეორება-მიბაძვა ზუსტი ინტონაციითა და რიტმით.',
  },
  {
    id: 'chunking',
    label: 'Chunking',
    descriptionKa:
      'ცალკეული სიტყვების ნაცვლად მზა სასაუბრო ბლოკებისა და ფრაზების ათვისება.',
  },
  {
    id: 'i_plus_1',
    label: 'i+1',
    descriptionKa:
      'შენი დონისთვის გასაგები საუბარი + თითო ახალი ფრაზა კონტექსტით გასაგებად.',
  },
];

export const CURRICULUM_BOOKS: BookOption[] = [
  {
    id: 'auto',
    label: 'ყველა წიგნი',
    descriptionKa:
      'Oxford English File, Pearson Speakout, Cutting Edge და Cambridge Vocabulary in Use.',
  },
  {
    id: 'english_file',
    label: 'English File',
    publisher: 'Oxford',
    descriptionKa:
      'Oxford University Press — რეალური დიალოგები, სასაუბრო პრაქტიკა და გამოთქმა.',
  },
  {
    id: 'speakout',
    label: 'Speakout',
    publisher: 'Pearson',
    descriptionKa:
      'Pearson — სასაუბრო უნარები და ყოველდღიური სიტუაციური სცენარები.',
  },
  {
    id: 'cutting_edge',
    label: 'Cutting Edge',
    descriptionKa:
      'პრაქტიკული, სასაუბრო ამოცანებზე (Task-based) დაფუძნებული სტრუქტურა.',
  },
  {
    id: 'vocab_in_use',
    label: 'Vocab in Use',
    publisher: 'Cambridge',
    descriptionKa:
      'Cambridge — თემატური ლექსიკის გადაქცევა ცოცხალ სასაუბრო სცენარებად.',
  },
];
