// Words of the experiment, in both languages. They move to `src/content` and `src/i18n` once the
// machine replaces the home page.
import type { Locale } from '../../i18n/locales';

interface Texts {
  title: string;
  parts: Readonly<Record<string, readonly [string, string]>>;
  nav: string;
  back: string;
  cvLabel: string;
  newTab: string;
  office: string;
  hello: string;
  talk: readonly { id: string; question: string; answer: string }[];
}

export const texts: Readonly<Record<Locale, Texts>> = {
  en: {
    title: 'The machine',
    parts: {
      projects: ['Projects', 'Built here, piece by piece.'],
      experience: ['Experience', 'One floor at a time.'],
      articles: ['Articles', 'Still warm from the press.'],
      skills: ['Skills', 'What keeps it all running.'],
      education: ['Education', 'Measured, tested, stamped.'],
      about: ['About', ''],
      contact: ['Contact', 'Every letter gets an answer.'],
    },
    nav: 'Parts of the machine',
    back: 'Step back',
    cvLabel: 'Download CV',
    newTab: 'opens in a new tab',
    office: 'Talk to Onur',
    hello: 'Welcome, I’m Onur. I built this machine. Is there anything you would like to know?',
    talk: [
      {
        id: 'work',
        question: 'What do you do?',
        answer:
          'I’m a full-stack engineer. For five years I have been building enterprise web platforms. I design the system, write the spec and own every line that ships.',
      },
      {
        id: 'start',
        question: 'How did you start?',
        answer:
          'As an intern at HepsiEmlak. The last five years were at Softtech: first I built the screens of a stock exchange platform from scratch, then I moved a bank’s old screens to a micro-frontend architecture and its services to Spring Boot. Today I can build a system end to end, from its interface to its database, from its tests to its CI/CD pipeline.',
      },
      {
        id: 'ai',
        question: 'How do you work with AI?',
        answer:
          'First I set up the right architecture, structure and rules; the agent works inside them. I review what comes out as an engineer, and what doesn’t convince me goes back.',
      },
      {
        id: 'job',
        question: 'Are you looking for a job?',
        answer:
          'Yes, I’m open to new full-stack and AI-native engineering roles. My CV is right here: just pull the switch.',
      },
      {
        id: 'cat',
        question: 'Who is the cat?',
        answer: 'Dürüm. It has no official position here, but it inspects everybody.',
      },
    ],
  },
  tr: {
    title: 'Makine',
    parts: {
      projects: ['Projeler', 'Burada, parça parça yapıldı.'],
      experience: ['Deneyim', 'Her seferinde bir kat.'],
      articles: ['Makaleler', 'Baskıdan yeni çıktı, hâlâ sıcak.'],
      skills: ['Yetenekler', 'Her şeyi çalıştıran kısım.'],
      education: ['Eğitim', 'Ölçüldü, denendi, damgalandı.'],
      about: ['Hakkımda', ''],
      contact: ['İletişim', 'Her mektup cevap alır.'],
    },
    nav: 'Makinenin bölümleri',
    back: 'Geri dön',
    cvLabel: 'CV’yi indir',
    newTab: 'yeni sekmede açılır',
    office: 'Onur’la sohbet',
    hello: 'Hoş geldin, ben Onur. Bu makineyi ben kurdum. Merak ettiğin bir şey var mı?',
    talk: [
      {
        id: 'work',
        question: 'Ne yaparsın?',
        answer:
          'Full-stack mühendisim. Beş yıldır kurumsal web platformları geliştiriyorum. Sistemi tasarlar, spesifikasyonu yazar, yayına çıkan her satırın sorumluluğunu alırım.',
      },
      {
        id: 'start',
        question: 'Nasıl başladın?',
        answer:
          'HepsiEmlak’ta stajyer olarak başladım. Son beş yılım Softtech’te geçti: önce bir borsa platformunun ekranlarını sıfırdan geliştirdim, sonra bir bankanın eski ekranlarını micro-frontend mimarisine, servislerini Spring Boot’a taşıdım. Bugün bir sistemi arayüzünden veritabanına, testinden CI/CD hattına kadar uçtan uca kurabiliyorum.',
      },
      {
        id: 'ai',
        question: 'Yapay zekâyla nasıl çalışıyorsun?',
        answer:
          'Önce doğru mimariyi, yapıyı ve kuralları ben kurarım; ajan onların içinde çalışır. Çıkanı bir mühendis gözüyle inceler, içime sinmeyeni geri çeviririm.',
      },
      {
        id: 'job',
        question: 'Şu an iş arıyor musun?',
        answer:
          'Evet, yeni full-stack ve AI-native mühendislik rollerine açığım. CV’m şurada, şalteri indirmen yeterli.',
      },
      {
        id: 'cat',
        question: 'Bu kedi kim?',
        answer: 'Dürüm. Burada resmî bir görevi yok, ama herkesi o denetliyor.',
      },
    ],
  },
};
