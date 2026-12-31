const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzjXksv3NIBZmucRvTwF46BHoDLDhJnowrzNMsmL-Hr_WQHsy731AqI6pAvUiCBteuy/exec";

let latihanData = [];
let bankKuis = {};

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
let judulKuisAktif = "";
let namaSiswa = "";
let kelasSiswa = "";
let filterAktif = "semua";

async function muatDataDariSheet() {
  daftarLatihanEl.innerHTML = "";
  const loading = document.createElement("p");
  loading.className = "pesan-info";
  loading.textContent = "Memuat daftar latihan soal...";
  daftarLatihanEl.appendChild(loading);

  try {
    const response = await fetch(`${APPS_SCRIPT_URL}?aksi=latihan_soal`);
    const hasil = await response.json();
    if (hasil.status !== "ok") {
      throw new Error(hasil.message || "Respon server tidak valid");
    }
    latihanData = Array.isArray(hasil.latihanData) ? hasil.latihanData : [];
    bankKuis = hasil.bankKuis || {};
    renderLatihan(filterAktif);
  } catch (err) {
    daftarLatihanEl.innerHTML = "";
    const pesan = document.createElement("p");
    pesan.className = "pesan-info";
    pesan.textContent = "Gagal memuat data dari Google Sheets. Pastikan versi deployment Apps Script terbaru sudah aktif dan akses disetel ke Anyone.";
    daftarLatihanEl.appendChild(pesan);
  }
}

function labelTipe(tipe) {
  if (tipe === "kuis") return { teks: "Kuis Interaktif", kelas: "badge-kuis" };
  if (tipe === "pdf") return { teks: "PDF", kelas: "badge-pdf" };
  return { teks: "Google Form", kelas: "badge-form" };
}

function renderLatihan(filterJenjang = "semua") {
  filterAktif = filterJenjang;
  daftarLatihanEl.innerHTML = "";
  const hasil = filterJenjang === "semua"
    ? latihanData
    : latihanData.filter((item) => item.jenjang.toLowerCase() === filterJenjang.toLowerCase());

  if (hasil.length === 0) {
    const pesan = document.createElement("p");
    pesan.className = "pesan-info";
    pesan.textContent = "Belum ada latihan soal untuk jenjang ini.";
    daftarLatihanEl.appendChild(pesan);
    return;
  }

  hasil.forEach((item) => {
    const kartu = document.createElement("article");
    kartu.className = "kartu-latihan";

    const infoTipe = labelTipe(item.tipe);

    const badgeBaris = document.createElement("div");
    badgeBaris.className = "badge-baris";

    const badgeJenjang = document.createElement("span");
    badgeJenjang.className = "badge badge-jenjang";
    badgeJenjang.textContent = [item.jenjang, item.kelas].filter(Boolean).join(" - ") || "Umum";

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
      tombol.addEventListener("click", () => bukaFormIdentitas(item.id, item.judul));
      kartu.appendChild(tombol);
    } else if (/^https?:\/\//i.test(item.tautan)) {
      const tautan = document.createElement("a");
      tautan.className = "btn-aksi";
      tautan.href = item.tautan;
      tautan.textContent = item.tipe === "pdf" ? "Buka PDF" : "Buka Form";
      kartu.appendChild(tautan);
    } else {
      const info = document.createElement("span");
      info.className = "pesan-info";
      info.textContent = "Tautan belum diisi.";
      kartu.appendChild(info);
    }

    daftarLatihanEl.appendChild(kartu);
  });
}

function bukaFormIdentitas(id, judul) {
  const soalList = bankKuis[id];
  idKuisAktif = id;
  judulKuisAktif = judul;
  kuisJudul.textContent = judul;
  modalKuis.classList.remove("tersembunyi");
  kuisKonten.innerHTML = "";

  if (!soalList || soalList.length === 0) {
    const pesan = document.createElement("p");
    pesan.className = "pesan-info";
    pesan.textContent = "Soal untuk kuis ini belum tersedia di tab Bank_Soal.";
    kuisKonten.appendChild(pesan);
    return;
  }

  const form = document.createElement("form");
  form.className = "form-identitas";

  const labelNama = document.createElement("label");
  labelNama.textContent = "Nama Lengkap Siswa";
  const inputNama = document.createElement("input");
  inputNama.type = "text";
  inputNama.required = true;
  inputNama.placeholder = "Contoh: Ahmad Fauzi";
  inputNama.value = namaSiswa;

  const labelKelas = document.createElement("label");
  labelKelas.textContent = "Kelas / Madrasah";
  const inputKelas = document.createElement("input");
  inputKelas.type = "text";
  inputKelas.required = true;
  inputKelas.placeholder = "Contoh: 7A MTs Maarif";
  inputKelas.value = kelasSiswa;

  const btnMulai = document.createElement("button");
  btnMulai.type = "submit";
  btnMulai.className = "btn-aksi btn-lanjut";
  btnMulai.textContent = "Mulai Mengerjakan";

  form.append(labelNama, inputNama, labelKelas, inputKelas, btnMulai);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    namaSiswa = inputNama.value.trim();
    kelasSiswa = inputKelas.value.trim();
    if (!namaSiswa || !kelasSiswa) return;
    mulaiKuis(soalList);
  });

  kuisKonten.appendChild(form);
}

function mulaiKuis(soalList) {
  kuisAktif = soalList;
  indeksSoal = 0;
  skor = 0;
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
  pembahasan.textContent = data.pembahasan ? `Pembahasan: ${data.pembahasan}` : "";

  const btnLanjut = document.createElement("button");
  btnLanjut.className = "btn-aksi btn-lanjut tersembunyi";
  btnLanjut.textContent = indeksSoal === kuisAktif.length - 1 ? "Lihat & Simpan Skor" : "Soal Berikutnya";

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
      semuaTombol.forEach((t) => { t.disabled = true; });

      if (idx === data.jawaban) {
        tombol.classList.add("benar");
        skor++;
      } else {
        tombol.classList.add("salah");
        semuaTombol[data.jawaban].classList.add("benar");
      }

      if (data.pembahasan) {
        pembahasan.classList.remove("tersembunyi");
      }
      btnLanjut.classList.remove("tersembunyi");
    });
    opsiList.appendChild(tombol);
  });

  kuisKonten.append(progres, teksSoal, opsiList, pembahasan, btnLanjut);
}

async function kirimSkorKeSheet(nilai) {
  const payload = {
    aksi: "simpan_skor",
    id_kuis: idKuisAktif,
    judul_kuis: judulKuisAktif,
    nama_siswa: namaSiswa,
    kelas_siswa: kelasSiswa,
    benar: skor,
    total_soal: kuisAktif.length,
    nilai: nilai
  };

  const response = await fetch(APPS_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload)
  });

  const hasil = await response.json();
  if (hasil.status !== "ok") {
    throw new Error(hasil.message || "Gagal menyimpan");
  }
}

function tampilkanSkor() {
  const nilai = Math.round((skor / kuisAktif.length) * 100);
  kuisKonten.innerHTML = "";

  const box = document.createElement("div");
  box.className = "skor-box";

  const infoSiswa = document.createElement("p");
  infoSiswa.textContent = `${namaSiswa} (${kelasSiswa})`;

  const label = document.createElement("p");
  label.textContent = `Jawaban benar: ${skor} dari ${kuisAktif.length} soal`;

  const angka = document.createElement("div");
  angka.className = "skor-angka";
  angka.textContent = `${nilai}`;

  const statusSimpan = document.createElement("p");
  statusSimpan.className = "status-simpan";
  statusSimpan.textContent = "Menyimpan skor ke Google Sheets...";

  const btnUlang = document.createElement("button");
  btnUlang.className = "btn-aksi btn-lanjut";
  btnUlang.textContent = "Ulangi Kuis";
  btnUlang.addEventListener("click", () => bukaFormIdentitas(idKuisAktif, judulKuisAktif));

  box.append(infoSiswa, label, angka, statusSimpan, btnUlang);
  kuisKonten.appendChild(box);

  kirimSkorKeSheet(nilai)
    .then(() => {
      statusSimpan.className = "status-simpan sukses";
      statusSimpan.textContent = "Skor berhasil tercatat di rekap guru.";
    })
    .catch(() => {
      statusSimpan.className = "status-simpan gagal";
      statusSimpan.textContent = "Skor belum berhasil terkirim ke Google Sheets. Periksa koneksi internet.";
    });
}

function tutupModal() {
  modalKuis.classList.add("tersembunyi");
}

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("aktif"));
    btn.classList.add("aktif");
    renderLatihan(btn.dataset.jenjang);
  });
});

btnTutupKuis.addEventListener("click", tutupModal);
modalKuis.addEventListener("click", (event) => {
  if (event.target === modalKuis) tutupModal();
});

muatDataDariSheet();
