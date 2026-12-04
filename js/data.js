/**
 * Portfolio Default & Placeholder Data
 * ------------------------------------------------------------
 * Panduan Pengisian:
 * - Ganti semua teks di dalam tanda [ ... ] dengan data asli Anda.
 * - Jangan menambahkan informasi, angka, atau pengalaman yang fiktif.
 * - Struktur objek di file ini dirancang 1:1 dengan skema tabel Supabase
 *   (profiles, education, skills, projects, experiences) agar integrasi
 *   database pada Tahap 2 berjalan mulus.
 */

window.PORTFOLIO_DEFAULT_DATA = {
  profile: {
    full_name: "[Nama Lengkap Anda]",
    short_name: "[Nama Panggilan]",
    role: "Frontend Developer Intern",
    main_interest: "",
    avatar_url: "",
    headline: "Building simple interfaces into meaningful digital experiences.",
    hero_summary:
      "Mahasiswa Informatika yang fokus mempelajari dan membangun antarmuka web yang bersih, responsif, dan nyaman digunakan.",
    availability_status: "Tersedia untuk Magang — Frontend Developer Intern",
    availability_active: true,
    about_intro:
      "Halo, saya [Nama Lengkap Anda], mahasiswa program studi Informatika di [Nama Universitas]. Saat ini saya sedang mendalami pengembangan web di sisi frontend dan membangun beberapa project untuk melatih keterampilan teknis secara langsung.",
    about_interest:
      "Ketertarikan saya pada Frontend Development berangkat dari rasa puas saat mengubah sebuah struktur kode menjadi tampilan yang rapi, mudah dipahami, dan nyaman dipakai di berbagai ukuran layar.",
    about_goal:
      "Melalui program magang Frontend Developer Intern, saya ingin belajar langsung dari tim engineering profesional, memahami alur kerja pengembangan aplikasi di dunia industri, serta ikut berkontribusi membangun produk digital yang bermanfaat.",
    cv_summary:
      "Mahasiswa Informatika di [Nama Universitas] dengan minat utama pada Frontend Development. Terbiasa membangun antarmuka web responsif menggunakan HTML, CSS, dan JavaScript, serta memahami dasar PHP dan MySQL. Sedang mencari kesempatan magang sebagai Frontend Developer Intern untuk mengasah kemampuan teknis dan berkontribusi dalam tim pengembangan perangkat lunak.",
    // Mode CV: "auto" (generate dari data) atau "pdf" (tampilkan file PDF manual Anda)
    cv_mode: "auto",
    // Isi dengan path lokal (mis. "assets/cv/cv.pdf") atau URL PDF jika memakai mode manual
    cv_pdf_url: "",
    location: "[Kota, Indonesia]",
    email: "[email.anda@example.com]",
    phone: "[+62 8xx-xxxx-xxxx]",
    github_url: "https://github.com/[username-github-anda]",
    github_label: "github.com/[username-github-anda]",
    linkedin_url: "https://linkedin.com/in/[username-linkedin-anda]",
    linkedin_label: "linkedin.com/in/[username-linkedin-anda]",
    website_url: "",
    university: "[Nama Universitas]",
    major: "Informatika",
    semester_info: "[Semester Saat Ini, mis. Semester 6]"
  },

  education: [
    {
      id: "edu-1",
      institution: "[Nama Universitas]",
      degree: "S1 Informatika",
      period: "[Tahun Masuk] – Sekarang",
      location: "[Kota, Indonesia]",
      description:
        "Fokus mempelajari dasar rekayasa perangkat lunak, pemrograman web, basis data, dan pengembangan antarmuka pengguna."
    }
  ],

  skills: [
    // Frontend
    {
      id: "skill-html",
      name: "HTML5",
      category: "Frontend",
      level: "Menengah — [Sesuaikan]",
      note: "Struktur semantik, formulir, dan aksesibilitas dasar."
    },
    {
      id: "skill-css",
      name: "CSS3",
      category: "Frontend",
      level: "Menengah — [Sesuaikan]",
      note: "Flexbox, Grid, custom properties, dan responsive layout."
    },
    {
      id: "skill-js",
      name: "JavaScript",
      category: "Frontend",
      level: "Dasar–Menengah — [Sesuaikan]",
      note: "Manipulasi DOM, event handling, dan logika antarmuka."
    },

    // Backend & Database
    {
      id: "skill-php",
      name: "PHP",
      category: "Backend & Database",
      level: "Dasar — [Sesuaikan]",
      note: "Pengolahan form dan dasar aplikasi web server-side."
    },
    {
      id: "skill-mysql",
      name: "MySQL",
      category: "Backend & Database",
      level: "Dasar — [Sesuaikan]",
      note: "Perancangan tabel relasional dan query CRUD dasar."
    },

    // Tools
    {
      id: "skill-vscode",
      name: "Visual Studio Code",
      category: "Tools",
      level: "Digunakan Sehari-hari",
      note: "Editor utama untuk pengembangan web dan manajemen file."
    },
    {
      id: "skill-git",
      name: "Git",
      category: "Tools",
      level: "Dasar — [Sesuaikan]",
      note: "Commit, branch, dan pencatatan riwayat perubahan kode."
    },
    {
      id: "skill-github",
      name: "GitHub",
      category: "Tools",
      level: "Dasar — [Sesuaikan]",
      note: "Penyimpanan repositori, kolaborasi, dan publikasi project."
    }
  ],

  projects: [
    {
      id: "proj-finance-tracker",
      title: "Personal Finance Tracker",
      subtitle: "Personal Project",
      image_url: "assets/images/projects/finance-tracker-placeholder.svg",
      description:
        "Aplikasi web untuk membantu mencatat dan mengelola pemasukan serta pengeluaran pribadi secara terstruktur.",
      note: "Catatan: Aplikasi ini menggunakan input transaksi manual dan belum terhubung langsung dengan bank maupun e-wallet.",
      technologies: ["HTML", "CSS", "JavaScript"],
      features: [
        "Menambahkan pemasukan",
        "Menambahkan pengeluaran",
        "Memilih sumber dana seperti DANA atau rekening bank",
        "Menentukan kategori transaksi",
        "Mencatat pembayaran utang",
        "Melihat riwayat transaksi",
        "Menampilkan ringkasan keuangan"
      ],
      github_url: "",
      demo_url: "",
      is_placeholder_links: true,
      featured: true
    },
    {
      id: "proj-coursework-placeholder",
      title: "[Nama Project Perkuliahan Anda]",
      subtitle: "Project Perkuliahan — Placeholder",
      image_url: "assets/images/projects/course-project-placeholder.svg",
      description:
        "[Placeholder: Ganti dengan deskripsi singkat project nyata yang pernah Anda buat selama perkuliahan, terutama yang menunjukkan kemampuan membuat antarmuka web.]",
      note: "Slot ini disediakan untuk project perkuliahan asli Anda. Hindari menampilkan project fiktif.",
      technologies: ["HTML", "CSS", "JavaScript", "PHP", "MySQL"],
      features: [
        "[Fitur utama 1 dari project perkuliahan Anda]",
        "[Fitur utama 2 dari project perkuliahan Anda]",
        "[Fitur utama 3 dari project perkuliahan Anda]"
      ],
      github_url: "",
      demo_url: "",
      is_placeholder_links: true,
      featured: true
    }
  ],

  experiences: [
    {
      id: "exp-placeholder",
      role: "[Peran / Aktivitas — Opsional]",
      organization: "[Nama Organisasi / Kepanitiaan / Proyek Tim]",
      period: "[Bulan Tahun – Bulan Tahun]",
      description:
        "[Placeholder: Isi dengan pengalaman organisasi, asisten praktikum, kepanitiaan, atau kerja tim nyata. Jika belum ada, bagian ini bisa dihapus atau dikosongkan melalui Admin Dashboard.]",
      is_placeholder: true
    }
  ]
};
