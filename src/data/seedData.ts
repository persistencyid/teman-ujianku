import type { AppState } from '../types/domain';

function offsetDateISO(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return d.toISOString().slice(0, 10);
}

export const INITIAL_APP_STATE: AppState = {
  isAuthenticated: true,
  mode: 'parent',
  account: {
    id: 'parent-1',
    name: 'Ibu Siti Rahmawati',
    email: 'siti.rahmawati@contoh.id',
    authProvider: 'email',
    parentPin: '1234',
    groqApiKey: '',
    syncStatus: 'tersinkron',
    lastSyncAt: new Date().toISOString(),
  },
  children: [
    {
      id: 'child-raka',
      nickname: 'Raka',
      grade: 5,
      schoolType: 'MI',
      avatar: 'rocket',
      streakDays: 5,
      lastStudyDate: offsetDateISO(0),
    },
    {
      id: 'child-nadia',
      nickname: 'Nadia',
      grade: 2,
      schoolType: 'SD',
      avatar: 'star',
      streakDays: 3,
      lastStudyDate: offsetDateISO(-1),
    },
  ],
  activeChildId: 'child-raka',
  materials: [
    {
      id: 'mat-raka-ipas',
      childId: 'child-raka',
      subjectId: 'ipas',
      title: 'Bab 3: Sistem Pernapasan Manusia & Cara Menjaga Paru-paru',
      sourceType: 'foto',
      pageCount: 3,
      gradeBand: '5-6',
      ocrText:
        'Organ pernapasan manusia terdiri atas rongga hidung, faring, laring, trakea (tenggorokan), bronkus, bronkiolus, dan alveolus di dalam paru-paru. Di rongga hidung, udara disaring oleh rambut hidung dan dihangatkan serta dilembapkan oleh selaput lendir. Alveolus berbentuk seperti gelembung kecil berdinding tipis yang dikelilingi pembuluh kapiler darah sebagai tempat pertukaran oksigen (O2) dan karbon dioksida (CO2). Diafragma adalah sekat otot di antara rongga dada dan rongga perut yang berkontraksi (mendatar) saat menarik napas.',
      summary: {
        intiMateri:
          'Bernapas adalah proses menghirup oksigen (O2) dan mengeluarkan karbon dioksida (CO2). Udara melewati jalur berurutan dari hidung hingga alveolus di paru-paru dengan bantuan otot diafragma.',
        kataPenting: [
          { term: 'Trakea', meaning: 'Batang tenggorokan yang menghubungkan laring ke bronkus.' },
          { term: 'Alveolus', meaning: 'Gelembung kecil di paru-paru tempat pertukaran O2 dan CO2.' },
          { term: 'Diafragma', meaning: 'Otot pemisah rongga dada dan perut yang membantu paru-paru mengembang.' },
          { term: 'Bronkus', meaning: 'Cabang batang tenggorokan yang menuju paru-paru kanan dan kiri.' },
        ],
        poinPenting: [
          'Urutan jalur udara: Hidung -> Faring -> Laring -> Trakea -> Bronkus -> Bronkiolus -> Alveolus.',
          'Rambut hidung dan selaput lendir bertugas menyaring debu serta menghangatkan udara.',
          'Di alveolus terjadi pertukaran gas: O2 masuk ke darah, CO2 keluar saat mengembuskan napas.',
          'Saat menarik napas (inspirasi), diafragma berkontraksi menjadi datar sehingga rongga dada membesar.',
          'Saat mengembuskan napas (ekspirasi), diafragma berelaksasi melengkung ke atas.',
          'Menjaga kesehatan organ pernapasan dilakukan dengan menjauhi asap rokok, memakai masker di tempat berdebu, dan rajin berolahraga.',
        ],
        contohAnalogi:
          'Bayangkan paru-paru seperti pohon terbalik: trakea adalah batangnya, bronkus adalah dahan utama, bronkiolus adalah ranting kecil, dan alveolus adalah buah anggur mungil di ujung ranting.',
        variant: 'standar',
        isEditedManually: false,
      },
      createdAt: offsetDateISO(-2) + 'T18:30:00Z',
      updatedAt: offsetDateISO(-2) + 'T18:30:00Z',
    },
    {
      id: 'mat-raka-ski',
      childId: 'child-raka',
      subjectId: 'ski',
      title: 'Hijrah Nabi Muhammad SAW ke Madinah & Persaudaraan Anshar-Muhajirin',
      sourceType: 'pdf',
      pageCount: 4,
      gradeBand: '5-6',
      ocrText:
        'Kaum Muhajirin adalah sahabat yang hijrah dari Makkah ke Madinah, sedangkan kaum Anshar adalah penduduk asli Madinah yang menolong mereka. Setiba di Madinah, Rasulullah SAW membangun Masjid Nabawi sebagai pusat ibadah dan musyawarah, mempersaudarakan Muhajirin dan Anshar, serta menyusun Piagam Madinah untuk menjaga kerukunan antarwarga.',
      summary: {
        intiMateri:
          'Hijrah ke Madinah merupakan langkah strategis Rasulullah SAW untuk membangun masyarakat yang aman, rukun, dan saling menolong melalui ukhuwah antara Muhajirin dan Anshar.',
        kataPenting: [
          { term: 'Muhajirin', meaning: 'Kaum muslimin yang berpindah (hijrah) dari Makkah ke Madinah.' },
          { term: 'Anshar', meaning: 'Penduduk Madinah yang menyambut dan menolong kaum Muhajirin.' },
          { term: 'Piagam Madinah', meaning: 'Perjanjian damai dan aturan hidup bersama seluruh warga Madinah.' },
        ],
        poinPenting: [
          'Rasulullah SAW menempuh perjalanan hijrah bersama Abu Bakar Ash-Shiddiq r.a.',
          'Langkah pertama di Madinah adalah membangun Masjid Quba lalu Masjid Nabawi.',
          'Kaum Anshar berbagi tempat tinggal dan usaha dengan tulus kepada kaum Muhajirin.',
          'Persaudaraan dibangun atas dasar iman, bukan sekadar ikatan suku.',
          'Piagam Madinah menjamin kebebasan beragama dan keadilan bagi seluruh penduduk Madinah.',
          'Keteladanan yang bisa ditiru: kerja sama, rela berbagi, dan menepati janji.',
        ],
        contohAnalogi:
          'Seperti saat ada teman pindahan dari sekolah lain yang belum punya perlengkapan, lalu teman sekelas di sekolah baru dengan senang hati meminjamkan buku dan mengajaknya bermain bersama.',
        dalilVerbatim: [
          {
            sourceLabel: 'QS. Al-Anfal: 72 (Kutipan Sumber Buku)',
            arabicText: 'إِنَّ الَّذِينَ آمَنُوا وَهَاجَرُوا وَجَاهَدُوا بِأَمْوَالِهِمْ وَأَنفُسِهِمْ فِي سَبِيلِ اللَّهِ وَالَّذِينَ آوَوا وَّنَصَرُوا أُولَٰئِكَ بَعْضُهُمْ أَوْلِيَاءُ بَعْضٍ',
            translation:
              'Sesungguhnya orang-orang yang beriman dan berhijrah serta berjihad dengan harta dan jiwanya pada jalan Allah dan orang-orang yang memberikan tempat kediaman dan pertolongan (kepada Muhajirin), mereka itu satu sama lain saling melindungi.',
          },
        ],
        variant: 'standar',
        isEditedManually: false,
      },
      createdAt: offsetDateISO(-1) + 'T19:15:00Z',
      updatedAt: offsetDateISO(-1) + 'T19:15:00Z',
    },
    {
      id: 'mat-nadia-fikih',
      childId: 'child-nadia',
      subjectId: 'fikih',
      title: 'Tata Cara Wudu & Niat Sebelum Salat',
      sourceType: 'foto',
      pageCount: 2,
      gradeBand: '1-2',
      ocrText:
        'Wudu adalah bersuci memakai air bersih sebelum salat. Niat wudu dibaca saat membasuh wajah. Urutan wudu: niat, basuh muka, basuh kedua tangan sampai siku, usap kepala, basuh kedua kaki sampai mata kaki, dan tertib.',
      summary: {
        intiMateri:
          'Wudu membuat tubuh kita bersih dan suci sebelum salat. Kita harus berwudu dengan urutan yang tertib memakai air suci.',
        kataPenting: [
          { term: 'Tertib', meaning: 'Berurutan dari awal sampai akhir, tidak boleh terbalik.' },
          { term: 'Siku', meaning: 'Lipatan bagian tengah lengan.' },
        ],
        poinPenting: [
          'Membaca Bismillah dan niat wudu.',
          'Membasuh wajah sampai rata.',
          'Membasuh kedua tangan sampai siku.',
          'Mengusap sebagian kepala.',
          'Membasuh kedua kaki sampai mata kaki secara berurutan.',
        ],
        contohAnalogi:
          'Seperti memakai seragam rapi sebelum upacara: urutannya jelas agar tidak ada bagian yang terlewat.',
        dalilVerbatim: [
          {
            sourceLabel: 'Niat Wudu (Disalin Apa Adanya dari Buku)',
            arabicText: 'نَوَيْتُ الْوُضُوْءَ لِرَفْعِ الْحَدَثِ اْلاَصْغَرِ فَرْضًا ِللهِ تَعَالَى',
            translation:
              'Saya niat berwudu untuk menghilangkan hadas kecil fardu karena Allah Taala.',
          },
        ],
        variant: 'standar',
        isEditedManually: false,
      },
      createdAt: offsetDateISO(-1) + 'T16:40:00Z',
      updatedAt: offsetDateISO(-1) + 'T16:40:00Z',
    },
    {
      id: 'mat-nadia-mtk',
      childId: 'child-nadia',
      subjectId: 'matematika',
      title: 'Mengenal Nilai Tempat Ratusan, Puluhan, dan Satuan',
      sourceType: 'foto',
      pageCount: 2,
      gradeBand: '1-2',
      ocrText:
        'Setiap angka pada bilangan punya nilai tempat. Contohnya bilangan 245: angka 2 di tempat ratusan bernilai 200, angka 4 di tempat puluhan bernilai 40, dan angka 5 di tempat satuan bernilai 5.',
      summary: {
        intiMateri:
          'Letak sebuah angka menentukan nilainya. Angka paling kanan adalah satuan, di tengah adalah puluhan, dan paling kiri pada bilangan 3 angka adalah ratusan.',
        kataPenting: [
          { term: 'Ratusan', meaning: 'Angka pertama dari tiga angka, nilainya kelipatan 100.' },
          { term: 'Puluhan', meaning: 'Angka di tengah, nilainya kelipatan 10.' },
          { term: 'Satuan', meaning: 'Angka paling kanan, nilainya 1 sampai 9.' },
        ],
        poinPenting: [
          'Contoh: bilangan 245 terdiri dari 2 ratusan + 4 puluhan + 5 satuan.',
          'Nilai angka 2 pada 245 adalah 200.',
          'Nilai angka 4 pada 245 adalah 40.',
          'Selalu baca dari kiri (ratusan) ke kanan (satuan).',
        ],
        contohAnalogi:
          'Bayangkan 245 seperti 2 kotak besar isi 100 kelereng, 4 kantong kecil isi 10 kelereng, dan 5 kelereng lepas.',
        variant: 'standar',
        isEditedManually: false,
      },
      createdAt: offsetDateISO(-3) + 'T17:00:00Z',
      updatedAt: offsetDateISO(-3) + 'T17:00:00Z',
    },
  ],
  quizzes: [
    {
      id: 'quiz-raka-ipas',
      materialId: 'mat-raka-ipas',
      childId: 'child-raka',
      subjectId: 'ipas',
      title: 'Latihan Pernapasan Manusia (Set A)',
      difficulty: 'sedang',
      status: 'selesai',
      createdAt: offsetDateISO(-2) + 'T18:45:00Z',
      attempts: [
        {
          id: 'att-1',
          completedAt: offsetDateISO(-1) + 'T19:00:00Z',
          score: 80,
          correctCount: 4,
          totalCount: 5,
          answers: {},
        },
      ],
      questions: [
        {
          id: 'q-ipas-1',
          type: 'pg',
          prompt: 'Di bagian paru-paru manakah pertukaran gas oksigen (O2) dan karbon dioksida (CO2) terjadi?',
          options: ['Trakea', 'Laring', 'Alveolus', 'Rongga hidung'],
          correctAnswer: 'Alveolus',
          explanation: 'Alveolus adalah gelembung halus berdinding tipis yang dikelilingi kapiler darah untuk pertukaran O2 dan CO2.',
        },
        {
          id: 'q-ipas-2',
          type: 'isian',
          prompt: 'Nama sekat otot di antara rongga dada dan rongga perut yang membantu pernapasan adalah ____.',
          correctAnswer: 'diafragma',
          explanation: 'Diafragma berkontraksi (mendatar) saat menarik napas dan relaksasi (melengkung) saat mengembuskan napas.',
        },
        {
          id: 'q-ipas-3',
          type: 'benar_salah',
          prompt: 'Rambut hidung dan selaput lendir berfungsi menyaring debu serta menghangatkan udara yang masuk.',
          correctAnswer: 'Benar',
          explanation: 'Pernyataan tersebut benar sesuai fungsi rongga hidung sebagai pintu pertama pernapasan.',
        },
        {
          id: 'q-ipas-4',
          type: 'jodohkan',
          prompt: 'Pasangkan organ pernapasan dengan fungsinya yang tepat!',
          correctAnswer: 'matched',
          matchingPairs: [
            { id: 'p1', left: 'Trakea', right: 'Batang tenggorokan saluran udara' },
            { id: 'p2', left: 'Bronkus', right: 'Cabang menuju paru-paru kanan & kiri' },
            { id: 'p3', left: 'Alveolus', right: 'Tempat pertukaran O2 dan CO2' },
          ],
          explanation: 'Trakea adalah batang tenggorokan, bronkus adalah cabangnya, dan alveolus adalah tempat pertukaran gas.',
        },
        {
          id: 'q-ipas-5',
          type: 'pg',
          prompt: 'Manakah kebiasaan baik untuk menjaga kesehatan organ pernapasan?',
          options: [
            'Berada dekat asap pembakaran sampah',
            'Berolahraga teratur dan memakai masker di tempat berdebu',
            'Jarang membuka jendela kamar',
            'Menahan napas terlalu lama',
          ],
          correctAnswer: 'Berolahraga teratur dan memakai masker di tempat berdebu',
          explanation: 'Olahraga melatih kapasitas paru-paru, sedangkan masker melindungi dari debu dan polusi.',
        },
      ],
    },
    {
      id: 'quiz-raka-ski',
      materialId: 'mat-raka-ski',
      childId: 'child-raka',
      subjectId: 'ski',
      title: 'Latihan Persiapan Ulangan SKI: Hijrah ke Madinah',
      difficulty: 'sedang',
      status: 'belum',
      createdAt: offsetDateISO(-1) + 'T19:20:00Z',
      attempts: [],
      questions: [
        {
          id: 'q-ski-1',
          type: 'pg',
          prompt: 'Penduduk asli Madinah yang menyambut dan menolong kaum Muhajirin disebut kaum ____.',
          options: ['Quraisy', 'Anshar', 'Muhajirin', 'Badui'],
          correctAnswer: 'Anshar',
          explanation: 'Kaum Anshar berarti para penolong, yaitu penduduk Madinah yang membantu kaum Muhajirin.',
        },
        {
          id: 'q-ski-2',
          type: 'benar_salah',
          prompt: 'Piagam Madinah dibuat untuk menjaga kerukunan dan keadilan antarwarga Madinah.',
          correctAnswer: 'Benar',
          explanation: 'Piagam Madinah menjadi aturan hidup bersama yang menjamin keadilan dan kerukunan semua warga.',
        },
        {
          id: 'q-ski-3',
          type: 'isian',
          prompt: 'Sahabat yang menemani perjalanan hijrah Rasulullah SAW ke Madinah adalah ____.',
          correctAnswer: 'abu bakar',
          explanation: 'Abu Bakar Ash-Shiddiq r.a. mendampingi Rasulullah SAW selama perjalanan hijrah ke Madinah.',
        },
        {
          id: 'q-ski-4',
          type: 'pg',
          prompt: 'Apa langkah awal Rasulullah SAW setiba di Madinah sebagai pusat ibadah dan musyawarah?',
          options: [
            'Membangun pasar besar',
            'Membangun Masjid Nabawi',
            'Membangun benteng batu',
            'Membentuk pasukan berkuda',
          ],
          correctAnswer: 'Membangun Masjid Nabawi',
          explanation: 'Masjid Nabawi dibangun sebagai pusat ibadah, pendidikan, dan musyawarah umat Islam.',
        },
      ],
    },
    {
      id: 'quiz-nadia-fikih',
      materialId: 'mat-nadia-fikih',
      childId: 'child-nadia',
      subjectId: 'fikih',
      title: 'Latihan Seru Tata Cara Wudu',
      difficulty: 'mudah',
      status: 'sedang',
      createdAt: offsetDateISO(-1) + 'T17:00:00Z',
      attempts: [],
      questions: [
        {
          id: 'q-fikih-1',
          type: 'pg',
          prompt: 'Air yang dipakai untuk berwudu harus air yang ____.',
          options: ['Kotor dan keruh', 'Suci dan bersih', 'Berwarna merah', 'Bercampur sabun'],
          correctAnswer: 'Suci dan bersih',
          explanation: 'Wudu dilakukan dengan air suci dan menyucikan (air bersih alami).',
        },
        {
          id: 'q-fikih-2',
          type: 'benar_salah',
          prompt: 'Gerakan wudu boleh dilakukan secara acak dari kaki dulu baru wajah.',
          correctAnswer: 'Salah',
          explanation: 'Wudu harus dilakukan secara tertib atau berurutan dari wajah hingga kaki.',
        },
        {
          id: 'q-fikih-3',
          type: 'isian',
          prompt: 'Dalam wudu, kedua tangan dibasuh sampai ____.',
          correctAnswer: 'siku',
          explanation: 'Kedua tangan dibasuh mulai dari telapak tangan hingga melewati siku.',
        },
      ],
    },
  ],
  exams: [
    {
      id: 'exam-1',
      childId: 'child-raka',
      subjectId: 'ski',
      title: 'Ulangan Harian Bab Hijrah ke Madinah',
      date: offsetDateISO(1),
      time: '08:00',
      linkedMaterialId: 'mat-raka-ski',
      notes: 'Baca ulang bagian Piagam Madinah & kerjakan set soal SKI.',
      reminders: ['H-7', 'H-3', 'H-1', 'Hari-H'],
    },
    {
      id: 'exam-2',
      childId: 'child-raka',
      subjectId: 'ipas',
      title: 'Penilaian Tengah Semester (PTS) IPAS',
      date: offsetDateISO(3),
      time: '07:30',
      linkedMaterialId: 'mat-raka-ipas',
      notes: 'Ulangi urutan organ pernapasan dan fungsi alveolus.',
      reminders: ['H-7', 'H-3', 'H-1', 'Hari-H'],
    },
    {
      id: 'exam-3',
      childId: 'child-nadia',
      subjectId: 'fikih',
      title: 'Praktik & Ulangan Fikih: Wudu',
      date: offsetDateISO(2),
      time: '09:00',
      linkedMaterialId: 'mat-nadia-fikih',
      notes: 'Latihan membaca niat wudu bersama bunda.',
      reminders: ['H-3', 'H-1', 'Hari-H'],
    },
  ],
  notifications: {
    pushEnabled: false,
    quietHoursEnabled: true,
    quietStart: '21:00',
    quietEnd: '06:00',
    disabledChildIds: [],
  },
};
