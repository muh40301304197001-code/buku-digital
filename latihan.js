const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzjXksv3NIBZmucRvTwF46BHoDLDhJnowrzNMsmL-Hr_WQHsy731AqI6pAvUiCBteuy/exec";

let latihanData = [];
let bankKuis = {};
let siswaPerKelas = {};
let statusDaftarSiswa = "memuat"; // "memuat" | "siap" | "kosong" | "gagal"
let pesanDaftarSiswa = "Memuat daftar kelas dan siswa...";

const daftarLatihanEl = document.getElementById("daftar-latihan");
const filterButtons = document.querySelectorAll(".btn-jenjang");
const selectFilterKelas = document.getElementById("filter-kelas");
const selectFilterMapel = document.getElementById("filter-mapel");
const selectFilterBab = document.getElementById("filter-bab");
const inputCariLatihan = document.getElementById("cari-latihan");
const btnResetFilter = document.getElementById("btn-reset-filter");
const infoJumlahLatihan = document.getElementById("info-jumlah-latihan");
const modalKuis = document.getElementById("modal-kuis");
const kuisJudul = document.getElementById("kuis-judul");
const kuisKonten = document.getElementById("kuis-konten");
const btnTutupKuis = document.getElementById("btn-tutup-kuis");

function bersihkanTeks(nilai) {
  return String(nilai ?? "").replace(/\s+/g, " ").trim();
}

function normalisasiKelas(nilai) {
  const teks = bersihkanTeks(nilai);
  const cocok = teks.match(/\d+/);
  if (!cocok) return "";
  const angka = parseInt(cocok[0], 10);
  if (angka >= 1 && angka <= 12) return String(angka);
  return "";
}

function konversiNomorUrut(teks) {
  const s = bersihkanTeks(teks).toUpperCase();
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  const petaRomawi = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const nilai = petaRomawi[s[i]] || 0;
    const berikutnya = petaRomawi[s[i + 1]] || 0;
    total += nilai < berikutnya ? -nilai : nilai;
  }
  return total > 0 ? total : 999;
}

function ekstrakInfoMapelBab(item) {
  const judul = bersihkanTeks(item.judul);
  const mapelManual = bersihkanTeks(item.mapel || item.mata_pelajaran || "");
  const polaBab = /^(.*?)\s+(?:(Bab|Unit|Tema|Modul|Pelajaran|Pertemuan)\s+([IVXLCDM]+|\d+)\s*(?:[:\-–]\s*(.*))?)$/i;
  const cocok = judul.match(polaBab);

  if (cocok) {
    const mapel = mapelManual || bersihkanTeks(cocok[1]) || "Paket Umum / Lainnya";
    const jenisBagian = bersihkanTeks(cocok[2]);
    const nomorBagian = bersihkanTeks(cocok[3]).toUpperCase();
    const topik = bersihkanTeks(cocok[4]);
    const labelBab = topik
      ? `${jenisBagian} ${nomorBagian}: ${topik}`
      : `${jenisBagian} ${nomorBagian}`;
    return {
      mapel,
      mapelKey: mapel.toLowerCase(),
      labelBab,
      nomorUrut: konversiNomorUrut(nomorBagian)
    };
  }

  const indeksTitikDua = judul.indexOf(":");
  if (indeksTitikDua > 0) {
    const mapel = mapelManual || bersihkanTeks(judul.slice(0, indeksTitikDua)) || "Paket Umum / Lainnya";
    const labelBab = bersihkanTeks(judul.slice(indeksTitikDua + 1)) || judul;
    return {
      mapel,
      mapelKey: mapel.toLowerCase(),
      labelBab,
      nomorUrut: 999
    };
  }

  const mapel = mapelManual || "Paket Umum / Lainnya";
  return {
    mapel,
    mapelKey: mapel.toLowerCase(),
    labelBab: judul || bersihkanTeks(item.id),
    nomorUrut: 999
  };
}

function tentukanJenjangDariKelas(teksKelas) {
  const teks = bersihkanTeks(teksKelas).toUpperCase();
  const angka = normalisasiKelas(teks);
  if (angka) {
    const n = parseInt(angka, 10);
    if (n >= 1 && n <= 6) return "MI";
    if (n >= 7 && n <= 9) return "MTs";
    if (n >= 10 && n <= 12) return "MA";
  }
  if (/\bMI\b/.test(teks)) return "MI";
  if (/\bMTS\b/.test(teks)) return "MTs";
  if (/\bMA\b/.test(teks)) return "MA";
  return "";
}

function ambilRentangKelas(jenjang) {
  const j = bersihkanTeks(jenjang).toLowerCase();
  if (j === "mi") return { min: 1, max: 6, label: "MI" };
  if (j === "mts") return { min: 7, max: 9, label: "MTs" };
  if (j === "ma") return { min: 10, max: 12, label: "MA" };
  return { min: 1, max: 12, label: "Semua" };
}

function kelasDalamRentang(kodeKelas, rentang) {
  const n = Number(kodeKelas);
  return Number.isInteger(n) && n >= rentang.min && n <= rentang.max;
}

const sesiAktif = sessionStorage.getItem("sesi_latihan_aktif") === "1";
const peranLogin = bersihkanTeks(localStorage.getItem("peran_pengunjung") || "");
const namaLogin = bersihkanTeks(localStorage.getItem("nama_pengunjung") || "");
const kelasAsliLogin = bersihkanTeks(localStorage.getItem("kelas_asli_pengunjung") || "");
const jenjangTersimpan = bersihkanTeks(localStorage.getItem("jenjang_pengunjung") || "");
const isGuru = peranLogin.toLowerCase() === "guru";
const isSiswa = peranLogin.toLowerCase() === "siswa";
const jenjangSiswa = isSiswa
  ? (tentukanJenjangDariKelas(jenjangTersimpan) || tentukanJenjangDariKelas(kelasAsliLogin))
  : "";
const rentangKelasAktif = isSiswa
  ? ambilRentangKelas(jenjangSiswa)
  : { min: 1, max: 12, label: "Semua" };
const aksesValid = sesiAktif && Boolean(namaLogin) && (isGuru || (isSiswa && Boolean(jenjangSiswa)));

let kuisAktif = [];
let indeksSoal = 0;
let skor = 0;
let idKuisAktif = "";
let judulKuisAktif = "";
let namaSiswa = isSiswa ? namaLogin : "";
let kelasKodeSiswa = isSiswa ? normalisasiKelas(kelasAsliLogin) : "";
if (kelasKodeSiswa && !kelasDalamRentang(kelasKodeSiswa, rentangKelasAktif)) {
  kelasKodeSiswa = "";
}
let kelasSiswa = kelasKodeSiswa ? `Kelas ${kelasKodeSiswa}` : "";
let filterAktif = isSiswa ? jenjangSiswa : "semua";
let filterKelasAktif = "semua";
let filterMapelAktif = "semua";
let filterBabAktif = "semua";
let kataKunciCari = "";

function terapkanAksesFilterJenjang() {
  if (!isSiswa) return;
  filterButtons.forEach((btn) => {
    const target = bersihkanTeks(btn.dataset.jenjang).toLowerCase();
    const cocok = target === jenjangSiswa.toLowerCase();
    btn.classList.toggle("aktif", cocok);
    btn.style.display = cocok ? "" : "none";
    btn.disabled = !cocok;
  });
  filterAktif = jenjangSiswa;
}

function ambilRentangFilterSaatIni() {
  if (isSiswa) return rentangKelasAktif;
  return ambilRentangKelas(filterAktif);
}

function perbaruiDropdownKelas(hasilJenjang) {
  if (!selectFilterKelas) return;
  const rentang = ambilRentangFilterSaatIni();

  if (filterKelasAktif !== "semua" && !kelasDalamRentang(filterKelasAktif, rentang)) {
    filterKelasAktif = "semua";
  }

  const jumlahPerKelas = {};
  hasilJenjang.forEach((item) => {
    const kode = normalisasiKelas(item.kelas);
    if (!kode) return;
    jumlahPerKelas[kode] = (jumlahPerKelas[kode] || 0) + 1;
  });

  selectFilterKelas.innerHTML = "";
  const optSemua = document.createElement("option");
  optSemua.value = "semua";
  optSemua.textContent = rentang.label === "Semua"
    ? "Semua Kelas (1 - 12)"
    : `Semua Kelas ${rentang.label} (${rentang.min} - ${rentang.max})`;
  selectFilterKelas.appendChild(optSemua);

  for (let k = rentang.min; k <= rentang.max; k++) {
    const kode = String(k);
    const opt = document.createElement("option");
    opt.value = kode;
    const jumlah = jumlahPerKelas[kode] || 0;
    opt.textContent = jumlah > 0 ? `Kelas ${kode} (${jumlah} latihan)` : `Kelas ${kode}`;
    selectFilterKelas.appendChild(opt);
  }

  selectFilterKelas.value = filterKelasAktif;
}

function perbaruiDropdownMapel(hasilKelas) {
  if (!selectFilterMapel) return;

  const petaMapel = new Map();
  hasilKelas.forEach((item) => {
    const info = ekstrakInfoMapelBab(item);
    if (!petaMapel.has(info.mapelKey)) {
      petaMapel.set(info.mapelKey, { label: info.mapel, jumlah: 0 });
    }
    petaMapel.get(info.mapelKey).jumlah += 1;
  });

  if (filterMapelAktif !== "semua" && !petaMapel.has(filterMapelAktif)) {
    filterMapelAktif = "semua";
    filterBabAktif = "semua";
  }

  const daftarMapel = Array.from(petaMapel.entries()).sort((a, b) => {
    const keyLainnya = "paket umum / lainnya";
    if (a[0] === keyLainnya && b[0] !== keyLainnya) return 1;
    if (b[0] === keyLainnya && a[0] !== keyLainnya) return -1;
    return a[1].label.localeCompare(b[1].label, "id", { sensitivity: "base" });
  });

  selectFilterMapel.innerHTML = "";
  const optSemua = document.createElement("option");
  optSemua.value = "semua";
  optSemua.textContent = daftarMapel.length > 0
    ? `Semua Mata Pelajaran (${daftarMapel.length})`
    : "Belum ada mata pelajaran";
  selectFilterMapel.appendChild(optSemua);

  daftarMapel.forEach(([key, data]) => {
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = `${data.label} (${data.jumlah})`;
    selectFilterMapel.appendChild(opt);
  });

  selectFilterMapel.disabled = daftarMapel.length === 0;
  selectFilterMapel.value = filterMapelAktif;
}

function perbaruiDropdownBab(hasilMapel) {
  if (!selectFilterBab) return;
  selectFilterBab.innerHTML = "";

  if (filterMapelAktif === "semua") {
    filterBabAktif = "semua";
    const opt = document.createElement("option");
    opt.value = "semua";
    opt.textContent = "-- Pilih Mapel Dahulu --";
    selectFilterBab.appendChild(opt);
    selectFilterBab.disabled = true;
    selectFilterBab.value = "semua";
    return;
  }

  const daftarBab = hasilMapel
    .map((item) => ({
      id: bersihkanTeks(item.id),
      ...ekstrakInfoMapelBab(item)
    }))
    .sort((a, b) => {
      if (a.nomorUrut !== b.nomorUrut) return a.nomorUrut - b.nomorUrut;
      return a.labelBab.localeCompare(b.labelBab, "id", { sensitivity: "base" });
    });

  const valid = daftarBab.some((b) => b.id === filterBabAktif);
  if (filterBabAktif !== "semua" && !valid) {
    filterBabAktif = "semua";
  }

  const optSemua = document.createElement("option");
  optSemua.value = "semua";
  optSemua.textContent = `Semua Bab / Topik (${daftarBab.length})`;
  selectFilterBab.appendChild(optSemua);

  daftarBab.forEach((bab) => {
    const opt = document.createElement("option");
    opt.value = bab.id;
    opt.textContent = bab.labelBab;
    selectFilterBab.appendChild(opt);
  });

  selectFilterBab.disabled = daftarBab.length === 0;
  selectFilterBab.value = filterBabAktif;
}

function normalisasiDaftarSiswa(hasil) {
  const mapSet = {};
  for (let k = 1; k <= 12; k++) {
    mapSet[String(k)] = new Set();
  }

  function hitungTotal() {
    let total = 0;
    for (let k = 1; k <= 12; k++) {
      total += mapSet[String(k)].size;
    }
    return total;
  }

  function tambah(kelasInput, namaInput, peranInput) {
    if (peranInput !== undefined && peranInput !== null) {
      const peran = bersihkanTeks(peranInput).toLowerCase();
      if (peran && peran !== "siswa") return;
    }
    const kelas = normalisasiKelas(kelasInput);
    const nama = bersihkanTeks(namaInput);
    if (!kelas || !nama) return;
    mapSet[kelas].add(nama);
  }

  function prosesArray(arr) {
    arr.forEach((item, index) => {
      if (Array.isArray(item)) {
        if (index === 0 && bersihkanTeks(item[0]).toLowerCase() === "peran") return;
        tambah(item[2], item[1], item[0]);
      } else if (item && typeof item === "object") {
        const peran = item.peran ?? item.Peran ?? item.role ?? item.Role ?? null;
        const nama = item.nama ?? item.Nama ?? item.nama_siswa ?? item.namaLengkap ?? item.name ?? "";
        const kelas = item.kelas ?? item.Kelas ?? item.kelas_siswa ?? item.class ?? "";
        tambah(kelas, nama, peran);
      }
    });
  }

  function prosesObjekPerKelas(obj) {
    Object.entries(obj).forEach(([kunciKelas, daftar]) => {
      if (!Array.isArray(daftar)) return;
      daftar.forEach((item) => {
        if (typeof item === "string" || typeof item === "number") {
          tambah(kunciKelas, item, "siswa");
        } else if (item && typeof item === "object") {
          const peran = item.peran ?? item.Peran ?? item.role ?? item.Role ?? null;
          const nama = item.nama ?? item.Nama ?? item.nama_siswa ?? item.namaLengkap ?? item.name ?? "";
          tambah(kunciKelas, nama, peran);
        }
      });
    });
  }

  if (Array.isArray(hasil)) {
    prosesArray(hasil);
  } else if (hasil && typeof hasil === "object") {
    const kunciArray = ["siswa", "data", "daftarSiswa", "daftar_siswa", "items", "rows", "list", "users"];
    for (const kunci of kunciArray) {
      if (!(kunci in hasil)) continue;
      if (Array.isArray(hasil[kunci])) {
        prosesArray(hasil[kunci]);
      } else if (hasil[kunci] && typeof hasil[kunci] === "object") {
        prosesObjekPerKelas(hasil[kunci]);
      }
      if (hitungTotal() > 0) break;
    }

    if (hitungTotal() === 0) {
      const kunciObjek = ["siswaPerKelas", "perKelas", "dataPerKelas", "byKelas", "kelas"];
      for (const kunci of kunciObjek) {
        if (hasil[kunci] && typeof hasil[kunci] === "object" && !Array.isArray(hasil[kunci])) {
          prosesObjekPerKelas(hasil[kunci]);
          if (hitungTotal() > 0) break;
        }
      }
    }

    if (hitungTotal() === 0) {
      prosesObjekPerKelas(hasil);
    }
  }

  const data = {};
  for (let k = 1; k <= 12; k++) {
    const key = String(k);
    data[key] = Array.from(mapSet[key]).sort((a, b) => a.localeCompare(b, "id", { sensitivity: "base" }));
  }
  return { data, total: hitungTotal() };
}

async function muatDaftarSiswa() {
  statusDaftarSiswa = "memuat";
  pesanDaftarSiswa = "Memuat daftar kelas dan siswa dari Google Sheets...";
  perbaruiDropdownJikaTerbuka();

  try {
    const response = await fetch(`${APPS_SCRIPT_URL}?aksi=daftar_siswa`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const hasil = await response.json();
    if (hasil && typeof hasil === "object" && "status" in hasil && hasil.status !== "ok") {
      throw new Error(hasil.message || hasil.error || "Respon daftar siswa tidak valid");
    }
    if (hasil && typeof hasil === "object" && hasil.error) {
      throw new Error(hasil.error);
    }

    const { data, total } = normalisasiDaftarSiswa(hasil);
    siswaPerKelas = data;

    if (total === 0) {
      statusDaftarSiswa = "kosong";
      pesanDaftarSiswa = "Daftar siswa belum terbaca dari server (?aksi=daftar_siswa). Pastikan tab Data_Pengguna berisi siswa Kelas 1–12 dan rute daftar_siswa aktif di Apps Script.";
    } else {
      statusDaftarSiswa = "siap";
      pesanDaftarSiswa = "";
    }
  } catch (err) {
    statusDaftarSiswa = "gagal";
    pesanDaftarSiswa = "Gagal memuat daftar siswa. Periksa koneksi internet lalu tekan Muat Ulang Daftar Siswa.";
  }

  perbaruiDropdownJikaTerbuka();
}

async function muatDataDariSheet() {
  daftarLatihanEl.innerHTML = "";
  const loading = document.createElement("p");
  loading.className = "pesan-info";
  loading.textContent = "Memuat daftar latihan soal...";
  daftarLatihanEl.appendChild(loading);
  if (infoJumlahLatihan) infoJumlahLatihan.textContent = "";

  muatDaftarSiswa();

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
  const t = bersihkanTeks(tipe).toLowerCase();
  if (t === "kuis") {
    return { teks: "Kuis Interaktif", kelas: "badge-kuis", tombol: "Mulai Kuis", kelasTombol: "" };
  }
  if (t === "pdf") {
    return { teks: "PDF", kelas: "badge-pdf", tombol: "Buka PDF", kelasTombol: "" };
  }
  if (t === "video") {
    return { teks: "Video Pembelajaran", kelas: "badge-video", tombol: "Tonton Video", kelasTombol: "btn-video" };
  }
  if (t === "interaktif") {
    return { teks: "Media Interaktif", kelas: "badge-interaktif", tombol: "Buka Aktivitas", kelasTombol: "btn-interaktif" };
  }
  return { teks: "Google Form", kelas: "badge-form", tombol: "Buka Form", kelasTombol: "" };
}

function renderLatihan(filterJenjang = filterAktif) {
  const filterDipakai = isSiswa ? jenjangSiswa : filterJenjang;
  filterAktif = filterDipakai;

  const hasilJenjang = bersihkanTeks(filterDipakai).toLowerCase() === "semua"
    ? latihanData
    : latihanData.filter(
        (item) => bersihkanTeks(item.jenjang).toLowerCase() === bersihkanTeks(filterDipakai).toLowerCase()
      );

  perbaruiDropdownKelas(hasilJenjang);

  const hasilKelas = filterKelasAktif === "semua"
    ? hasilJenjang
    : hasilJenjang.filter((item) => normalisasiKelas(item.kelas) === filterKelasAktif);

  perbaruiDropdownMapel(hasilKelas);

  const hasilMapel = filterMapelAktif === "semua"
    ? hasilKelas
    : hasilKelas.filter((item) => ekstrakInfoMapelBab(item).mapelKey === filterMapelAktif);

  perbaruiDropdownBab(hasilMapel);

  const hasilBab = filterBabAktif === "semua"
    ? hasilMapel
    : hasilMapel.filter((item) => bersihkanTeks(item.id) === filterBabAktif);

  const daftarKata = kataKunciCari ? kataKunciCari.toLowerCase().split(" ").filter(Boolean) : [];
  const hasil = daftarKata.length === 0
    ? hasilBab
    : hasilBab.filter((item) => {
        const infoTipe = labelTipe(item.tipe);
        const infoMapel = ekstrakInfoMapelBab(item);
        const teksGabungan = bersihkanTeks(
          `${item.judul} ${infoMapel.mapel} ${infoMapel.labelBab} ${item.deskripsi} ${item.jenjang} ${item.kelas} ${item.tipe} ${infoTipe.teks}`
        ).toLowerCase();
        return daftarKata.every((kata) => teksGabungan.includes(kata));
      });

  const adaFilterTambahan =
    filterKelasAktif !== "semua" ||
    filterMapelAktif !== "semua" ||
    filterBabAktif !== "semua" ||
    daftarKata.length > 0;

  if (btnResetFilter) {
    btnResetFilter.classList.toggle("tersembunyi", !adaFilterTambahan);
  }

  if (infoJumlahLatihan) {
    if (hasilJenjang.length === 0) {
      infoJumlahLatihan.textContent = "";
    } else if (adaFilterTambahan) {
      infoJumlahLatihan.textContent = `Menampilkan ${hasil.length} dari ${hasilJenjang.length} latihan soal`;
    } else {
      infoJumlahLatihan.textContent = `Menampilkan ${hasil.length} latihan soal`;
    }
  }

  daftarLatihanEl.innerHTML = "";

  if (hasil.length === 0) {
    const pesan = document.createElement("p");
    pesan.className = "pesan-info";
    pesan.textContent = adaFilterTambahan
      ? "Tidak ditemukan latihan soal yang cocok dengan pilihan filter atau kata kunci Anda."
      : "Belum ada latihan soal untuk jenjang ini.";
    daftarLatihanEl.appendChild(pesan);
    return;
  }

  hasil.forEach((item) => {
    const kartu = document.createElement("article");
    kartu.className = "kartu-latihan";

    const tipeNormal = bersihkanTeks(item.tipe).toLowerCase();
    const infoTipe = labelTipe(tipeNormal);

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

    const tautanBersih = String(item.tautan ?? "").trim();

    if (tipeNormal === "kuis") {
      const tombol = document.createElement("button");
      tombol.className = "btn-aksi";
      tombol.textContent = infoTipe.tombol;
      tombol.addEventListener("click", () => bukaFormIdentitas(item.id, item.judul));
      kartu.appendChild(tombol);
    } else if (/^https?:\/\//i.test(tautanBersih)) {
      const tautan = document.createElement("a");
      tautan.className = infoTipe.kelasTombol ? `btn-aksi ${infoTipe.kelasTombol}` : "btn-aksi";
      tautan.href = tautanBersih;
      tautan.target = "_blank";
      tautan.rel = "noopener noreferrer";
      tautan.textContent = infoTipe.tombol;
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

function isiOpsiNama(selectNama, kodeKelas, namaSebelumnya = "") {
  selectNama.innerHTML = "";
  const optDefault = document.createElement("option");
  optDefault.value = "";

  if (statusDaftarSiswa === "memuat") {
    optDefault.textContent = "Memuat daftar siswa...";
    selectNama.appendChild(optDefault);
    selectNama.disabled = true;
    return;
  }

  if (statusDaftarSiswa === "gagal" || statusDaftarSiswa === "kosong") {
    optDefault.textContent = "Daftar siswa belum tersedia";
    selectNama.appendChild(optDefault);
    selectNama.disabled = true;
    return;
  }

  if (!kodeKelas || !kelasDalamRentang(kodeKelas, rentangKelasAktif)) {
    optDefault.textContent = "-- Pilih Kelas Terlebih Dahulu --";
    selectNama.appendChild(optDefault);
    selectNama.disabled = true;
    return;
  }

  const daftarNama = siswaPerKelas[kodeKelas] || [];
  if (daftarNama.length === 0) {
    optDefault.textContent = `Belum ada data siswa di Kelas ${kodeKelas}`;
    selectNama.appendChild(optDefault);
    selectNama.disabled = true;
    return;
  }

  optDefault.textContent = "-- Pilih Nama Siswa --";
  selectNama.appendChild(optDefault);
  daftarNama.forEach((nama) => {
    const opt = document.createElement("option");
    opt.value = nama;
    opt.textContent = nama;
    selectNama.appendChild(opt);
  });
  selectNama.disabled = false;

  if (namaSebelumnya) {
    const cocokNama = daftarNama.find(
      (n) => n.toLowerCase() === bersihkanTeks(namaSebelumnya).toLowerCase()
    );
    if (cocokNama) {
      selectNama.value = cocokNama;
    }
  }
}

function perbaruiStatusTombolMulai(selectKelas, selectNama, btnMulai) {
  btnMulai.disabled = statusDaftarSiswa !== "siap" || !selectKelas.value || !selectNama.value;
}

function isiDropdownKelasDanNama(selectKelas, selectNama, infoEl, btnMuatUlang, btnMulai, izinkanPulih) {
  const kelasSebelumnyaRaw = izinkanPulih ? kelasKodeSiswa : selectKelas.value;
  const kelasSebelumnya = kelasDalamRentang(kelasSebelumnyaRaw, rentangKelasAktif) ? kelasSebelumnyaRaw : "";
  const namaSebelumnya = izinkanPulih ? namaSiswa : selectNama.value;

  selectKelas.innerHTML = "";
  const optKelasDefault = document.createElement("option");
  optKelasDefault.value = "";
  optKelasDefault.textContent = statusDaftarSiswa === "memuat"
    ? "Memuat daftar kelas..."
    : isSiswa
      ? `-- Pilih Kelas ${rentangKelasAktif.label} (${rentangKelasAktif.min} - ${rentangKelasAktif.max}) --`
      : "-- Pilih Kelas (1 - 12) --";
  selectKelas.appendChild(optKelasDefault);

  for (let k = rentangKelasAktif.min; k <= rentangKelasAktif.max; k++) {
    const kode = String(k);
    const opt = document.createElement("option");
    opt.value = kode;
    const jumlah = (siswaPerKelas[kode] || []).length;
    opt.textContent = statusDaftarSiswa === "siap" ? `Kelas ${kode} (${jumlah} siswa)` : `Kelas ${kode}`;
    selectKelas.appendChild(opt);
  }

  selectKelas.disabled = statusDaftarSiswa !== "siap";
  if (statusDaftarSiswa === "siap" && kelasSebelumnya) {
    selectKelas.value = kelasSebelumnya;
  }

  isiOpsiNama(selectNama, selectKelas.value, namaSebelumnya);

  if (pesanDaftarSiswa) {
    infoEl.textContent = pesanDaftarSiswa;
    infoEl.classList.remove("tersembunyi");
    infoEl.classList.toggle("gagal", statusDaftarSiswa === "gagal" || statusDaftarSiswa === "kosong");
  } else {
    infoEl.textContent = "";
    infoEl.classList.add("tersembunyi");
    infoEl.classList.remove("gagal");
  }

  btnMuatUlang.classList.toggle("tersembunyi", statusDaftarSiswa !== "gagal" && statusDaftarSiswa !== "kosong");
  perbaruiStatusTombolMulai(selectKelas, selectNama, btnMulai);
}

function perbaruiDropdownJikaTerbuka() {
  if (modalKuis.classList.contains("tersembunyi")) return;
  const selectKelas = document.getElementById("select-kelas-siswa");
  const selectNama = document.getElementById("select-nama-siswa");
  const infoEl = document.getElementById("info-daftar-siswa");
  const btnMuatUlang = document.getElementById("btn-muat-ulang-siswa");
  const btnMulai = document.getElementById("btn-mulai-kuis");
  if (!selectKelas || !selectNama || !infoEl || !btnMuatUlang || !btnMulai) return;
  isiDropdownKelasDanNama(selectKelas, selectNama, infoEl, btnMuatUlang, btnMulai, false);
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

  const labelKelas = document.createElement("label");
  labelKelas.setAttribute("for", "select-kelas-siswa");
  labelKelas.textContent = "Kelas";

  const selectKelas = document.createElement("select");
  selectKelas.id = "select-kelas-siswa";
  selectKelas.required = true;

  const labelNama = document.createElement("label");
  labelNama.setAttribute("for", "select-nama-siswa");
  labelNama.textContent = "Nama Lengkap Siswa";

  const selectNama = document.createElement("select");
  selectNama.id = "select-nama-siswa";
  selectNama.required = true;
  selectNama.disabled = true;

  const infoEl = document.createElement("p");
  infoEl.id = "info-daftar-siswa";
  infoEl.className = "info-daftar-siswa tersembunyi";

  const btnMuatUlang = document.createElement("button");
  btnMuatUlang.type = "button";
  btnMuatUlang.id = "btn-muat-ulang-siswa";
  btnMuatUlang.className = "btn-muat-ulang-siswa tersembunyi";
  btnMuatUlang.textContent = "Muat Ulang Daftar Siswa";
  btnMuatUlang.addEventListener("click", () => muatDaftarSiswa());

  const btnMulai = document.createElement("button");
  btnMulai.type = "submit";
  btnMulai.id = "btn-mulai-kuis";
  btnMulai.className = "btn-aksi btn-lanjut";
  btnMulai.textContent = "Mulai Mengerjakan";
  btnMulai.disabled = true;

  selectKelas.addEventListener("change", () => {
    isiOpsiNama(selectNama, selectKelas.value, "");
    perbaruiStatusTombolMulai(selectKelas, selectNama, btnMulai);
  });

  selectNama.addEventListener("change", () => {
    perbaruiStatusTombolMulai(selectKelas, selectNama, btnMulai);
  });

  form.append(labelKelas, selectKelas, labelNama, selectNama, infoEl, btnMuatUlang, btnMulai);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const kodeKelas = selectKelas.value;
    const namaDipilih = selectNama.value;
    if (!kodeKelas || !namaDipilih) return;
    if (!kelasDalamRentang(kodeKelas, rentangKelasAktif)) return;
    kelasKodeSiswa = kodeKelas;
    kelasSiswa = `Kelas ${kodeKelas}`;
    namaSiswa = namaDipilih;
    mulaiKuis(soalList);
  });

  kuisKonten.appendChild(form);
  isiDropdownKelasDanNama(selectKelas, selectNama, infoEl, btnMuatUlang, btnMulai, true);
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
    if (isSiswa) {
      terapkanAksesFilterJenjang();
      renderLatihan(jenjangSiswa);
      return;
    }
    filterButtons.forEach((b) => b.classList.remove("aktif"));
    btn.classList.add("aktif");
    renderLatihan(btn.dataset.jenjang);
  });
});

if (selectFilterKelas) {
  selectFilterKelas.addEventListener("change", () => {
    filterKelasAktif = selectFilterKelas.value || "semua";
    renderLatihan(filterAktif);
  });
}

if (selectFilterMapel) {
  selectFilterMapel.addEventListener("change", () => {
    filterMapelAktif = selectFilterMapel.value || "semua";
    filterBabAktif = "semua";
    renderLatihan(filterAktif);
  });
}

if (selectFilterBab) {
  selectFilterBab.addEventListener("change", () => {
    filterBabAktif = selectFilterBab.value || "semua";
    renderLatihan(filterAktif);
  });
}

if (inputCariLatihan) {
  inputCariLatihan.addEventListener("input", () => {
    kataKunciCari = bersihkanTeks(inputCariLatihan.value);
    renderLatihan(filterAktif);
  });
}

if (btnResetFilter) {
  btnResetFilter.addEventListener("click", () => {
    filterKelasAktif = "semua";
    filterMapelAktif = "semua";
    filterBabAktif = "semua";
    kataKunciCari = "";
    if (selectFilterKelas) selectFilterKelas.value = "semua";
    if (selectFilterMapel) selectFilterMapel.value = "semua";
    if (selectFilterBab) selectFilterBab.value = "semua";
    if (inputCariLatihan) inputCariLatihan.value = "";
    renderLatihan(filterAktif);
  });
}

btnTutupKuis.addEventListener("click", tutupModal);
modalKuis.addEventListener("click", (event) => {
  if (event.target === modalKuis) tutupModal();
});

if (!aksesValid) {
  window.location.replace("index.html");
} else {
  terapkanAksesFilterJenjang();
  perbaruiDropdownKelas([]);
  perbaruiDropdownMapel([]);
  perbaruiDropdownBab([]);
  muatDataDariSheet();
}
