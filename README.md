# 🌿 StudyFlow

Ruang belajar pribadimu — Pomodoro timer, kalender streak, dan pemutar musik dari file sendiri.

## Fitur

- **Pomodoro Timer** — preset 25/5, 50/10, 90/20, atau atur sendiri bebas
- **Alarm bunyi** saat sesi selesai
- **Kalender belajar** — hari yang sudah belajar ditandai otomatis
- **Streak harian** — berapa hari berturut-turut kamu belajar
- **Musik dari file sendiri** — upload MP3/WAV/OGG langsung dari komputermu, bisa playlist

## Cara Pakai

1. **Buka di browser** — cukup double-click `index.html`, atau:
   ```
   # Kalau mau pakai live server (VS Code extension)
   klik kanan index.html → Open with Live Server
   ```

2. **Upload musik** — klik area upload di panel kanan, pilih file audio dari komputermu

3. **Atur timer** — pilih preset atau klik "atur sendiri ✏️"

## Struktur Project

```
studyflow/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── app.js
└── README.md
```

## Push ke GitHub

```bash
git init
git add .
git commit -m "first commit: StudyFlow app"
git remote add origin https://github.com/username/studyflow.git
git push -u origin main
```

> Data belajar (streak & kalender) tersimpan di `localStorage` browser — tidak hilang walau halaman ditutup.
