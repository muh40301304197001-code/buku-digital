const latihanData = [
  {
    id: "fikih-7-pts",
    judul: "Kuis Fikih - Thaharah & Shalat",
    jenjang: "MTs",
    kelas: "Kelas 7",
    tipe: "kuis",
    deskripsi: "Latihan pilihan ganda interaktif dengan skor dan pembahasan langsung."
  },
  {
    id: "mtk-1-pdf",
    judul: "Bank Soal Matematika PAS",
    jenjang: "MI",
    kelas: "Kelas 1",
    tipe: "pdf",
    tautan: "https://drive.google.com/file/d/GANTI_ID_FILE/view",
    deskripsi: "Kumpulan soal latihan beserta kunci jawaban dalam format PDF."
  },
  {
    id: "bindo-10-form",
    judul: "Uji Kompetensi Bahasa Indonesia",
    jenjang: "MA",
    kelas: "Kelas 10",
    tipe: "form",
    tautan: "https://docs.google.com/forms/d/e/GANTI_ID_FORM/viewform",
    deskripsi: "Kerjakan melalui Google Form agar nilai tercatat otomatis oleh guru."
  }
];

const bankKuis = {
  "fikih-7-pts": [
    {
      soal: "Air yang suci dan menyucikan sehingga sah digunakan untuk berwudu disebut air...",
      opsi: ["Mutanajjis", "Mutlak", "Musyammas", "Musta'mal"],
      jawaban: 1,
      pembahasan: "Air mutlak adalah air yang suci zatnya sekaligus menyucikan benda lain."
    },
    {
      soal: "Berikut ini yang termasuk rukun wudu adalah...",
      opsi: ["Berkumur-kumur", "Membasuh kedua telinga", "Membasuh wajah", "Membaca basmalah"],
      jawaban: 2,
      pembahasan: "Membasuh wajah merupakan salah satu rukun wudu yang wajib dilakukan."
    },
    {
      soal: "Salah satu hal yang membatalkan shalat adalah...",
      opsi: ["Membaca doa iftitah", "Makan atau minum dengan sengaja", "Melakukan sujud sahwi", "Membaca surat pendek"],
      jawaban: 1,
      pembahasan: "Makan atau minum secara sengaja ketika shalat membatalkan shalat."
    }
  ]
};

const daftarLatihanEl = document.getElementById("daftar-latihan");
const filterButtons = document.querySelectorAll(".btn-jenjang");
const modalKuis = document.getElementById("modal-kuis");
const kuisJudul = document.getElementById("kuis-judul");
const kuisKonten = document.getElementById("kuis-konten");
const btnTutupKuis = document.getElementById("btn-tutup-kuis");

let kuisAktif = [];
let indeksSoal = 0;
let skor = 0;
let idKuisAktif = "";

function labelTipe(tipe) {
  if (tipe === "kuis") return { teks: "Kuis Interaktif", kelas: "badge-kuis" };
  if (tipe === "pdf") return { teks: "PDF", kelas: "badge-pdf" };
  return { teks: "Google Form", kelas: "badge-form" };
}

function renderLatihan(filterJenjang = "semua") {
  daftarLatihanEl.innerHTML = "";
  const hasil = filterJenjang === "semua"
    ? latihanData
    : latihanData.filter(item => item.jenjang === filterJenjang);

  if (hasil.length === 0) {
    const pesan = document.createElement("p");
    pesan.textContent = "Belum ada latihan soal untuk jenjang ini.";
    daftarLatihanEl.appendChild(pesan);
    return;
  }

  hasil.forEach(item => {
    const kartu = document.createElement("article");
    kartu.className = "kartu-latihan";

    const infoTipe = labelTipe(item.tipe);

    const badgeBaris = document.createElement("div");
    badgeBaris.className = "badge-baris";

    const badgeJenjang = document.createElement("span");
    badgeJenjang.className = "badge badge-jenjang";
    badgeJenjang.textContent = `${item.jenjang} - ${item.kelas}`;

    const badgeTipe = document.createElement("span");
    badgeTipe.className = `badge ${infoTipe.kelas}`;
    badgeTipe.textContent = infoTipe.teks;

    badgeBaris.append(badgeJenjang, badgeTipe);

    const judul = document.createElement("h3");
    judul.textContent = item.judul;

    const deskripsi = document.createElement("p");
    deskripsi.textContent = item.deskripsi;

    kartu.append(badgeBaris, judul, deskripsi);

    if (item.tipe === "kuis") {
      const tombol = document.createElement("button");
      tombol.className = "btn-aksi";
      tombol.textContent = "Mulai Kuis";
      tombol.addEventListener("click", () => mulaiKuis(item.id, item.judul));
      kartu.appendChild(tombol);
    } else {
      const tautan = document.createElement("a");
      tautan.className = "btn-aksi";
      tautan.href = item.tautan;
      tautan.textContent = item.tipe === "pdf" ? "Buka PDF" : "Buka Form";
      kartu.appendChild(tautan);
    }

    daftarLatihanEl.appendChild(kartu);
  });
}

function mulaiKuis(id, judul) {
  const soalList = bankKuis[id];
  if (!soalList || soalList.length === 0) return;

  idKuisAktif = id;
  kuisAktif = soalList;
  indeksSoal = 0;
  skor = 0;
  kuisJudul.textContent = judul;
  modalKuis.classList.remove("tersembunyi");
  renderSoal();
}

function renderSoal() {
  const data = kuisAktif[indeksSoal];
  kuisKonten.innerHTML = "";

  const progres = document.createElement("div");
  progres.className = "kuis-progres";
  progres.textContent = `Soal ${indeksSoal + 1} dari ${kuisAktif.length}`;

  const teksSoal = document.createElement("div");
  teksSoal.className = "kuis-soal";
  teksSoal.textContent = data.soal;

  const opsiList = document.createElement("div");
  opsiList.className = "opsi-list";

  const pembahasan = document.createElement("div");
  pembahasan.className = "kuis-pembahasan tersembunyi";
  pembahasan.textContent = `Pembahasan: ${data.pembahasan}`;

  const btnLanjut = document.createElement("button");
  btnLanjut.className = "btn-aksi btn-lanjut tersembunyi";
  btnLanjut.textContent = indeksSoal === kuisAktif.length - 1 ? "Lihat Skor" : "Soal Berikutnya";

  btnLanjut.addEventListener("click", () => {
    indeksSoal++;
    if (indeksSoal < kuisAktif.length) {
      renderSoal();
    } else {
      tampilkanSkor();
    }
  });

  data.opsi.forEach((teksOpsi, idx) => {
    const tombol = document.createElement("button");
    tombol.className = "btn-opsi";
    tombol.textContent = teksOpsi;
    tombol.addEventListener("click", () => {
      const semuaTombol = opsiList.querySelectorAll(".btn-opsi");
      semuaTombol.forEach(t => { t.disabled = true; });

      if (idx === data.jawaban) {
        tombol.classList.add("benar");
        skor++;
      } else {
        tombol.classList.add("salah");
        semuaTombol[data.jawaban].classList.add("benar");
      }

      pembahasan.classList.remove("tersembunyi");
      btnLanjut.classList.remove("tersembunyi");
    });
    opsiList.appendChild(tombol);
  });

  kuisKonten.append(progres, teksSoal, opsiList, pembahasan, btnLanjut);
}

function tampilkanSkor() {
  const nilai = Math.round((skor / kuisAktif.length) * 100);
  kuisKonten.innerHTML = "";

  const box = document.createElement("div");
  box.className = "skor-box";

  const label = document.createElement("p");
  label.textContent = `Jawaban benar: ${skor} dari ${kuisAktif.length} soal`;

  const angka = document.createElement("div");
  angka.className = "skor-angka";
  angka.textContent = `${nilai}`;

  const btnUlang = document.createElement("button");
  btnUlang.className = "btn-aksi btn-lanjut";
  btnUlang.textContent = "Ulangi Kuis";
  btnUlang.addEventListener("click", () => mulaiKuis(idKuisAktif, kuisJudul.textContent));

  box.append(label, angka, btnUlang);
  kuisKonten.appendChild(box);
}

function tutupModal() {
  modalKuis.classList.add("tersembunyi");
}

filterButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    filterButtons.forEach(b => b.classList.remove("aktif"));
    btn.classList.add("aktif");
    renderLatihan(btn.dataset.jenjang);
  });
});

btnTutupKuis.addEventListener("click", tutupModal);
modalKuis.addEventListener("click", event => {
  if (event.target === modalKuis) tutupModal();
});

renderLatihan();
