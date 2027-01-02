/**
 * Modul Ekspor Excel RDM (.xlsx) - Fase 6 (Opsi B Wali Kelas + Sinkronisasi KKTP Manual)
 * LP Maarif NU Silanggaya
 * Membutuhkan ExcelJS 4.x (dimuat otomatis dari CDN bila belum tersedia).
 */
(function () {
  "use strict";

  const EXCELJS_CDN = "https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js";

  const DEFAULT_KKTP_UMUM = 60;
  const DEFAULT_KKTP_PAI = 65;
  const DEFAULT_BOBOT_LM = 70;
  const BARIS_AKHIR_TEMPLATE_RDM = 107;

  const ROMAWI_KELAS = [
    "", "I", "II", "III", "IV", "V", "VI",
    "VII", "VIII", "IX", "X", "XI", "XII"
  ];

  const KODE_MAPEL_PAI = {
    QH: true, AA: true, FIK: true, FIQ: true, SKI: true, BAR: true, PAI: true,
    QUR: true, AQH: true, AQA: true, FQH: true, ARB: true
  };

  const MAPEL_TEMPLATE_JENJANG = {
    MI: [
      { key: "QH", label: "Al-Qur'an Hadis", kelompok: "PAI" },
      { key: "AA", label: "Akidah Akhlak", kelompok: "PAI" },
      { key: "FIK", label: "Fikih", kelompok: "PAI" },
      { key: "SKI", label: "SKI", kelompok: "PAI" },
      { key: "BAR", label: "Bahasa Arab", kelompok: "PAI" },
      { key: "PP", label: "Pendidikan Pancasila", kelompok: "Umum" },
      { key: "BIND", label: "Bahasa Indonesia", kelompok: "Umum" },
      { key: "MTK", label: "Matematika", kelompok: "Umum" },
      { key: "IPAS", label: "IPAS", kelompok: "Umum" },
      { key: "BING", label: "Bahasa Inggris", kelompok: "Umum" },
      { key: "SBP", label: "SBP", kelompok: "Umum" },
      { key: "PJOK", label: "PJOK", kelompok: "Umum" },
      { key: "MUL", label: "Mulok", kelompok: "Umum" }
    ],
    MTs: [
      { key: "QH", label: "Al-Qur'an Hadis", kelompok: "PAI" },
      { key: "AA", label: "Akidah Akhlak", kelompok: "PAI" },
      { key: "FIK", label: "Fikih", kelompok: "PAI" },
      { key: "SKI", label: "SKI", kelompok: "PAI" },
      { key: "BAR", label: "Bahasa Arab", kelompok: "PAI" },
      { key: "PP", label: "Pendidikan Pancasila", kelompok: "Umum" },
      { key: "BIND", label: "Bahasa Indonesia", kelompok: "Umum" },
      { key: "MTK", label: "Matematika", kelompok: "Umum" },
      { key: "IPA", label: "IPA", kelompok: "Umum" },
      { key: "IPS", label: "IPS", kelompok: "Umum" },
      { key: "BING", label: "Bahasa Inggris", kelompok: "Umum" },
      { key: "PJOK", label: "PJOK", kelompok: "Umum" },
      { key: "SBD", label: "Seni Budaya", kelompok: "Umum" },
      { key: "INF", label: "Informatika", kelompok: "Umum" },
      { key: "MUL", label: "Mulok", kelompok: "Umum" }
    ],
    MA: [
      { key: "QH", label: "Al-Qur'an Hadis", kelompok: "PAI" },
      { key: "AA", label: "Akidah Akhlak", kelompok: "PAI" },
      { key: "FIK", label: "Fikih", kelompok: "PAI" },
      { key: "SKI", label: "SKI", kelompok: "PAI" },
      { key: "BAR", label: "Bahasa Arab", kelompok: "PAI" },
      { key: "PP", label: "Pendidikan Pancasila", kelompok: "Umum" },
      { key: "BIND", label: "Bahasa Indonesia", kelompok: "Umum" },
      { key: "MTK", label: "Matematika", kelompok: "Umum" },
      { key: "MTKL", label: "Matematika Tingkat Lanjut", kelompok: "Umum" },
      { key: "BING", label: "Bahasa Inggris", kelompok: "Umum" },
      { key: "BINGL", label: "Bahasa Inggris Tingkat Lanjut", kelompok: "Umum" },
      { key: "PJOK", label: "PJOK", kelompok: "Umum" },
      { key: "SBD", label: "Seni Budaya", kelompok: "Umum" },
      { key: "SEJ", label: "Sejarah", kelompok: "Umum" },
      { key: "INF", label: "Informatika", kelompok: "Umum" },
      { key: "KKA", label: "Koding dan Kecerdasan Artifisial", kelompok: "Umum" },
      { key: "ANT", label: "Antropologi", kelompok: "Umum" },
      { key: "EKO", label: "Ekonomi", kelompok: "Umum" },
      { key: "GEO", label: "Geografi", kelompok: "Umum" },
      { key: "SOS", label: "Sosiologi", kelompok: "Umum" },
      { key: "MUL", label: "Mulok", kelompok: "Umum" }
    ]
  };

  let kktpUmumDiubah = false;
  let kktpPaiDiubah = false;
  let konteksModalTerakhir = "";
  let petaMateriSumatif = {};

  function colToLetter_(col) {
    let n = col;
    let out = "";
    while (n > 0) {
      const rem = (n - 1) % 26;
      out = String.fromCharCode(65 + rem) + out;
      n = Math.floor((n - 1) / 26);
    }
    return out;
  }

  function normKelas_(val) {
    if (typeof normalisasiKelasUi_ === "function") {
      return normalisasiKelasUi_(val);
    }
    return String(val || "").replace(/^kelas\s*/i, "").trim().toUpperCase();
  }

  function formatKelasRdm_(kelas) {
    const raw = String(kelas || "").trim();
    if (!raw) return "-";
    if (/^([IVX]+)\s*\.?\s*(\d+[A-Z]?)$/i.test(raw)) {
      return raw.replace(/\s+/g, "").toUpperCase();
    }
    const stripped = raw.replace(/^kelas\s*/i, "").trim();
    const m = stripped.match(/^(\d+)\s*([A-Z]?)$/i);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n >= 1 && n <= 12) {
        return ROMAWI_KELAS[n] + "." + n + (m[2] ? m[2].toUpperCase() : "");
      }
    }
    return raw;
  }

  function angkaAtauNull_(val) {
    if (val === null || val === undefined || val === "") return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  }

  function bacaAngkaKktp_(id, fallback) {
    const el = document.getElementById(id);
    if (!el || String(el.value).trim() === "") return fallback;
    const n = Number(el.value);
    return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : fallback;
  }

  function validasiInputKktp_(id, label, wajibIsi) {
    const el = document.getElementById(id);
    if (!el) return;
    const raw = String(el.value || "").trim();
    if (!raw) {
      if (wajibIsi) {
        throw new Error(label + " belum diisi. Masukkan angka bulat 0 sampai 100 atau klik Reset ke bawaan.");
      }
      return;
    }
    const n = Number(raw);
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0 || n > 100) {
      throw new Error(label + " harus berupa angka bulat antara 0 sampai 100.");
    }
  }

  function apakahTeksPai_(teks) {
    const t = String(teks || "")
      .toLowerCase()
      .replace(/['’`\-_]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!t) return false;
    if (/\bpai\b/.test(t)) return true;
    return /(al\s*qur|quran|hadis|hadits|akidah|aqidah|akhlak|fikih|fiqih|sejarah kebudayaan|\bski\b|bahasa arab|b\.?\s*arab|arabic|tafsir|ulumul|ilmu hadis|ilmu kalam|ushul fikih)/.test(t);
  }

  function deteksiKelompokMapel_(item) {
    if (!item) return "Umum";
    const kat = String(item.kelompok || item.kategori || "").trim().toUpperCase();
    if (kat === "PAI") return "PAI";
    if (kat === "UMUM") return "Umum";

    const keyClean = String(item.key || "")
      .replace(/^__tpl__/i, "")
      .replace(/^mapel_/i, "")
      .trim()
      .toUpperCase();
    if (KODE_MAPEL_PAI[keyClean]) return "PAI";

    const tokenAwal = keyClean.split(/[\s\-_:\/]+/)[0];
    if (KODE_MAPEL_PAI[tokenAwal]) return "PAI";

    if (apakahTeksPai_(item.label) || apakahTeksPai_(item.key) || apakahTeksPai_(item.mapel_baku)) {
      return "PAI";
    }
    return "Umum";
  }

  function kelompokMapelAktifUi_() {
    const el = document.getElementById("matriksMapel");
    if (!el || !el.value) return "Umum";
    const teks = el.selectedOptions && el.selectedOptions[0]
      ? el.selectedOptions[0].textContent
      : "";
    return deteksiKelompokMapel_({ key: el.value, label: teks });
  }

  function kunciKonteksAktif_() {
    const elMapel = document.getElementById("matriksMapel");
    const mode = (dataMatriksAktif && dataMatriksAktif.mode) || "mapel";
    const kelas = normKelas_(dataMatriksAktif && dataMatriksAktif.kelas);
    const mapel = elMapel ? String(elMapel.value || "") : "";
    const ta = String((dataMatriksAktif && dataMatriksAktif.ta) || "");
    return [mode, kelas, mapel, ta].join("|");
  }

  function bersihkanNisn_(val) {
    const s = String(val || "").trim();
    return s === "-" ? "" : s;
  }

  function teksSelExcel_(val) {
    if (val === null || val === undefined) return "";
    if (typeof val === "object") {
      if (Array.isArray(val.richText)) {
        return val.richText.map(function (p) { return p.text || ""; }).join("");
      }
      if (val.result !== undefined && val.result !== null) return String(val.result);
      if (val.text !== undefined && val.text !== null) return String(val.text);
      return "";
    }
    return String(val);
  }

  function normalisasiNisnCocok_(val) {
    const s = teksSelExcel_(val).trim().replace(/\.0$/, "");
    if (!s || s === "-") return "";
    return s;
  }

  function normalisasiNisnTanpaNol_(val) {
    const s = normalisasiNisnCocok_(val).replace(/\D/g, "");
    return s ? s.replace(/^0+/, "") : "";
  }

  function normalisasiNamaCocok_(val) {
    return teksSelExcel_(val)
      .toUpperCase()
      .replace(/[.,'`’\-_]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function normalisasiGender_(val) {
    const s = String(val || "").trim().toUpperCase();
    if (!s || s === "-") return "";
    if (s === "L" || s.startsWith("LAKI") || s === "M" || s === "MALE" || s === "PRIA") return "L";
    if (s === "P" || s.startsWith("PEREMPUAN") || s === "F" || s === "FEMALE" || s === "WANITA") return "P";
    return s.slice(0, 1);
  }

  function ambilGenderSiswa_(s) {
    if (!s) return "";
    return normalisasiGender_(s.lp || s.jk || s.jenis_kelamin || s.gender || "");
  }

  function isKolomLatihan_(k) {
    if (!k) return false;
    const grp = String(k.kelompok_slm || "").trim().toUpperCase();
    const kat = String(k.kategori_rdm || "").trim().toUpperCase();
    return grp === "LATIHAN" || grp === "FORMATIF" || kat === "LATIHAN" || kat === "FORMATIF";
  }

  function isKolomSas_(k) {
    if (!k) return false;
    const grp = String(k.kelompok_slm || "").trim().toUpperCase();
    const kat = String(k.kategori_rdm || "").trim().toUpperCase();
    const lbl = String(k.label || "").toUpperCase();
    if (grp === "SAS" || grp === "PAS" || grp === "SAT" || grp === "UAS") return true;
    return kat === "SAS" || kat === "PAS" || kat === "SAT" || kat === "UAS" ||
      kat.indexOf("AKHIR_SEMESTER") !== -1 || /\b(SAS|PAS|SAT|UAS)\b/.test(lbl);
  }

  function isPaketRdmPerMapel_(paket) {
    return paket === "rdm_sumatif_saja" || paket === "rdm_sas_saja" || paket === "rdm_lm_sas";
  }

  function ekstrakLabelSlm_(k) {
    const grp = String((k && k.kelompok_slm) || "").trim().toUpperCase();
    const m = grp.match(/^SLM\s*(\d+)$/i);
    return m ? ("SLM " + parseInt(m[1], 10)) : "";
  }

  function bersihkanNamaFile_(teks) {
    return String(teks || "rekap-rdm")
      .replace(/[\\/:*?"<>|]+/g, "-")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase();
  }

  function bersihkanNamaFileRdm_(teks) {
    return String(teks || "Nilai-RDM")
      .replace(/[\\/:*?"<>|]+/g, "-")
      .replace(/\s+/g, " ")
      .trim();
  }

  function deteksiJenjangDariKelas_(kelas) {
    const n = parseInt(normKelas_(kelas), 10);
    if (!Number.isFinite(n)) return "MTs";
    if (n <= 6) return "MI";
    if (n <= 9) return "MTs";
    return "MA";
  }

  function mapelLabelDariUi_() {
    const el = document.getElementById("matriksMapel");
    if (!el || !el.value) return "Semua Mapel";
    const teks = el.selectedOptions && el.selectedOptions[0]
      ? el.selectedOptions[0].textContent
      : el.value;
    const bagian = String(teks).split(/\s+[—–]\s+/);
    return (bagian.length > 1 ? bagian[1] : bagian[0]).trim();
  }

  function labelAturanSkor_(aturan) {
    const raw = String(aturan || "").trim();
    const kunci = raw.toUpperCase();
    const peta = {
      TERTINGGI: "Nilai Tertinggi",
      PERTAMA: "Percobaan Pertama",
      PERCOBAAN_1: "Percobaan Pertama",
      TERAKHIR: "Percobaan Terakhir",
      REMEDIAL_KKTP: "Remedial Maksimal KKTP"
    };
    return peta[kunci] || raw || "Nilai Tertinggi";
  }

  function hitungKktpUntukKolom_(kolom, opsi) {
    const kelompok = kolom && kolom.kelompok ? kolom.kelompok : deteksiKelompokMapel_(kolom);
    const adaOverride = kelompok === "PAI" ? opsi.overridePai : opsi.overrideUmum;
    const kktpInput = kelompok === "PAI" ? opsi.kktpPai : opsi.kktpUmum;
    if (adaOverride) return kktpInput;
    const rawServer = (kolom && kolom.kktpServer !== undefined) ? kolom.kktpServer : (kolom ? kolom.kktp : null);
    const kktpServer = angkaAtauNull_(rawServer);
    return kktpServer !== null ? Math.round(kktpServer) : kktpInput;
  }

  function pilihModusAngka_(arr, fallback) {
    if (!arr.length) return { nilai: fallback, sumber: "Default", beragam: false };
    const hit = {};
    let topVal = arr[0];
    let topCnt = 0;
    arr.forEach(function (v) {
      hit[v] = (hit[v] || 0) + 1;
      if (hit[v] > topCnt) {
        topCnt = hit[v];
        topVal = v;
      }
    });
    return {
      nilai: topVal,
      sumber: "Server",
      beragam: Object.keys(hit).length > 1
    };
  }

  function ambilKktpServerPerKelompok_(semester, kecualiLatihan) {
    const sumber = Array.isArray(dataMatriksAktif && dataMatriksAktif.kolom) ? dataMatriksAktif.kolom : [];
    const isWali = !!(dataMatriksAktif && dataMatriksAktif.mode === "wali");
    const elMapel = document.getElementById("matriksMapel");
    const adaFilterMapel = !!(elMapel && elMapel.value);
    const kelompokAktifMapel = kelompokMapelAktifUi_();

    const daftarUmum = [];
    const daftarPai = [];

    const kumpulkan = function (pakaiFilter) {
      sumber.forEach(function (c) {
        const kol = {
          key: c.key,
          label: c.label || c.key,
          kategori_rdm: String(c.kategori_rdm || "").toUpperCase(),
          semester: String(c.semester || "").trim(),
          kelompok_slm: String(c.kelompok_slm || "").trim(),
          mapel_baku: String(c.mapel_baku || "").trim()
        };
        if (pakaiFilter) {
          if (kecualiLatihan && isKolomLatihan_(kol)) return;
          if (semester && semester !== "SEMUA" && kol.semester && kol.semester.toLowerCase() !== semester.toLowerCase()) return;
        }
        const kktpVal = angkaAtauNull_(c.kktp);
        if (kktpVal === null) return;
        const grp = isWali
          ? deteksiKelompokMapel_(kol)
          : (adaFilterMapel ? kelompokAktifMapel : deteksiKelompokMapel_(kol));
        const bulat = Math.max(0, Math.min(100, Math.round(kktpVal)));
        if (grp === "PAI") daftarPai.push(bulat);
        else daftarUmum.push(bulat);
      });
    };

    kumpulkan(true);
    if (daftarUmum.length === 0 && daftarPai.length === 0) {
      kumpulkan(false);
    }

    return {
      Umum: pilihModusAngka_(daftarUmum, DEFAULT_KKTP_UMUM),
      PAI: pilihModusAngka_(daftarPai, DEFAULT_KKTP_PAI)
    };
  }

  function resolveKktpOpsiSumatif_(opsiItem, opsi) {
    const sumberKolom = opsiItem && Array.isArray(opsiItem.sumberKolom) ? opsiItem.sumberKolom : [];
    const kelompok = (!opsi.isWali && opsi.adaFilterMapel)
      ? opsi.kelompokAktif
      : ((opsiItem && opsiItem.kelompok) || (sumberKolom[0] && sumberKolom[0].kelompok) || "Umum");
    const adaOverride = kelompok === "PAI" ? opsi.overridePai : opsi.overrideUmum;
    const kktpInput = kelompok === "PAI" ? opsi.kktpPai : opsi.kktpUmum;

    if (adaOverride) {
      return { nilai: kktpInput, sumber: "Manual", kelompok: kelompok, beragam: false };
    }

    const daftarServer = [];
    sumberKolom.forEach(function (k) {
      const n = angkaAtauNull_(k.kktpServer !== undefined ? k.kktpServer : k.kktp);
      if (n !== null) daftarServer.push(Math.max(0, Math.min(100, Math.round(n))));
    });
    if (daftarServer.length > 0) {
      const info = pilihModusAngka_(daftarServer, kktpInput);
      return { nilai: info.nilai, sumber: "Server", kelompok: kelompok, beragam: info.beragam };
    }

    return { nilai: kktpInput, sumber: "Default", kelompok: kelompok, beragam: false };
  }

  function sinkronkanInputKktp_(paksaReset) {
    const elUmum = document.getElementById("rdmExKktpUmum");
    const elPai = document.getElementById("rdmExKktpPai");
    if (!elUmum || !elPai || !dataMatriksAktif) return;

    if (paksaReset) {
      kktpUmumDiubah = false;
      kktpPaiDiubah = false;
    }

    const semEl = document.getElementById("rdmExSemester");
    const kecualiLatEl = document.getElementById("rdmExKecualiLatihan");
    const paketEl = document.getElementById("rdmExPaket");
    const selLmEl = document.getElementById("rdmExLmPilih");

    const semester = semEl ? semEl.value : "SEMUA";
    const kecualiLatihan = kecualiLatEl ? kecualiLatEl.checked : true;
    const infoServer = ambilKktpServerPerKelompok_(semester, kecualiLatihan);

    let nilaiUmum = infoServer.Umum.nilai;
    let nilaiPai = infoServer.PAI.nilai;

    // Bila sedang di Mode Mapel dan memilih 1 kuis atau SLM, sesuaikan input aktif ke KKTP server item tersebut
    const isWali = dataMatriksAktif.mode === "wali";
    const paket = paketEl ? paketEl.value : "rdm_sumatif_saja";
    const pilihVal = selLmEl ? selLmEl.value : "";
    if (!isWali && paket === "rdm_sumatif_saja" && pilihVal && pilihVal !== "PILIH_DULU" && pilihVal !== "SEMUA") {
      const opsiSementara = bacaOpsiUi_(false);
      const kolomSementara = siapkanKolomFinal_(opsiSementara);
      const kolomLm = kolomSementara.filter(function (k) { return !isKolomSas_(k); });
      const paketSumatif = bangunOpsiSumatif_(kolomLm, opsiSementara);
      const itemTerpilih = paketSumatif.semua.find(function (x) { return x.value === pilihVal; });
      if (itemTerpilih) {
        const refKol = itemTerpilih.sumberKolom || [];
        const daftarSrv = [];
        refKol.forEach(function (k) {
          const n = angkaAtauNull_(k.kktpServer);
          if (n !== null) daftarSrv.push(Math.max(0, Math.min(100, Math.round(n))));
        });
        if (daftarSrv.length > 0) {
          const grp = opsiSementara.adaFilterMapel ? opsiSementara.kelompokAktif : itemTerpilih.kelompok;
          const hasilSrv = pilihModusAngka_(daftarSrv, grp === "PAI" ? nilaiPai : nilaiUmum).nilai;
          if (grp === "PAI") nilaiPai = hasilSrv;
          else nilaiUmum = hasilSrv;
        }
      }
    }

    if (paksaReset || !kktpUmumDiubah) {
      elUmum.value = String(nilaiUmum);
    }
    if (paksaReset || !kktpPaiDiubah) {
      elPai.value = String(nilaiPai);
    }
  }

  function perbaruiTagKktp_(idTag, isManual, sumberServer) {
    const el = document.getElementById(idTag);
    if (!el) return;
    if (isManual) {
      el.textContent = "Manual";
      el.className = "rdm-ex-tag manual";
    } else if (sumberServer === "Server") {
      el.textContent = "Server";
      el.className = "rdm-ex-tag server";
    } else {
      el.textContent = "Default";
      el.className = "rdm-ex-tag default";
    }
  }

  function fokusKeFilterMapel_() {
    const overlay = document.getElementById("rdmExOverlay");
    if (overlay) overlay.classList.remove("aktif");

    const elMapel = document.getElementById("matriksMapel");
    if (!elMapel) {
      if (typeof tampilkanNotifPanel_ === "function") {
        tampilkanNotifPanel_("Pilih satu mata pelajaran pada filter Mapel lalu klik Muat Matriks.", false);
      }
      return;
    }

    elMapel.scrollIntoView({ behavior: "smooth", block: "center" });
    const outlineLama = elMapel.style.outline;
    const shadowLama = elMapel.style.boxShadow;
    elMapel.style.outline = "3px solid #d97706";
    elMapel.style.boxShadow = "0 0 0 5px rgba(217, 119, 6, 0.24)";
    try { elMapel.focus({ preventScroll: true }); } catch (err) { elMapel.focus(); }
    setTimeout(function () {
      elMapel.style.outline = outlineLama;
      elMapel.style.boxShadow = shadowLama;
    }, 2600);

    if (typeof tampilkanNotifPanel_ === "function") {
      tampilkanNotifPanel_("Pilih satu mata pelajaran pada dropdown Mapel, klik Muat Matriks, lalu buka kembali Ekspor Excel RDM.", false);
    }
  }

  function rumusJmlDiBawahKktp_(kolomList, colStart, rowNum, rowKktp) {
    if (!kolomList.length) return "0";
    return kolomList.map(function (_, kIdx) {
      const colL = colToLetter_(colStart + kIdx);
      return "IF(AND(ISNUMBER(" + colL + rowNum + ")," + colL + rowNum + "<$" + colL + "$" + rowKktp + "),1,0)";
    }).join("+");
  }

  function ambilNilaiSasSiswa_(s, kolomSas) {
    if (!kolomSas || kolomSas.length === 0) return null;
    const vals = [];
    kolomSas.forEach(function (k) {
      if (k.kosong) return;
      const v = angkaAtauNull_(s.nilai ? s.nilai[k.key] : null);
      if (v !== null) vals.push(v);
    });
    if (vals.length === 0) return null;
    if (vals.length === 1) return Math.round(vals[0]);
    const sum = vals.reduce(function (a, b) { return a + b; }, 0);
    return Math.round(sum / vals.length);
  }

  function gabungMateriUnik_(daftarKolom) {
    const ada = {};
    const hasil = [];
    daftarKolom.forEach(function (k) {
      const teks = String(k.materi_rdm || (k.kosong ? "" : k.label) || "").trim();
      if (!teks) return;
      const norm = teks.toLowerCase();
      if (!ada[norm]) {
        ada[norm] = true;
        hasil.push(teks);
      }
    });
    return hasil.join("; ");
  }

  function bangunOpsiSumatif_(kolomLm, opsi) {
    const grupMap = {};
    const daftarGrup = [];
    const daftarIndividu = [];

    kolomLm.forEach(function (k) {
      const slmLbl = ekstrakLabelSlm_(k);
      if (slmLbl) {
        if (!grupMap[slmLbl]) {
          grupMap[slmLbl] = {
            value: "SLM:" + slmLbl,
            nomor: parseInt(slmLbl.replace(/\D+/g, ""), 10) || 999,
            namaPendek: slmLbl,
            sumberKolom: [],
            isGrupSlm: true
          };
          daftarGrup.push(grupMap[slmLbl]);
        }
        grupMap[slmLbl].sumberKolom.push(k);
      }
      const itemInd = {
        value: "KEY:" + k.key,
        namaPendek: k.label || k.key,
        label: k.label || k.key,
        materi_rdm: String(k.materi_rdm || (k.kosong ? "" : k.label) || "").trim(),
        kelompok: k.kelompok,
        sumberKolom: [k],
        isGrupSlm: false
      };
      if (opsi) {
        const res = resolveKktpOpsiSumatif_(itemInd, opsi);
        itemInd.kktp = res.nilai;
        itemInd.sumberKktp = res.sumber;
      } else {
        itemInd.kktp = k.kktp;
      }
      daftarIndividu.push(itemInd);
    });

    daftarGrup.sort(function (a, b) { return a.nomor - b.nomor; });
    daftarGrup.forEach(function (g) {
      const kFirst = g.sumberKolom[0];
      g.label = g.namaPendek + (g.sumberKolom.length > 1
        ? " (rata-rata " + g.sumberKolom.length + " kuis)"
        : " (" + (kFirst.label || kFirst.key) + ")");
      g.materi_rdm = gabungMateriUnik_(g.sumberKolom);
      g.kelompok = kFirst.kelompok;
      if (opsi) {
        const res = resolveKktpOpsiSumatif_(g, opsi);
        g.kktp = res.nilai;
        g.sumberKktp = res.sumber;
        g.kktpBeragam = res.beragam;
      } else {
        g.kktp = kFirst.kktp;
      }
    });

    return {
      grup: daftarGrup,
      individu: daftarIndividu,
      semua: daftarGrup.concat(daftarIndividu)
    };
  }

  function hitungNilaiOpsiSumatif_(s, opsiItem) {
    if (!s || !opsiItem || !Array.isArray(opsiItem.sumberKolom)) return null;
    const vals = [];
    opsiItem.sumberKolom.forEach(function (k) {
      if (k.kosong) return;
      const raw = angkaAtauNull_(s.nilai ? s.nilai[k.key] : null);
      if (raw !== null) vals.push(raw);
    });
    if (vals.length === 0) return null;
    if (vals.length === 1) return Math.round(vals[0]);
    const sum = vals.reduce(function (a, b) { return a + b; }, 0);
    return Math.round(sum / vals.length);
  }

  function isTemplateSas_(ws) {
    const namaSheet = String(ws.name || "").trim().toUpperCase();
    const judul = teksSelExcel_(ws.getCell(1, 1).value).toUpperCase();
    const labelA5 = teksSelExcel_(ws.getCell(5, 1).value).trim().toUpperCase();
    if (namaSheet === "PAS" || namaSheet === "SAS" || namaSheet === "SAT") return true;
    if (judul.indexOf("NILAI SAS") !== -1 || judul.indexOf("NILAI PAS") !== -1 || judul.indexOf("NILAI SAT") !== -1) return true;
    if (labelA5 === "KKTP" || judul.indexOf("NILAI SUMATIF") !== -1) return false;
    return ws.getRow(3).hidden === true && ws.getRow(4).hidden === true;
  }

  function muatExcelJS_() {
    if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
    return new Promise(function (resolve, reject) {
      const ada = document.querySelector('script[data-exceljs-loader="1"]');
      if (ada) {
        ada.addEventListener("load", function () {
          if (window.ExcelJS) resolve(window.ExcelJS);
          else reject(new Error("ExcelJS gagal diinisialisasi."));
        });
        ada.addEventListener("error", function () {
          reject(new Error("Gagal memuat ExcelJS dari CDN."));
        });
        return;
      }
      const s = document.createElement("script");
      s.src = EXCELJS_CDN;
      s.setAttribute("data-exceljs-loader", "1");
      s.async = true;
      s.onload = function () {
        if (window.ExcelJS) resolve(window.ExcelJS);
        else reject(new Error("ExcelJS gagal diinisialisasi."));
      };
      s.onerror = function () {
        reject(new Error("Tidak dapat memuat pustaka ExcelJS. Periksa koneksi internet Anda."));
      };
      document.head.appendChild(s);
    });
  }

  function pasangStyleModalEkspor_() {
    if (document.getElementById("style-ekspor-rdm")) return;
    const style = document.createElement("style");
    style.id = "style-ekspor-rdm";
    style.textContent = `
      .rdm-ex-overlay {
        display: none;
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.65);
        z-index: 10050;
        padding: 16px;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
      }
      .rdm-ex-overlay.aktif { display: flex; }
      .rdm-ex-card {
        background: #ffffff;
        color: #0f172a;
        width: 100%;
        max-width: 600px;
        max-height: 92vh;
        overflow-y: auto;
        border-radius: 14px;
        box-shadow: 0 24px 48px rgba(0, 0, 0, 0.28);
      }
      .rdm-ex-head {
        background: #0b6e4f;
        color: #ffffff;
        padding: 14px 18px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        position: sticky;
        top: 0;
        z-index: 2;
      }
      .rdm-ex-head h4 { margin: 0; font-size: 1rem; color: #ffffff; }
      .rdm-ex-close {
        background: transparent;
        border: none;
        color: #ffffff;
        font-size: 24px;
        line-height: 1;
        cursor: pointer;
      }
      .rdm-ex-body { padding: 16px 18px; display: grid; gap: 11px; }
      .rdm-ex-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }
      .rdm-ex-field label {
        display: block;
        font-size: 0.74rem;
        font-weight: 700;
        color: #334155;
        margin-bottom: 4px;
        text-transform: uppercase;
      }
      .rdm-ex-label-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        margin-bottom: 4px;
      }
      .rdm-ex-label-row label { margin-bottom: 0; }
      .rdm-ex-tag {
        display: inline-block;
        padding: 1px 6px;
        border-radius: 999px;
        font-size: 0.66rem;
        font-weight: 700;
        letter-spacing: 0.02em;
        text-transform: uppercase;
      }
      .rdm-ex-tag.manual { background: #fef3c7; color: #92400e; }
      .rdm-ex-tag.server { background: #dcfce7; color: #166534; }
      .rdm-ex-tag.default { background: #e2e8f0; color: #475569; }
      .rdm-ex-kktp-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 0.75rem;
        color: #475569;
        margin-top: -5px;
      }
      .rdm-ex-reset-btn {
        background: transparent;
        border: none;
        padding: 0;
        color: #0b6e4f;
        font-size: 0.75rem;
        font-weight: 700;
        text-decoration: underline;
        cursor: pointer;
        white-space: nowrap;
      }
      .rdm-ex-field.aktif label { color: #0b6e4f; }
      .rdm-ex-input {
        width: 100%;
        box-sizing: border-box;
        padding: 8px 10px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        font-size: 0.87rem;
        color: #0f172a;
        background: #ffffff;
      }
      .rdm-ex-field.aktif .rdm-ex-input {
        border-color: #0b6e4f;
        background: #f0fdf4;
      }
      .rdm-ex-input:focus {
        outline: none;
        border-color: #0b6e4f;
        box-shadow: 0 0 0 3px rgba(11, 110, 79, 0.14);
      }
      .rdm-ex-tpl-box {
        background: #f8fafc;
        border: 1px dashed #64748b;
        border-radius: 9px;
        padding: 10px 12px;
        display: grid;
        gap: 6px;
      }
      .rdm-ex-tpl-hint {
        font-size: 0.77rem;
        color: #475569;
        line-height: 1.4;
      }
      .rdm-ex-info {
        background: #ecfdf5;
        border: 1px solid #a7f3d0;
        color: #065f46;
        border-radius: 9px;
        padding: 9px 11px;
        font-size: 0.82rem;
        line-height: 1.4;
      }
      .rdm-ex-warn {
        display: none;
        background: #fffbeb;
        border: 1px solid #fde68a;
        color: #92400e;
        border-radius: 9px;
        padding: 9px 11px;
        font-size: 0.81rem;
        line-height: 1.4;
        gap: 8px;
      }
      .rdm-ex-shortcut-btn {
        justify-self: start;
        background: #d97706;
        color: #ffffff;
        border: none;
        border-radius: 7px;
        padding: 6px 11px;
        font-size: 0.79rem;
        font-weight: 700;
        cursor: pointer;
      }
      .rdm-ex-shortcut-btn:hover { background: #b45309; }
      .rdm-ex-check {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        font-size: 0.82rem;
        color: #334155;
        cursor: pointer;
      }
      .rdm-ex-err {
        display: none;
        background: #fef2f2;
        border: 1px solid #fecaca;
        color: #991b1b;
        border-radius: 8px;
        padding: 8px 10px;
        font-size: 0.82rem;
      }
      .rdm-ex-foot {
        padding: 12px 18px;
        border-top: 1px solid #e2e8f0;
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        background: #f8fafc;
        position: sticky;
        bottom: 0;
      }
      #rdmExUnduh:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      @media (max-width: 520px) {
        .rdm-ex-grid { grid-template-columns: 1fr; }
      }
    `;
    document.head.appendChild(style);
  }

  function buatModalEkspor_() {
    if (document.getElementById("rdmExOverlay")) return;
    pasangStyleModalEkspor_();

    const wrap = document.createElement("div");
    wrap.id = "rdmExOverlay";
    wrap.className = "rdm-ex-overlay";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.innerHTML =
      '<div class="rdm-ex-card">' +
        '<div class="rdm-ex-head">' +
          '<h4>Ekspor Excel RDM (.xlsx)</h4>' +
          '<button type="button" class="rdm-ex-close" id="rdmExClose" aria-label="Tutup">&times;</button>' +
        '</div>' +
        '<div class="rdm-ex-body">' +
          '<div class="rdm-ex-info" id="rdmExRingkas"></div>' +
          '<div class="rdm-ex-warn" id="rdmExWaliNote">' +
            '<div id="rdmExWaliHintText"></div>' +
            '<button type="button" class="rdm-ex-shortcut-btn" id="rdmExBtnPilihMapel" style="display:none;">Pilih Mapel di Filter Utama</button>' +
          '</div>' +
          '<div class="rdm-ex-field">' +
            '<label for="rdmExMadrasah">Nama Satuan Pendidikan</label>' +
            '<input id="rdmExMadrasah" type="text" class="rdm-ex-input" value="LP Maarif NU Silanggaya" />' +
          '</div>' +
          '<div class="rdm-ex-grid">' +
            '<div class="rdm-ex-field">' +
              '<label for="rdmExPaket">Isi File Excel</label>' +
              '<select id="rdmExPaket" class="rdm-ex-input">' +
                '<option value="rdm_sumatif_saja">Format RDM: Nilai Sumatif (1 File / Sheet 1)</option>' +
                '<option value="rdm_sas_saja">Format RDM: Nilai SAS (Sheet PAS)</option>' +
                '<option value="rdm_lm_sas">Format RDM: Unduh 2 File Terpisah (Sumatif &amp; SAS)</option>' +
                '<option value="wali_leger">Leger Wali Kelas Lintas Mapel (Rekap_Wali_RDM)</option>' +
                '<option value="lengkap">Paket Lengkap (Identitas, Sumatif, SAS, Rekap, Riwayat)</option>' +
                '<option value="matriks_saja">Hanya Sheet Matriks / Leger</option>' +
              '</select>' +
            '</div>' +
            '<div class="rdm-ex-field" id="rdmExSemesterWrap">' +
              '<label for="rdmExSemester">Filter Semester</label>' +
              '<select id="rdmExSemester" class="rdm-ex-input">' +
                '<option value="SEMUA">Semua Semester</option>' +
                '<option value="Ganjil">Ganjil</option>' +
                '<option value="Genap">Genap</option>' +
              '</select>' +
            '</div>' +
          '</div>' +
          '<div class="rdm-ex-field" id="rdmExLmWrap" style="display:none;">' +
            '<label for="rdmExLmPilih">Pilih Kuis atau Kelompok SLM untuk Sumatif</label>' +
            '<select id="rdmExLmPilih" class="rdm-ex-input"></select>' +
          '</div>' +
          '<div class="rdm-ex-field" id="rdmExMateriWrap">' +
            '<label for="rdmExMateri">Materi / Lingkup Materi (Sel B3 Sumatif)</label>' +
            '<input id="rdmExMateri" type="text" class="rdm-ex-input" placeholder="Kosongkan untuk mempertahankan isi template atau pakai materi kuis" />' +
          '</div>' +
          '<div class="rdm-ex-tpl-box" id="rdmExTplWrap">' +
            '<div class="rdm-ex-field">' +
              '<label for="rdmExTplFile">Template Asli RDM (.xlsx) — Direkomendasikan</label>' +
              '<input id="rdmExTplFile" type="file" accept=".xlsx" class="rdm-ex-input" />' +
            '</div>' +
            '<div class="rdm-ex-tpl-hint">Unggah file kosong atau file lama dari RDM agar kolom <b>ID Siswa</b>, <b>NIS</b>, urutan baris, teks <b>Kelas/Mapel</b>, kolom dan baris tersembunyi, serta proteksi sheet tetap asli. Sistem hanya menulis kolom <b>Nilai (F)</b> untuk murid yang memiliki skor, serta <b>KKTP (C5)</b> dan <b>Materi (B3)</b> pada template Sumatif.</div>' +
          '</div>' +
          '<div class="rdm-ex-grid" id="rdmExKktpWrap">' +
            '<div class="rdm-ex-field" id="rdmExFieldUmum">' +
              '<div class="rdm-ex-label-row">' +
                '<label for="rdmExKktpUmum" id="rdmExLblUmum">KKTP Mapel Umum</label>' +
                '<span class="rdm-ex-tag default" id="rdmExTagUmum">Default</span>' +
              '</div>' +
              '<input id="rdmExKktpUmum" type="number" step="1" min="0" max="100" class="rdm-ex-input" value="' + DEFAULT_KKTP_UMUM + '" />' +
            '</div>' +
            '<div class="rdm-ex-field" id="rdmExFieldPai">' +
              '<div class="rdm-ex-label-row">' +
                '<label for="rdmExKktpPai" id="rdmExLblPai">KKTP Mapel PAI</label>' +
                '<span class="rdm-ex-tag default" id="rdmExTagPai">Default</span>' +
              '</div>' +
              '<input id="rdmExKktpPai" type="number" step="1" min="0" max="100" class="rdm-ex-input" value="' + DEFAULT_KKTP_PAI + '" />' +
            '</div>' +
          '</div>' +
          '<div class="rdm-ex-kktp-meta" id="rdmExKktpMetaWrap">' +
            '<span id="rdmExKktpMeta">KKTP dapat diubah manual untuk file Nilai Sumatif dan rekap rapor.</span>' +
            '<button type="button" class="rdm-ex-reset-btn" id="rdmExResetKktp">Reset ke bawaan</button>' +
          '</div>' +
          '<div class="rdm-ex-grid" id="rdmExBobotWrap">' +
            '<div class="rdm-ex-field">' +
              '<label for="rdmExBobotLm">Bobot Sumatif / SLM (%)</label>' +
              '<input id="rdmExBobotLm" type="number" min="0" max="100" class="rdm-ex-input" value="' + DEFAULT_BOBOT_LM + '" />' +
            '</div>' +
            '<div class="rdm-ex-field">' +
              '<label for="rdmExBobotSas">Bobot SAS / PAS (%)</label>' +
              '<input id="rdmExBobotSas" type="number" min="0" max="100" class="rdm-ex-input" value="' + (100 - DEFAULT_BOBOT_LM) + '" />' +
            '</div>' +
          '</div>' +
          '<label class="rdm-ex-check">' +
            '<input id="rdmExKecualiLatihan" type="checkbox" checked />' +
            '<span>Kecualikan kuis berlabel LATIHAN atau FORMATIF dari ekspor RDM dan rekap rapor.</span>' +
          '</label>' +
          '<label class="rdm-ex-check">' +
            '<input id="rdmExTemplateKosong" type="checkbox" checked />' +
            '<span>Sertakan sheet atau kolom kosong otomatis apabila belum ada nilai pada kelas ini.</span>' +
          '</label>' +
          '<div id="rdmExError" class="rdm-ex-err"></div>' +
        '</div>' +
        '<div class="rdm-ex-foot">' +
          '<button type="button" class="rekap-btn-outline" id="rdmExBatal">Batal</button>' +
          '<button type="button" class="rekap-btn-amber" id="rdmExUnduh">Unduh Excel (.xlsx)</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(wrap);

    const tutup = function () { wrap.classList.remove("aktif"); };
    document.getElementById("rdmExClose").addEventListener("click", tutup);
    document.getElementById("rdmExBatal").addEventListener("click", tutup);
    wrap.addEventListener("click", function (ev) {
      if (ev.target === wrap) tutup();
    });

    document.getElementById("rdmExBtnPilihMapel").addEventListener("click", fokusKeFilterMapel_);

    document.getElementById("rdmExPaket").addEventListener("change", function () {
      const tplInput = document.getElementById("rdmExTplFile");
      if (tplInput) tplInput.value = "";
      perbaruiPilihanLm_();
      sinkronkanInputKktp_(false);
      perbaruiInfoMode_();
    });
    document.getElementById("rdmExSemester").addEventListener("change", function () {
      perbaruiPilihanLm_();
      sinkronkanInputKktp_(false);
      perbaruiInfoMode_();
    });
    document.getElementById("rdmExKecualiLatihan").addEventListener("change", function () {
      perbaruiPilihanLm_();
      sinkronkanInputKktp_(false);
      perbaruiInfoMode_();
    });
    document.getElementById("rdmExLmPilih").addEventListener("change", function () {
      perbaruiInputMateriDariPilihan_();
      sinkronkanInputKktp_(false);
      perbaruiInfoMode_();
    });
    document.getElementById("rdmExTplFile").addEventListener("change", function () {
      perbaruiPilihanLm_();
      sinkronkanInputKktp_(false);
      perbaruiInfoMode_();
    });
    document.getElementById("rdmExKktpUmum").addEventListener("input", function () {
      kktpUmumDiubah = true;
      perbaruiPilihanLm_();
      perbaruiInfoMode_();
    });
    document.getElementById("rdmExKktpPai").addEventListener("input", function () {
      kktpPaiDiubah = true;
      perbaruiPilihanLm_();
      perbaruiInfoMode_();
    });
    document.getElementById("rdmExResetKktp").addEventListener("click", function () {
      sinkronkanInputKktp_(true);
      perbaruiPilihanLm_();
      sinkronkanInputKktp_(false);
      perbaruiInfoMode_();
    });

    const elLm = document.getElementById("rdmExBobotLm");
    const elSas = document.getElementById("rdmExBobotSas");
    elLm.addEventListener("input", function () {
      const v = Math.max(0, Math.min(100, Number(elLm.value) || 0));
      elSas.value = String(100 - v);
    });
    elSas.addEventListener("input", function () {
      const v = Math.max(0, Math.min(100, Number(elSas.value) || 0));
      elLm.value = String(100 - v);
    });

    document.getElementById("rdmExUnduh").addEventListener("click", jalankanEksporExcelRdm_);

    window.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && wrap.classList.contains("aktif")) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        tutup();
      }
    }, true);
  }

  function bacaOpsiUi_(pakaiFallbackKosong) {
    const madrasahEl = document.getElementById("rdmExMadrasah");
    const paketEl = document.getElementById("rdmExPaket");
    const semEl = document.getElementById("rdmExSemester");
    const bobotLmEl = document.getElementById("rdmExBobotLm");
    const kecualiLatEl = document.getElementById("rdmExKecualiLatihan");
    const tplKosongEl = document.getElementById("rdmExTemplateKosong");
    const materiEl = document.getElementById("rdmExMateri");
    const pilihLmEl = document.getElementById("rdmExLmPilih");

    const isWali = !!(dataMatriksAktif && dataMatriksAktif.mode === "wali");
    const kktpUmum = bacaAngkaKktp_("rdmExKktpUmum", DEFAULT_KKTP_UMUM);
    const kktpPai = bacaAngkaKktp_("rdmExKktpPai", DEFAULT_KKTP_PAI);
    const bobotLm = Math.max(0, Math.min(100, bobotLmEl ? Number(bobotLmEl.value) || 0 : DEFAULT_BOBOT_LM));
    const elMapel = document.getElementById("matriksMapel");
    const adaFilterMapel = !!(elMapel && elMapel.value);
    const kelompokAktif = adaFilterMapel ? kelompokMapelAktifUi_() : "Umum";
    const kktpAktif = kelompokAktif === "PAI" ? kktpPai : kktpUmum;

    return {
      isWali: isWali,
      madrasah: madrasahEl ? (madrasahEl.value.trim() || "LP Maarif NU Silanggaya") : "LP Maarif NU Silanggaya",
      paket: paketEl ? paketEl.value : "rdm_sumatif_saja",
      semester: semEl ? semEl.value : "SEMUA",
      kktpUmum: kktpUmum,
      kktpPai: kktpPai,
      overrideUmum: kktpUmumDiubah,
      overridePai: kktpPaiDiubah,
      adaFilterMapel: adaFilterMapel,
      kelompokAktif: kelompokAktif,
      kktpAktif: kktpAktif,
      bobotLm: bobotLm,
      bobotSas: 100 - bobotLm,
      kecualiLatihan: kecualiLatEl ? kecualiLatEl.checked : true,
      templateKosong: pakaiFallbackKosong !== undefined
        ? pakaiFallbackKosong
        : (tplKosongEl ? tplKosongEl.checked : true),
      materiKustom: materiEl ? materiEl.value.trim() : "",
      pilihLmVal: pilihLmEl ? pilihLmEl.value : "PILIH_DULU"
    };
  }

  function siapkanKolomFinal_(opsi) {
    const sumber = Array.isArray(dataMatriksAktif.kolom) ? dataMatriksAktif.kolom : [];
    const isWali = opsi.isWali;

    if (sumber.length > 0) {
      const hasil = [];
      sumber.forEach(function (c) {
        const kktpServerRaw = angkaAtauNull_(c.kktp);
        const kolomNorm = {
          key: c.key,
          label: c.label || c.key,
          kategori_rdm: String(c.kategori_rdm || "").toUpperCase(),
          semester: String(c.semester || "").trim(),
          kelompok_slm: String(c.kelompok_slm || "").trim(),
          materi_rdm: String(c.materi_rdm || "").trim(),
          aturan_skor: String(c.aturan_skor || "").trim(),
          mode_akses: String(c.mode_akses || "").trim(),
          mapel_baku: String(c.mapel_baku || "").trim(),
          kktpServer: kktpServerRaw !== null ? Math.max(0, Math.min(100, Math.round(kktpServerRaw))) : null,
          kosong: false
        };

        if (opsi.kecualiLatihan && isKolomLatihan_(kolomNorm)) return;
        if (opsi.semester && opsi.semester !== "SEMUA" && kolomNorm.semester) {
          if (kolomNorm.semester.toLowerCase() !== opsi.semester.toLowerCase()) return;
        }

        kolomNorm.kelompok = isWali
          ? deteksiKelompokMapel_(kolomNorm)
          : (opsi.adaFilterMapel ? opsi.kelompokAktif : deteksiKelompokMapel_(kolomNorm));
        kolomNorm.kktp = hitungKktpUntukKolom_(kolomNorm, opsi);
        hasil.push(kolomNorm);
      });
      if (hasil.length > 0 || !opsi.templateKosong) return hasil;
    }

    if (!opsi.templateKosong) return [];

    if (isWali) {
      const jenjang = deteksiJenjangDariKelas_(dataMatriksAktif.kelas);
      const daftar = MAPEL_TEMPLATE_JENJANG[jenjang] || MAPEL_TEMPLATE_JENJANG.MTs;
      return daftar.map(function (m) {
        return {
          key: "__tpl__" + m.key,
          label: m.label,
          kategori_rdm: "MAPEL",
          semester: opsi.semester !== "SEMUA" ? opsi.semester : "",
          kelompok_slm: "",
          materi_rdm: "",
          aturan_skor: "",
          mode_akses: "",
          kelompok: m.kelompok,
          kktpServer: null,
          kktp: m.kelompok === "PAI" ? opsi.kktpPai : opsi.kktpUmum,
          kosong: true
        };
      });
    }

    const kelompokDef = opsi.adaFilterMapel ? opsi.kelompokAktif : "Umum";
    const kktpDef = kelompokDef === "PAI" ? opsi.kktpPai : opsi.kktpUmum;
    return [
      {
        key: "__tpl__LM1", label: "Sumatif 1", kategori_rdm: "SUMATIF_LM",
        semester: opsi.semester !== "SEMUA" ? opsi.semester : "", kelompok_slm: "SLM 1",
        materi_rdm: "", aturan_skor: "", mode_akses: "", kelompok: kelompokDef,
        kktpServer: null, kktp: kktpDef, kosong: true
      },
      {
        key: "__tpl__SAS", label: "SAS", kategori_rdm: "SAS",
        semester: opsi.semester !== "SEMUA" ? opsi.semester : "", kelompok_slm: "SAS",
        materi_rdm: "", aturan_skor: "", mode_akses: "", kelompok: kelompokDef,
        kktpServer: null, kktp: kktpDef, kosong: true
      }
    ];
  }

  function perbaruiPilihanSemester_() {
    const sel = document.getElementById("rdmExSemester");
    if (!sel || !dataMatriksAktif) return;
    const nilaiLama = sel.value;
    const sumber = Array.isArray(dataMatriksAktif.kolom) ? dataMatriksAktif.kolom : [];
    const petaSem = { Ganjil: true, Genap: true };
    sumber.forEach(function (c) {
      const s = String(c.semester || "").trim();
      if (s) petaSem[s] = true;
    });

    sel.innerHTML = "";
    const optSemua = document.createElement("option");
    optSemua.value = "SEMUA";
    optSemua.textContent = "Semua Semester";
    sel.appendChild(optSemua);

    Object.keys(petaSem).forEach(function (sem) {
      const opt = document.createElement("option");
      opt.value = sem;
      opt.textContent = sem;
      sel.appendChild(opt);
    });
    sel.value = petaSem[nilaiLama] ? nilaiLama : "SEMUA";
  }

  function perbaruiInputMateriDariPilihan_() {
    const sel = document.getElementById("rdmExLmPilih");
    const matEl = document.getElementById("rdmExMateri");
    if (!sel || !matEl) return;
    const materi = petaMateriSumatif[sel.value];
    if (materi) {
      matEl.value = materi;
    } else if (sel.value === "PILIH_DULU" || sel.value === "SEMUA" || !sel.value) {
      matEl.value = "";
    }
  }

  function perbaruiPilihanLm_() {
    const sel = document.getElementById("rdmExLmPilih");
    if (!sel || !dataMatriksAktif) return;
    const nilaiLama = sel.value;
    const opsi = bacaOpsiUi_(false);
    const kolom = siapkanKolomFinal_(opsi);
    const kolomLm = kolom.filter(function (k) { return !isKolomSas_(k); });
    const paketSumatif = bangunOpsiSumatif_(kolomLm, opsi);
    const tplInput = document.getElementById("rdmExTplFile");
    const adaFileTpl = !!(tplInput && tplInput.files && tplInput.files.length > 0);

    petaMateriSumatif = {};
    sel.innerHTML = "";

    if (paketSumatif.semua.length > 1) {
      if (adaFileTpl) {
        const optWajib = document.createElement("option");
        optWajib.value = "PILIH_DULU";
        optWajib.textContent = "-- Pilih satu Sumatif / SLM --";
        sel.appendChild(optWajib);
      } else {
        const optSemua = document.createElement("option");
        optSemua.value = "SEMUA";
        optSemua.textContent = paketSumatif.grup.length > 0
          ? "Semua Kelompok SLM (sheet 1, 2, ...)"
          : "Semua Kuis Sumatif (sheet 1, 2, ...)";
        sel.appendChild(optSemua);
      }
    }

    if (paketSumatif.grup.length > 0) {
      const grpEl = document.createElement("optgroup");
      grpEl.label = "Kelompok SLM";
      paketSumatif.grup.forEach(function (g) {
        petaMateriSumatif[g.value] = g.materi_rdm || "";
        const opt = document.createElement("option");
        opt.value = g.value;
        opt.textContent = "Sheet 1 ← " + g.label;
        grpEl.appendChild(opt);
      });
      sel.appendChild(grpEl);
    }

    if (paketSumatif.individu.length > 0) {
      const indEl = document.createElement("optgroup");
      indEl.label = "Kuis Satuan";
      paketSumatif.individu.forEach(function (item) {
        petaMateriSumatif[item.value] = item.materi_rdm || "";
        const opt = document.createElement("option");
        opt.value = item.value;
        opt.textContent = "Sheet 1 ← " + item.label;
        indEl.appendChild(opt);
      });
      sel.appendChild(indEl);
    }

    const adaDiDaftar = nilaiLama && paketSumatif.semua.some(function (x) {
      return x.value === nilaiLama;
    });

    if (paketSumatif.semua.length === 1) {
      sel.value = paketSumatif.semua[0].value;
    } else if (adaDiDaftar) {
      sel.value = nilaiLama;
    } else if (!adaFileTpl && nilaiLama === "SEMUA" && paketSumatif.semua.length > 1) {
      sel.value = "SEMUA";
    } else {
      sel.value = adaFileTpl ? "PILIH_DULU" : "SEMUA";
    }

    if (sel.value !== nilaiLama) {
      perbaruiInputMateriDariPilihan_();
    }
  }

  function perbaruiInfoMode_() {
    if (!dataMatriksAktif) return;
    const opsi = bacaOpsiUi_(false);
    const isWali = opsi.isWali;
    const paket = opsi.paket;
    const blokirWali = isWali && isPaketRdmPerMapel_(paket);

    const sembunyikanBobot = isWali || paket !== "lengkap";
    document.getElementById("rdmExBobotWrap").style.display = sembunyikanBobot ? "none" : "grid";

    const modeTpl = !isWali && (paket === "rdm_sumatif_saja" || paket === "rdm_sas_saja");
    document.getElementById("rdmExTplWrap").style.display = modeTpl ? "grid" : "none";

    const modeSumatif = !isWali && (paket === "rdm_sumatif_saja" || paket === "rdm_lm_sas" || paket === "lengkap");
    document.getElementById("rdmExMateriWrap").style.display = modeSumatif ? "block" : "none";

    const kolom = siapkanKolomFinal_(opsi);
    const kolomLm = kolom.filter(function (k) { return !isKolomSas_(k); });
    const paketSumatif = bangunOpsiSumatif_(kolomLm, opsi);
    document.getElementById("rdmExLmWrap").style.display =
      (!isWali && paket === "rdm_sumatif_saja" && paketSumatif.semua.length > 0) ? "block" : "none";

    const sembunyikanKktp = !isWali && paket === "rdm_sas_saja";
    document.getElementById("rdmExKktpWrap").style.display = (blokirWali || sembunyikanKktp) ? "none" : "grid";
    document.getElementById("rdmExKktpMetaWrap").style.display = (blokirWali || sembunyikanKktp) ? "none" : "flex";

    const tplInput = document.getElementById("rdmExTplFile");
    const adaFileTpl = modeTpl && tplInput && tplInput.files && tplInput.files.length > 0;

    const infoServer = ambilKktpServerPerKelompok_(opsi.semester, opsi.kecualiLatihan);
    perbaruiTagKktp_("rdmExTagUmum", opsi.overrideUmum, infoServer.Umum.sumber);
    perbaruiTagKktp_("rdmExTagPai", opsi.overridePai, infoServer.PAI.sumber);

    const fieldUmum = document.getElementById("rdmExFieldUmum");
    const fieldPai = document.getElementById("rdmExFieldPai");
    const lblUmum = document.getElementById("rdmExLblUmum");
    const lblPai = document.getElementById("rdmExLblPai");

    const sorotUmum = !isWali && opsi.adaFilterMapel && opsi.kelompokAktif === "Umum";
    const sorotPai = !isWali && opsi.adaFilterMapel && opsi.kelompokAktif === "PAI";
    fieldUmum.classList.toggle("aktif", sorotUmum);
    fieldPai.classList.toggle("aktif", sorotPai);
    lblUmum.textContent = sorotUmum ? "KKTP Mapel Umum (Aktif)" : "KKTP Mapel Umum";
    lblPai.textContent = sorotPai ? "KKTP Mapel PAI (Aktif)" : "KKTP Mapel PAI";

    const metaEl = document.getElementById("rdmExKktpMeta");
    const infoAktifSrv = opsi.kelompokAktif === "PAI" ? infoServer.PAI : infoServer.Umum;
    const overrideAktif = opsi.kelompokAktif === "PAI" ? opsi.overridePai : opsi.overrideUmum;
    if (isWali) {
      metaEl.textContent = (infoServer.Umum.beragam || infoServer.PAI.beragam)
        ? "Beberapa kolom server memiliki KKTP berbeda; ubah manual untuk menyamakan."
        : "KKTP terpisah otomatis per kelompok mapel PAI dan Umum.";
    } else if (!overrideAktif && infoAktifSrv.beragam) {
      metaEl.textContent = "KKTP tiap kuis dari server beragam; ketik manual untuk menyeragamkan C5.";
    } else if (overrideAktif) {
      metaEl.textContent = "KKTP manual aktif dan menggantikan nilai server pada sel C5 serta rekap.";
    } else {
      metaEl.textContent = "KKTP dapat diubah manual untuk file Nilai Sumatif dan rekap rapor.";
    }

    let infoKktp = "KKTP Umum " + opsi.kktpUmum + " / PAI " + opsi.kktpPai;
    if (!isWali && opsi.adaFilterMapel) {
      if (paket === "rdm_sas_saja") {
        infoKktp = "Kelompok " + opsi.kelompokAktif + " • Template SAS tanpa sel KKTP";
      } else if (paket === "rdm_sumatif_saja" && opsi.pilihLmVal && opsi.pilihLmVal !== "PILIH_DULU" && opsi.pilihLmVal !== "SEMUA") {
        const itemAktif = paketSumatif.semua.find(function (x) { return x.value === opsi.pilihLmVal; });
        if (itemAktif) {
          const resK = resolveKktpOpsiSumatif_(itemAktif, opsi);
          infoKktp = "Kelompok " + resK.kelompok + " • KKTP C5: " + resK.nilai + " (" + resK.sumber + ")";
        }
      } else {
        const sumberLbl = overrideAktif ? "Manual" : infoAktifSrv.sumber;
        infoKktp = "Kelompok " + opsi.kelompokAktif + " • KKTP " + opsi.kktpAktif + " (" + sumberLbl + ")";
      }
    }

    const jmlSiswa = Array.isArray(dataMatriksAktif.matriks) ? dataMatriksAktif.matriks.length : 0;
    document.getElementById("rdmExRingkas").textContent =
      "Target ekspor: " + formatKelasRdm_(dataMatriksAktif.kelas) +
      " • " + (isWali ? "Mode Wali Kelas" : "Mode Mapel: " + mapelLabelDariUi_()) +
      " • " + jmlSiswa + " murid" +
      " • " + kolom.length + " kolom nilai" +
      (blokirWali ? "" : " • " + infoKktp) +
      (adaFileTpl ? " • Template asli: " + tplInput.files[0].name : "") +
      (dataMatriksAktif.ta ? " • TA " + dataMatriksAktif.ta : "") + ".";

    const warnEl = document.getElementById("rdmExWaliNote");
    const warnTextEl = document.getElementById("rdmExWaliHintText");
    const btnPilihMapel = document.getElementById("rdmExBtnPilihMapel");
    const btnUnduh = document.getElementById("rdmExUnduh");

    if (blokirWali) {
      warnTextEl.textContent = "Sesuai Opsi B, ekspor format RDM Nilai Sumatif dan Nilai SAS wajib dilakukan per mata pelajaran. Pilih satu mata pelajaran pada filter utama lalu klik Muat Matriks terlebih dahulu, atau ubah Isi File Excel ke Leger Wali Kelas Lintas Mapel.";
      btnPilihMapel.style.display = "inline-block";
      warnEl.style.display = "grid";
      btnUnduh.disabled = true;
      btnUnduh.textContent = "Pilih Mapel Dahulu";
    } else if (!isWali && paket === "rdm_lm_sas") {
      warnTextEl.textContent = "Browser dapat meminta izin untuk beberapa unduhan agar file kedua Nilai SAS ikut tersimpan.";
      btnPilihMapel.style.display = "none";
      warnEl.style.display = "grid";
      btnUnduh.disabled = false;
      btnUnduh.textContent = "Unduh Excel (.xlsx)";
    } else if (!isWali && !adaFileTpl && (paket === "rdm_sumatif_saja" || paket === "rdm_sas_saja")) {
      warnTextEl.textContent = "Tanpa mengunggah template asli RDM, kolom ID Siswa dan NIS akan kosong apabila belum dikirim server. Untuk mengunggah langsung ke RDM tanpa galat, disarankan menggunakan file template asli dari RDM.";
      btnPilihMapel.style.display = "none";
      warnEl.style.display = "grid";
      btnUnduh.disabled = false;
      btnUnduh.textContent = "Unduh Excel (.xlsx)";
    } else {
      btnPilihMapel.style.display = "none";
      warnEl.style.display = "none";
      btnUnduh.disabled = false;
      btnUnduh.textContent = "Unduh Excel (.xlsx)";
    }
  }

  function gayaBorderTipis_() {
    return {
      top: { style: "thin", color: { argb: "FFCBD5E1" } },
      left: { style: "thin", color: { argb: "FFCBD5E1" } },
      bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
      right: { style: "thin", color: { argb: "FFCBD5E1" } }
    };
  }

  function gayaBorderHeader_() {
    return {
      top: { style: "thin", color: { argb: "FF08543C" } },
      left: { style: "thin", color: { argb: "FF08543C" } },
      bottom: { style: "thin", color: { argb: "FF064E3B" } },
      right: { style: "thin", color: { argb: "FF08543C" } }
    };
  }

  function gayaBorderHitam_(top, left, bottom, right) {
    const b = {};
    if (top) b.top = { style: "thin", color: { argb: "FF000000" } };
    if (left) b.left = { style: "thin", color: { argb: "FF000000" } };
    if (bottom) b.bottom = { style: "thin", color: { argb: "FF000000" } };
    if (right) b.right = { style: "thin", color: { argb: "FF000000" } };
    return b;
  }

  function terapkanCetakLandscape_(ws) {
    ws.pageSetup = {
      paperSize: 9,
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.25, footer: 0.25 }
    };
  }

  function terapkanCetakRdm_(ws) {
    ws.pageSetup = {
      paperSize: 1,
      orientation: "portrait",
      scale: 100,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
      margins: { left: 0.7, right: 0.7, top: 0.75, bottom: 0.75, header: 0.3, footer: 0.3 }
    };
  }

  function tambahHeaderJudul_(ws, jumlahKolom, judul, subJudul) {
    const colAkhir = colToLetter_(Math.max(jumlahKolom, 5));
    ws.mergeCells("A1:" + colAkhir + "1");
    const c1 = ws.getCell("A1");
    c1.value = judul;
    c1.font = { name: "Calibri", size: 14, bold: true, color: { argb: "FFFFFFFF" } };
    c1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B6E4F" } };
    c1.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    ws.getRow(1).height = 28;

    ws.mergeCells("A2:" + colAkhir + "2");
    const c2 = ws.getCell("A2");
    c2.value = subJudul;
    c2.font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF065F46" } };
    c2.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFECFDF5" } };
    c2.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    ws.getRow(2).height = 20;

    ws.getRow(3).height = 8;
  }

  function terapkanGayaHeaderDuaBaris_(ws, totalCols) {
    for (let r = 4; r <= 5; r++) {
      for (let c = 1; c <= totalCols; c++) {
        const cell = ws.getCell(r, c);
        cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B6E4F" } };
        cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
        cell.border = gayaBorderHeader_();
      }
    }
    ws.getRow(4).height = 22;
    ws.getRow(5).height = 26;
  }

  function tambahConditionalKktpRef_(ws, ref, refBatas) {
    if (!ref || !refBatas) return;
    const topLeft = String(ref).split(":")[0];
    ws.addConditionalFormatting({
      ref: ref,
      rules: [
        {
          type: "expression",
          priority: 1,
          formulae: ["AND(ISNUMBER(" + topLeft + ")," + topLeft + "<" + refBatas + ")"],
          style: {
            fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFFEE2E2" } },
            font: { color: { argb: "FF991B1B" }, bold: true }
          }
        }
      ]
    });
  }

  function tambahConditionalKktp_(ws, ref, kktp) {
    if (!ref) return;
    const topLeft = String(ref).split(":")[0];
    ws.addConditionalFormatting({
      ref: ref,
      rules: [
        {
          type: "expression",
          priority: 1,
          formulae: ["AND(ISNUMBER(" + topLeft + ")," + topLeft + "<" + kktp + ")"],
          style: {
            fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFFEE2E2" } },
            font: { color: { argb: "FF991B1B" }, bold: true }
          }
        }
      ]
    });
  }

  function tambahConditionalStatus_(ws, ref, labelRem) {
    if (!ref) return;
    ws.addConditionalFormatting({
      ref: ref,
      rules: [
        {
          type: "cellIs",
          priority: 1,
          operator: "equal",
          formulae: ['"Tuntas"'],
          style: {
            fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFDCFCE7" } },
            font: { color: { argb: "FF166534" }, bold: true }
          }
        },
        {
          type: "cellIs",
          priority: 2,
          operator: "equal",
          formulae: ['"' + labelRem + '"'],
          style: {
            fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFFEF3C7" } },
            font: { color: { argb: "FF92400E" }, bold: true }
          }
        }
      ]
    });
  }

 function bangunSheetRdmStandar_(wb, cfg) {
    const isSas = cfg.jenis === "sas";
    const sheetName = String(cfg.sheetName || (isSas ? "PAS" : "1")).slice(0, 31);
    const kelasRdm = String(cfg.kelasRdm || formatKelasRdm_(dataMatriksAktif.kelas) || "").trim();
    const namaMapel = String(cfg.namaMapel || mapelLabelDariUi_() || "").trim();

    if (!namaMapel || /^semua\s*mapel$/i.test(namaMapel)) {
      throw new Error("Pilih satu mata pelajaran terlebih dahulu sebelum mengekspor template impor RDM.");
    }

    const siswaList = Array.isArray(dataMatriksAktif.matriks) ? dataMatriksAktif.matriks : [];
    const maxRow = Math.max(BARIS_AKHIR_TEMPLATE_RDM, 6 + siswaList.length);

    const formatAngkaTeksRdm_ = function (val) {
      const s = String(val || "").trim();
      if (!s || s === "-") return null;
      if (/^0\d+$/.test(s)) return s;
      if (/^\d+$/.test(s) && s.length <= 15) return Number(s);
      return s;
    };

    const ws = wb.addWorksheet(sheetName, {
      views: [{
        tabSelected: wb.worksheets.length === 0,
        showGridLines: true,
        showRowColHeaders: true,
        activeCell: "C5"
      }],
      properties: {
        defaultRowHeight: 14.4
      }
    });

    ws.columns = [
      { width: 9.140625 },
      { width: 19.28515625, hidden: true },
      { width: 12 },
      { width: 16.140625 },
      { width: 47.5703125 },
      { width: 9.85546875 },
      { width: 9.140625, hidden: true }
    ];

    const fillAbuHeader = { type: "pattern", pattern: "solid", fgColor: { argb: "FF808080" } };
    const fillAbuData = { type: "pattern", pattern: "solid", fgColor: { argb: "FFBFBFBF" } };
    const fillKuning = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFF00" } };
    const fontPutihBold = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    const fontHitam = { name: "Calibri", size: 11, bold: false, color: { argb: "FF000000" } };
    const fontJudul = { name: "Calibri", size: 14, bold: true, color: { argb: "FF000000" } };

    // Baris 1: Judul
    ws.mergeCells("A1:F1");
    const cJudul = ws.getCell("A1");
    cJudul.value = (isSas ? "Nilai SAS-" : "Nilai Sumatif-") + kelasRdm + "-" + namaMapel;
    cJudul.font = fontJudul;
    cJudul.alignment = { horizontal: "center", vertical: "middle", wrapText: false };
    ws.getRow(1).height = 25.5;

    // Baris 2: Nama & Kelas/Mapel (style hanya pada sel master agar border tidak terhapus ExcelJS)
    ws.mergeCells("B2:C2");
    ws.mergeCells("E2:F2");

    const cA2 = ws.getCell("A2");
    cA2.value = "Nama";
    cA2.font = fontPutihBold;
    cA2.fill = fillAbuHeader;
    cA2.border = gayaBorderHitam_(true, true, true, true);

    const rawNama = cfg.namaPenilaian;
    const nilaiB2 = isSas
      ? "PAS"
      : (rawNama !== null && rawNama !== undefined && /^\d+$/.test(String(rawNama).trim())
        ? parseInt(String(rawNama).trim(), 10)
        : (rawNama || 1));

    const cB2 = ws.getCell("B2");
    cB2.value = nilaiB2;
    cB2.font = fontHitam;
    cB2.fill = fillKuning;
    cB2.alignment = { horizontal: "left", vertical: "top", wrapText: false };
    cB2.border = gayaBorderHitam_(true, true, true, true);

    const cD2 = ws.getCell("D2");
    cD2.value = "Kelas/Mapel:";
    cD2.font = fontPutihBold;
    cD2.fill = fillAbuHeader;
    cD2.alignment = { horizontal: "right", vertical: "bottom", wrapText: false };
    cD2.border = gayaBorderHitam_(true, true, true, true);

    const cE2 = ws.getCell("E2");
    cE2.value = kelasRdm + "/" + namaMapel;
    cE2.font = fontHitam;
    cE2.fill = fillKuning;
    cE2.alignment = { horizontal: "left", vertical: "middle", wrapText: false };
    cE2.border = gayaBorderHitam_(true, true, true, true);

    // Baris 3-4: Materi (disembunyikan pada template SAS)
    ws.mergeCells("A3:A4");
    ws.mergeCells("B3:F4");

    const cA3 = ws.getCell("A3");
    cA3.value = "Materi";
    cA3.font = fontPutihBold;
    cA3.fill = fillAbuHeader;
    cA3.alignment = { horizontal: "left", vertical: "middle", wrapText: false };
    cA3.border = gayaBorderHitam_(true, true, true, true);

    const cB3 = ws.getCell("B3");
    cB3.value = isSas ? null : (cfg.materi || null);
    cB3.font = fontHitam;
    cB3.fill = fillKuning;
    cB3.alignment = { horizontal: "left", vertical: "middle", wrapText: true };
    cB3.border = gayaBorderHitam_(true, true, true, true);
    cB3.protection = { locked: false };

    if (isSas) {
      ws.getRow(3).hidden = true;
      ws.getRow(4).hidden = true;
    }

    // Baris 5: KKTP (kosong tanpa fill kuning pada template SAS)
    if (!isSas) {
      const cA5 = ws.getCell("A5");
      cA5.value = "KKTP";
      cA5.font = fontPutihBold;
      cA5.fill = fillAbuHeader;
      cA5.border = gayaBorderHitam_(true, true, true, true);

      const cB5 = ws.getCell("B5");
      cB5.border = gayaBorderHitam_(false, false, true, false);
      cB5.alignment = { vertical: "top", wrapText: true };

      const kktpAngka = angkaAtauNull_(cfg.kktp);
      const cC5 = ws.getCell("C5");
      cC5.value = kktpAngka !== null ? Math.max(0, Math.min(100, Math.round(kktpAngka))) : null;
      cC5.numFmt = "General";
      cC5.font = fontHitam;
      cC5.fill = fillKuning;
      cC5.alignment = { horizontal: "left", vertical: "top", wrapText: false };
      cC5.border = gayaBorderHitam_(true, false, true, true);
      cC5.protection = { locked: false };

      for (let c = 4; c <= 6; c++) {
        const cell = ws.getCell(5, c);
        cell.border = gayaBorderHitam_(false, false, true, false);
        cell.alignment = { vertical: "top", wrapText: true };
      }
    } else {
      for (let c = 2; c <= 6; c++) {
        const cell = ws.getCell(5, c);
        cell.border = gayaBorderHitam_(false, false, true, false);
        cell.alignment = { vertical: "top", wrapText: true };
        if (c === 3) {
          cell.numFmt = "General";
          cell.protection = { locked: false };
        }
      }
    }

    // Baris 6: Header tabel
    const headerRdm = ["No", "ID Siswa", "NIS", "Nisn", "Nama", "Nilai"];
    headerRdm.forEach(function (teks, idx) {
      const cell = ws.getCell(6, idx + 1);
      cell.value = teks;
      cell.font = fontPutihBold;
      cell.fill = fillAbuHeader;
      cell.alignment = { horizontal: "center", vertical: "bottom", wrapText: false };
      cell.border = gayaBorderHitam_(true, true, true, true);
    });

    // Baris 7-107: Data siswa & baris kosong terformat
    for (let r = 7; r <= maxRow; r++) {
      const idxSiswa = r - 7;
      const s = idxSiswa < siswaList.length ? siswaList[idxSiswa] : null;
      const row = ws.getRow(r);

      let nilai = null;
      if (s) {
        if (isSas) {
          nilai = ambilNilaiSasSiswa_(s, cfg.kolomSas);
        } else if (cfg.opsiItem) {
          nilai = hitungNilaiOpsiSumatif_(s, cfg.opsiItem);
        }
        const nilaiAngka = angkaAtauNull_(nilai);
        nilai = nilaiAngka !== null ? Math.max(0, Math.min(100, Math.round(nilaiAngka))) : null;
      }

      const idRdm = s ? String(s.id_siswa || s.id_rdm || "").trim() : "";
      const nisSiswa = s ? formatAngkaTeksRdm_(s.nis) : null;
      const nisnSiswa = s ? formatAngkaTeksRdm_(bersihkanNisn_(s.nisn)) : null;
      const vals = s
        ? [idxSiswa + 1, idRdm || null, nisSiswa, nisnSiswa, s.nama || null]
        : [null, null, null, null, null];

      for (let c = 1; c <= 5; c++) {
        const cell = row.getCell(c);
        cell.value = vals[c - 1];
        cell.numFmt = "@";
        cell.font = fontHitam;
        cell.fill = fillAbuData;
        cell.border = gayaBorderHitam_(true, true, true, true);
        cell.protection = { locked: true };
      }

      const cellNilai = row.getCell(6);
      cellNilai.value = nilai;
      cellNilai.numFmt = "0";
      cellNilai.font = fontHitam;
      cellNilai.fill = fillKuning;
      cellNilai.border = gayaBorderHitam_(true, true, true, true);
      cellNilai.protection = { locked: !s };
    }

    // Pastikan dimensi XML mencakup kolom G tersembunyi hingga baris akhir
    ws.getCell(maxRow, 7).value = null;

    // 3 aturan Data Validation sesuai template asli RDM
    ws.dataValidations.add("B2:C2", {
      allowBlank: true,
      showInputMessage: true,
      showErrorMessage: true,
      promptTitle: "Petunjuk!",
      prompt: "Isi dengan Nama Singkat, Misalnya PH 1, PH 2 atau UH 1, UH 2"
    });
    ws.dataValidations.add("B3:F4", {
      allowBlank: true,
      showInputMessage: true,
      showErrorMessage: true,
      promptTitle: "Petunjuk!!",
      prompt: "Isi dengan Kompetensi Dasar atau materi singkat."
    });
    ws.dataValidations.add("F7:F" + maxRow, {
      type: "whole",
      operator: "between",
      allowBlank: true,
      showInputMessage: true,
      showErrorMessage: true,
      promptTitle: "Harus Nomor",
      prompt: "Isi dengan angka dari 0 sampai 100",
      errorTitle: "Error",
      error: "Nilai yang dimasukkan harus berupa angka bulat dari 0 sampai 100",
      formulae: [0, 100]
    });

    terapkanCetakRdm_(ws);
    ws.pageSetup.pageOrder = "downThenOver";
    ws.pageSetup.showGridLines = false;
    ws.protect("", {
      selectLockedCells: true,
      selectUnlockedCells: true
    });

    return ws;
  }
  async function isiKeTemplateRdm_(ExcelJS, fileTpl, opsi, kolomLm, kolomSas) {
    const isSas = opsi.paket === "rdm_sas_saja";
    const paketSumatif = bangunOpsiSumatif_(kolomLm, opsi);
    let opsiTerpilih = null;

    if (!isSas) {
      if (paketSumatif.semua.length === 0) {
        throw new Error("Tidak ada kolom nilai Sumatif yang cocok dengan filter saat ini.");
      }
      if (paketSumatif.semua.length === 1) {
        opsiTerpilih = paketSumatif.semua[0];
      } else {
        if (!opsi.pilihLmVal || opsi.pilihLmVal === "PILIH_DULU" || opsi.pilihLmVal === "SEMUA") {
          throw new Error("Pilih satu kuis atau kelompok SLM terlebih dahulu agar nilai tidak salah masuk ke template RDM.");
        }
        opsiTerpilih = paketSumatif.semua.find(function (x) {
          return x.value === opsi.pilihLmVal;
        });
        if (!opsiTerpilih) {
          throw new Error("Pilihan Sumatif tidak ditemukan. Silakan pilih ulang pada daftar.");
        }
      }
    } else if (kolomSas.length === 0) {
      throw new Error("Belum ada kuis berkategori SAS atau PAS yang cocok dengan filter saat ini.");
    }

    const bufferAsli = await fileTpl.arrayBuffer();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bufferAsli);

    const ws = isSas
      ? (wb.worksheets.find(function (w) { return String(w.name).trim().toUpperCase() === "PAS"; }) || wb.worksheets[0])
      : wb.worksheets[0];

    if (!ws) {
      throw new Error("File template Excel tidak memiliki lembar kerja yang dapat dibaca.");
    }

    const templateAdalahSas = isTemplateSas_(ws);
    if (isSas && !templateAdalahSas) {
      throw new Error("File yang diunggah terdeteksi sebagai template Sumatif, bukan template Nilai SAS atau PAS.");
    }
    if (!isSas && templateAdalahSas) {
      throw new Error("File yang diunggah terdeteksi sebagai template Nilai SAS atau PAS, bukan template Nilai Sumatif.");
    }

    ws.getColumn(2).hidden = true;
    ws.getColumn(7).hidden = true;

    let infoKktpHasil = null;
    if (isSas) {
      ws.getRow(3).hidden = true;
      ws.getRow(4).hidden = true;
    } else {
      const a5 = teksSelExcel_(ws.getCell(5, 1).value).trim().toUpperCase();
      if (a5 === "KKTP") {
        infoKktpHasil = resolveKktpOpsiSumatif_(opsiTerpilih, opsi);
        ws.getCell(5, 3).value = infoKktpHasil.nilai;
      }
      if (opsi.materiKustom) {
        ws.getCell(3, 2).value = opsi.materiKustom;
      }
    }

    const siswaList = Array.isArray(dataMatriksAktif.matriks) ? dataMatriksAktif.matriks : [];
    const petaNisnExact = {};
    const petaNisnInt = {};
    const petaNama = {};
    const namaGanda = {};

    siswaList.forEach(function (s) {
      const nExact = normalisasiNisnCocok_(s.nisn);
      const nInt = normalisasiNisnTanpaNol_(s.nisn);
      const nm = normalisasiNamaCocok_(s.nama);
      if (nExact) petaNisnExact[nExact] = s;
      if (nInt) petaNisnInt[nInt] = s;
      if (nm) {
        if (petaNama[nm]) namaGanda[nm] = true;
        else petaNama[nm] = s;
      }
    });

    let cocokNisn = 0;
    let cocokNama = 0;
    let totalTerisi = 0;
    let tanpaSkor = 0;
    const belumCocok = [];
    const namaAmbigu = [];

    for (let r = 7; r <= ws.rowCount; r++) {
      const nisnRow = normalisasiNisnCocok_(ws.getCell(r, 4).value);
      const nisnIntRow = normalisasiNisnTanpaNol_(ws.getCell(r, 4).value);
      const namaRowRaw = teksSelExcel_(ws.getCell(r, 5).value).trim();
      const namaRow = normalisasiNamaCocok_(namaRowRaw);
      if (!nisnRow && !namaRow) continue;

      let siswa = null;
      if (nisnRow && petaNisnExact[nisnRow]) {
        siswa = petaNisnExact[nisnRow];
        cocokNisn++;
      } else if (nisnIntRow && petaNisnInt[nisnIntRow]) {
        siswa = petaNisnInt[nisnIntRow];
        cocokNisn++;
      } else if (namaRow && namaGanda[namaRow]) {
        if (namaAmbigu.length < 5) namaAmbigu.push(namaRowRaw);
        continue;
      } else if (namaRow && petaNama[namaRow]) {
        siswa = petaNama[namaRow];
        cocokNama++;
      } else {
        if (namaRowRaw && belumCocok.length < 5) belumCocok.push(namaRowRaw);
        continue;
      }

      const skor = isSas
        ? ambilNilaiSasSiswa_(siswa, kolomSas)
        : hitungNilaiOpsiSumatif_(siswa, opsiTerpilih);

      if (skor !== null) {
        const nilaiAman = Math.max(0, Math.min(100, Math.round(skor)));
        ws.getCell(r, 6).value = nilaiAman;
        totalTerisi++;
      } else {
        tanpaSkor++;
      }
    }

    const namaFileHasil = bersihkanNamaFileRdm_("SIAP-RDM-" + fileTpl.name.replace(/\.xlsx$/i, "")) + ".xlsx";
    await unduhWorkbookExcel_(wb, namaFileHasil);

    return {
      namaFile: namaFileHasil,
      cocokNisn: cocokNisn,
      cocokNama: cocokNama,
      terisi: totalTerisi,
      tanpaSkor: tanpaSkor,
      kktpDitulis: infoKktpHasil ? infoKktpHasil.nilai : null,
      sumberKktp: infoKktpHasil ? infoKktpHasil.sumber : "",
      belumCocok: belumCocok,
      namaAmbigu: namaAmbigu
    };
  }

  async function unduhWorkbookExcel_(wb, namaFile) {
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = namaFile;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function bangunSheetIdentitas_(wb, opsi, kolomFinal) {
    const ws = wb.addWorksheet("Identitas", { views: [{ showGridLines: true }] });
    const namaMapel = mapelLabelDariUi_();
    const kelasRdm = formatKelasRdm_(dataMatriksAktif.kelas);
    tambahHeaderJudul_(
      ws,
      3,
      "REKAPITULASI NILAI & TEMPLATE RDM",
      opsi.madrasah + " • " + (opsi.isWali ? "Wali Kelas" : namaMapel) + " " + kelasRdm + (dataMatriksAktif.ta ? " • TA " + dataMatriksAktif.ta : "")
    );

    const tglUnduh = new Date().toLocaleString("id-ID", {
      day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit"
    });
    const modeLabel = opsi.isWali
      ? "Rekap Wali Kelas Lintas Mapel"
      : "Rekap Guru Mapel " + namaMapel;
    const infoBaris = [
      ["Satuan Pendidikan", opsi.madrasah],
      ["Jenjang / Kelas RDM", deteksiJenjangDariKelas_(dataMatriksAktif.kelas) + " / " + kelasRdm],
      ["Mode Rekap", modeLabel],
      ["Nama Guru / Wali Kelas", (rekapGuruMeta && rekapGuruMeta.nama) || "-"],
      ["Filter Semester", opsi.semester],
      ["Semester / Tahun Ajaran", dataMatriksAktif.ta || "-"],
      ["Aturan Agregasi Skor", labelAturanSkor_(dataMatriksAktif.aturan)],
      ["KKTP Mapel Umum", opsi.kktpUmum + (opsi.overrideUmum ? " (Manual)" : "")],
      ["KKTP Mapel PAI", opsi.kktpPai + (opsi.overridePai ? " (Manual)" : "")],
      ["Bobot Nilai Akhir Mode Mapel", "Sumatif " + opsi.bobotLm + "% + SAS " + opsi.bobotSas + "%"],
      ["Kecualikan Kuis LATIHAN", opsi.kecualiLatihan ? "Ya" : "Tidak"],
      ["Jumlah Murid", dataMatriksAktif.matriks.length],
      ["Jumlah Kolom Penilaian", kolomFinal.length],
      ["Waktu Ekspor", tglUnduh]
    ];

    const headRow = ws.getRow(4);
    headRow.getCell(1).value = "No";
    headRow.getCell(2).value = "Keterangan";
    headRow.getCell(3).value = "Isi Data";
    headRow.eachCell(function (cell) {
      cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B6E4F" } };
      cell.alignment = { vertical: "middle", horizontal: "center" };
      cell.border = gayaBorderHeader_();
    });
    headRow.height = 22;

    infoBaris.forEach(function (pair, i) {
      const r = ws.getRow(5 + i);
      const fillBg = i % 2 === 1 ? "FFF8FAFC" : "FFFFFFFF";
      r.getCell(1).value = i + 1;
      r.getCell(2).value = pair[0];
      r.getCell(3).value = pair[1];
      r.getCell(1).alignment = { vertical: "middle", horizontal: "center" };
      r.getCell(2).alignment = { vertical: "middle", horizontal: "left" };
      r.getCell(3).alignment = { vertical: "middle", horizontal: "left" };
      r.eachCell(function (cell, colIdx) {
        cell.font = { name: "Calibri", size: 10, bold: colIdx === 2, color: { argb: "FF0F172A" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fillBg } };
        cell.border = gayaBorderTipis_();
      });
      r.height = 20;
    });

    const catRow = 5 + infoBaris.length + 1;
    ws.mergeCells("A" + catRow + ":E" + catRow);
    const cat = ws.getCell("A" + catRow);
    cat.value = "Catatan: Sheet Sumatif mengikuti format RDM dengan kolom B ID Siswa dan G tersembunyi, header di baris 6, dan KKTP di sel C5. Sheet PAS mengikuti format Nilai SAS dengan baris 3 dan 4 tersembunyi serta baris 5 kosong. Gunakan fitur unggah Template Asli RDM di modal ekspor agar kode ID Siswa, NIS, dan proteksi sheet tetap asli.";
    cat.font = { name: "Calibri", size: 9, italic: true, color: { argb: "FF334155" } };
    cat.alignment = { wrapText: true, vertical: "middle" };
    ws.getRow(catRow).height = 40;

    ws.columns = [{ width: 6 }, { width: 32 }, { width: 42 }, { width: 8 }, { width: 8 }];
    terapkanCetakLandscape_(ws);
  }

  function bangunSheetRekapWali_(wb, opsi, kolomFinal) {
    const ws = wb.addWorksheet("Rekap_Wali_RDM", {
      views: [{ state: "frozen", xSplit: 4, ySplit: 6, showGridLines: true }]
    });

    const siswaList = dataMatriksAktif.matriks;
    const colStartMapel = 5;
    const colEndMapel = colStartMapel + kolomFinal.length - 1;
    let colCursor = colStartMapel + kolomFinal.length;
    const colRata = kolomFinal.length > 0 ? colCursor++ : null;
    const colJml = kolomFinal.length > 0 ? colCursor++ : null;
    const colRem = kolomFinal.length > 0 ? colCursor++ : null;
    const colKet = kolomFinal.length > 0 ? colCursor++ : null;
    const totalCols = Math.max(4, colCursor - 1);
    const kelasRdm = formatKelasRdm_(dataMatriksAktif.kelas);

    tambahHeaderJudul_(
      ws,
      totalCols,
      "REKAPITULASI NILAI WALI KELAS - " + kelasRdm,
      opsi.madrasah + (dataMatriksAktif.ta ? " • TA " + dataMatriksAktif.ta : "") +
      " • KKTP Umum " + opsi.kktpUmum + " / PAI " + opsi.kktpPai
    );

    ws.mergeCells(4, 1, 5, 1); ws.getCell(4, 1).value = "No";
    ws.mergeCells(4, 2, 5, 2); ws.getCell(4, 2).value = "NISN";
    ws.mergeCells(4, 3, 5, 3); ws.getCell(4, 3).value = "Nama";
    ws.mergeCells(4, 4, 5, 4); ws.getCell(4, 4).value = "L/P";

    if (kolomFinal.length > 0) {
      if (kolomFinal.length > 1) ws.mergeCells(4, colStartMapel, 4, colEndMapel);
      ws.getCell(4, colStartMapel).value = "Nilai Mata Pelajaran";
      kolomFinal.forEach(function (k, kIdx) {
        const cLabel = ws.getCell(5, colStartMapel + kIdx);
        cLabel.value = k.label + "\n" + k.kelompok;
        cLabel.note = "Kelompok: " + k.kelompok + " • KKTP: " + k.kktp;
      });
    }

    if (colRata !== null) { ws.mergeCells(4, colRata, 5, colRata); ws.getCell(4, colRata).value = "Rata-rata"; }
    if (colJml !== null) { ws.mergeCells(4, colJml, 5, colJml); ws.getCell(4, colJml).value = "Mapel Terisi"; }
    if (colRem !== null) { ws.mergeCells(4, colRem, 5, colRem); ws.getCell(4, colRem).value = "Mapel < KKTP"; }
    if (colKet !== null) { ws.mergeCells(4, colKet, 5, colKet); ws.getCell(4, colKet).value = "Status"; }

    terapkanGayaHeaderDuaBaris_(ws, totalCols);

    const rowKktp = 6;
    const rKktp = ws.getRow(rowKktp);
    ws.mergeCells(rowKktp, 1, rowKktp, 4);
    rKktp.getCell(1).value = "KKTP per Mapel";
    kolomFinal.forEach(function (k, kIdx) {
      const cK = rKktp.getCell(colStartMapel + kIdx);
      cK.value = k.kktp;
      cK.numFmt = "0";
    });
    if (colRata !== null) {
      const rngK = colToLetter_(colStartMapel) + rowKktp + ":" + colToLetter_(colEndMapel) + rowKktp;
      rKktp.getCell(colRata).value = { formula: 'IFERROR(ROUND(AVERAGE(' + rngK + '),1),"")' };
      rKktp.getCell(colRata).numFmt = "0.0";
    }
    for (let c = 1; c <= totalCols; c++) {
      const cell = rKktp.getCell(c);
      cell.font = { name: "Calibri", size: 9, bold: true, color: { argb: "FF065F46" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFECFDF5" } };
      cell.border = gayaBorderTipis_();
      cell.alignment = { vertical: "middle", horizontal: c <= 4 ? "right" : "center" };
    }
    rKktp.height = 19;

    const firstRow = 7;
    siswaList.forEach(function (s, idx) {
      const rowNum = firstRow + idx;
      const r = ws.getRow(rowNum);
      const fillBg = idx % 2 === 1 ? "FFF8FAFC" : "FFFFFFFF";

      r.getCell(1).value = idx + 1;
      r.getCell(2).value = bersihkanNisn_(s.nisn);
      r.getCell(2).numFmt = "@";
      r.getCell(3).value = s.nama || "";
      r.getCell(4).value = ambilGenderSiswa_(s);

      kolomFinal.forEach(function (k, kIdx) {
        const val = k.kosong ? null : angkaAtauNull_(s.nilai ? s.nilai[k.key] : null);
        const cell = r.getCell(colStartMapel + kIdx);
        cell.value = val !== null ? Math.round(val) : null;
        cell.numFmt = "0";
      });

      if (colRata !== null) {
        const rng = colToLetter_(colStartMapel) + rowNum + ":" + colToLetter_(colEndMapel) + rowNum;
        r.getCell(colRata).value = { formula: 'IFERROR(ROUND(AVERAGE(' + rng + '),1),"")' };
        r.getCell(colRata).numFmt = "0.0";
        r.getCell(colJml).value = { formula: "COUNT(" + rng + ")" };
        const exprRem = rumusJmlDiBawahKktp_(kolomFinal, colStartMapel, rowNum, rowKktp);
        r.getCell(colRem).value = { formula: exprRem };
        const refJml = colToLetter_(colJml) + rowNum;
        const refRem = colToLetter_(colRem) + rowNum;
        r.getCell(colKet).value = {
          formula: "IF(" + refJml + '=0,"",IF(' + refRem + '=0,"Tuntas","Perlu Remedial"))'
        };
      }

      for (let c = 1; c <= totalCols; c++) {
        const cell = r.getCell(c);
        cell.font = { name: "Calibri", size: 10, bold: c === 3 || c === colRata, color: { argb: "FF0F172A" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fillBg } };
        cell.border = gayaBorderTipis_();
        cell.alignment = { vertical: "middle", horizontal: c === 3 ? "left" : "center" };
      }
      r.height = 20;
    });

    const lastRow = firstRow + siswaList.length - 1;
    if (siswaList.length > 0 && kolomFinal.length > 0) {
      kolomFinal.forEach(function (_, kIdx) {
        const colL = colToLetter_(colStartMapel + kIdx);
        tambahConditionalKktpRef_(ws, colL + firstRow + ":" + colL + lastRow, colL + "$" + rowKktp);
      });
      tambahConditionalStatus_(ws, colToLetter_(colKet) + firstRow + ":" + colToLetter_(colKet) + lastRow, "Perlu Remedial");
    }

    const widths = [6, 15, 32, 7];
    kolomFinal.forEach(function (k) { widths.push(Math.max(13, Math.min(22, k.label.length + 4))); });
    if (kolomFinal.length > 0) widths.push(12, 12, 13, 16);
    ws.columns = widths.map(function (w) { return { width: w }; });
    terapkanCetakLandscape_(ws);
  }

  function bangunSheetRekapAkhirMapel_(wb, opsi, kolomFinal) {
    const ws = wb.addWorksheet("Rekap_Akhir_Mapel", {
      views: [{ state: "frozen", xSplit: 4, ySplit: 5, showGridLines: true }]
    });

    const kolomLm = kolomFinal.filter(function (k) { return !isKolomSas_(k); });
    const kolomSas = kolomFinal.filter(function (k) { return isKolomSas_(k); });
    const siswaList = dataMatriksAktif.matriks;

    const colStartLm = 5;
    const colEndLm = colStartLm + kolomLm.length - 1;
    let colCursor = colStartLm + kolomLm.length;
    const colRataLm = kolomLm.length > 0 ? colCursor++ : null;

    let colStartSas = null;
    let colEndSas = null;
    let colRataSas = null;
    if (kolomSas.length > 0) {
      colStartSas = colCursor;
      colEndSas = colCursor + kolomSas.length - 1;
      colCursor += kolomSas.length;
      if (kolomSas.length > 1) colRataSas = colCursor++;
    }

    const colNilaiAkhir = (kolomLm.length > 0 || kolomSas.length > 0) ? colCursor++ : null;
    const colKet = colNilaiAkhir !== null ? colCursor++ : null;
    const totalCols = Math.max(4, colCursor - 1);

    const adaOverrideNa = opsi.kelompokAktif === "PAI" ? opsi.overridePai : opsi.overrideUmum;
    const kktpNa = adaOverrideNa
      ? opsi.kktpAktif
      : ((kolomFinal.length > 0 && angkaAtauNull_(kolomFinal[0].kktp) !== null) ? kolomFinal[0].kktp : opsi.kktpAktif);

    const namaMapel = mapelLabelDariUi_();
    const kelasRdm = formatKelasRdm_(dataMatriksAktif.kelas);
    tambahHeaderJudul_(
      ws,
      totalCols,
      "REKAP NILAI AKHIR - " + namaMapel.toUpperCase() + " " + kelasRdm,
      opsi.madrasah + (dataMatriksAktif.ta ? " • TA " + dataMatriksAktif.ta : "") +
      " • Bobot Sumatif " + opsi.bobotLm + "% / SAS " + opsi.bobotSas + "% • KKTP " + kktpNa
    );

    ws.mergeCells(4, 1, 5, 1); ws.getCell(4, 1).value = "No";
    ws.mergeCells(4, 2, 5, 2); ws.getCell(4, 2).value = "NISN";
    ws.mergeCells(4, 3, 5, 3); ws.getCell(4, 3).value = "Nama";
    ws.mergeCells(4, 4, 5, 4); ws.getCell(4, 4).value = "L/P";

    if (kolomLm.length > 0) {
      if (kolomLm.length > 1) ws.mergeCells(4, colStartLm, 4, colEndLm);
      ws.getCell(4, colStartLm).value = "Sumatif";
      kolomLm.forEach(function (k, kIdx) {
        const sub = ws.getCell(5, colStartLm + kIdx);
        sub.value = k.kelompok_slm ? k.kelompok_slm : (kIdx + 1);
        sub.note = k.label + " • KKTP " + k.kktp;
      });
    }
    if (colRataLm !== null) {
      ws.mergeCells(4, colRataLm, 5, colRataLm);
      ws.getCell(4, colRataLm).value = "Rata-rata Sumatif";
    }
    if (colStartSas !== null) {
      if (kolomSas.length === 1) {
        ws.mergeCells(4, colStartSas, 5, colStartSas);
        const cSas = ws.getCell(4, colStartSas);
        cSas.value = "SAS";
        cSas.note = kolomSas[0].label + " • KKTP " + kolomSas[0].kktp;
      } else {
        ws.mergeCells(4, colStartSas, 4, colEndSas);
        ws.getCell(4, colStartSas).value = "SAS";
        kolomSas.forEach(function (k, sIdx) {
          const sub = ws.getCell(5, colStartSas + sIdx);
          sub.value = sIdx + 1;
          sub.note = k.label + " • KKTP " + k.kktp;
        });
      }
    }
    if (colRataSas !== null) {
      ws.mergeCells(4, colRataSas, 5, colRataSas);
      ws.getCell(4, colRataSas).value = "Rata-rata SAS";
    }
    if (colNilaiAkhir !== null) {
      ws.mergeCells(4, colNilaiAkhir, 5, colNilaiAkhir);
      ws.getCell(4, colNilaiAkhir).value = "Nilai Akhir";
    }
    if (colKet !== null) {
      ws.mergeCells(4, colKet, 5, colKet);
      ws.getCell(4, colKet).value = "Keterangan";
    }

    terapkanGayaHeaderDuaBaris_(ws, totalCols);

    const wLm = (opsi.bobotLm / 100).toFixed(2);
    const wSas = (opsi.bobotSas / 100).toFixed(2);
    const firstRow = 6;

    siswaList.forEach(function (s, idx) {
      const rowNum = firstRow + idx;
      const r = ws.getRow(rowNum);
      const fillBg = idx % 2 === 1 ? "FFF8FAFC" : "FFFFFFFF";

      r.getCell(1).value = idx + 1;
      r.getCell(2).value = bersihkanNisn_(s.nisn);
      r.getCell(2).numFmt = "@";
      r.getCell(3).value = s.nama || "";
      r.getCell(4).value = ambilGenderSiswa_(s);

      kolomLm.forEach(function (k, kIdx) {
        const val = k.kosong ? null : angkaAtauNull_(s.nilai ? s.nilai[k.key] : null);
        const cell = r.getCell(colStartLm + kIdx);
        cell.value = val !== null ? Math.round(val) : null;
        cell.numFmt = "0";
      });

      if (colRataLm !== null) {
        const rngLm = colToLetter_(colStartLm) + rowNum + ":" + colToLetter_(colEndLm) + rowNum;
        const cRLm = r.getCell(colRataLm);
        cRLm.value = { formula: 'IFERROR(AVERAGE(' + rngLm + '),"")' };
        cRLm.numFmt = "0.0";
      }

      if (colStartSas !== null) {
        kolomSas.forEach(function (k, sIdx) {
          const val = k.kosong ? null : angkaAtauNull_(s.nilai ? s.nilai[k.key] : null);
          const cell = r.getCell(colStartSas + sIdx);
          cell.value = val !== null ? Math.round(val) : null;
          cell.numFmt = "0";
        });
      }

      if (colRataSas !== null) {
        const rngSas = colToLetter_(colStartSas) + rowNum + ":" + colToLetter_(colEndSas) + rowNum;
        const cRSas = r.getCell(colRataSas);
        cRSas.value = { formula: 'IFERROR(AVERAGE(' + rngSas + '),"")' };
        cRSas.numFmt = "0.0";
      }

      if (colNilaiAkhir !== null) {
        const refLm = colRataLm !== null ? colToLetter_(colRataLm) + rowNum : null;
        const refSas = colRataSas !== null
          ? colToLetter_(colRataSas) + rowNum
          : (colStartSas !== null ? colToLetter_(colStartSas) + rowNum : null);

        const cNa = r.getCell(colNilaiAkhir);
        if (refLm && refSas) {
          cNa.value = {
            formula:
              'IF(AND(ISNUMBER(' + refLm + '),ISNUMBER(' + refSas + ')),ROUND(' +
              refLm + "*" + wLm + "+" + refSas + "*" + wSas + ",0),IF(ISNUMBER(" +
              refLm + "),ROUND(" + refLm + ",0),IF(ISNUMBER(" + refSas + "),ROUND(" + refSas + ',0),"")))'
          };
        } else if (refLm) {
          cNa.value = { formula: "IF(ISNUMBER(" + refLm + "),ROUND(" + refLm + ',0),"")' };
        } else if (refSas) {
          cNa.value = { formula: "IF(ISNUMBER(" + refSas + "),ROUND(" + refSas + ',0),"")' };
        }
        cNa.numFmt = "0";

        const refNa = colToLetter_(colNilaiAkhir) + rowNum;
        r.getCell(colKet).value = {
          formula: "IF(ISNUMBER(" + refNa + "),IF(" + refNa + ">=" + kktpNa + ',"Tuntas","Remedial"),"")'
        };
      }

      for (let c = 1; c <= totalCols; c++) {
        const cell = r.getCell(c);
        cell.font = { name: "Calibri", size: 10, bold: c === colNilaiAkhir, color: { argb: "FF0F172A" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: c === colNilaiAkhir ? "FFECFDF5" : fillBg } };
        cell.border = gayaBorderTipis_();
        cell.alignment = { vertical: "middle", horizontal: c === 3 ? "left" : "center" };
      }
      r.height = 20;
    });

    const lastRow = firstRow + siswaList.length - 1;
    if (siswaList.length > 0 && colNilaiAkhir !== null) {
      kolomLm.forEach(function (k, kIdx) {
        const colL = colToLetter_(colStartLm + kIdx);
        tambahConditionalKktp_(ws, colL + firstRow + ":" + colL + lastRow, k.kktp);
      });
      if (colRataLm !== null) {
        const cRL = colToLetter_(colRataLm);
        tambahConditionalKktp_(ws, cRL + firstRow + ":" + cRL + lastRow, kktpNa);
      }
      if (colStartSas !== null) {
        kolomSas.forEach(function (k, sIdx) {
          const colL = colToLetter_(colStartSas + sIdx);
          tambahConditionalKktp_(ws, colL + firstRow + ":" + colL + lastRow, k.kktp);
        });
      }
      if (colRataSas !== null) {
        const cRS = colToLetter_(colRataSas);
        tambahConditionalKktp_(ws, cRS + firstRow + ":" + cRS + lastRow, kktpNa);
      }
      const cNA = colToLetter_(colNilaiAkhir);
      tambahConditionalKktp_(ws, cNA + firstRow + ":" + cNA + lastRow, kktpNa);
      tambahConditionalStatus_(ws, colToLetter_(colKet) + firstRow + ":" + colToLetter_(colKet) + lastRow, "Remedial");
    }

    const widths = [6, 15, 32, 7];
    kolomLm.forEach(function () { widths.push(10); });
    if (colRataLm !== null) widths.push(15);
    kolomSas.forEach(function () { widths.push(9); });
    if (colRataSas !== null) widths.push(13);
    if (colNilaiAkhir !== null) widths.push(12, 13);
    ws.columns = widths.map(function (w) { return { width: w }; });
    terapkanCetakLandscape_(ws);
  }

  function bangunSheetMatriks_(wb, opsi, kolomFinal) {
    const isWali = opsi.isWali;
    const ws = wb.addWorksheet("Matriks_RDM", {
      views: [{ state: "frozen", xSplit: 4, ySplit: 5, showGridLines: true }]
    });

    const siswaList = dataMatriksAktif.matriks;
    const colStartNilai = 5;
    const colEndNilai = colStartNilai + kolomFinal.length - 1;
    const colRata = kolomFinal.length > 0 ? colEndNilai + 1 : 5;
    const colKet = colRata + 1;
    const kelasRdm = formatKelasRdm_(dataMatriksAktif.kelas);

    tambahHeaderJudul_(
      ws,
      colKet,
      "MATRIKS NILAI " + (isWali ? "WALI KELAS" : mapelLabelDariUi_().toUpperCase()) + " - " + kelasRdm,
      opsi.madrasah + (dataMatriksAktif.ta ? " • TA " + dataMatriksAktif.ta : "") +
      " • KKTP Umum " + opsi.kktpUmum + " / PAI " + opsi.kktpPai + " • " + labelAturanSkor_(dataMatriksAktif.aturan)
    );

    const header = ["No", "NISN", "Nama", "L/P"]
      .concat(kolomFinal.map(function (c) { return c.label + "\n" + c.kelompok; }))
      .concat(["Rata-rata", "Status"]);

    const hRow = ws.getRow(4);
    header.forEach(function (teks, idx) {
      const cell = hRow.getCell(idx + 1);
      cell.value = teks;
      cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B6E4F" } };
      cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
      cell.border = gayaBorderHeader_();
    });
    hRow.height = 32;

    const rowKktp = 5;
    const rKktp = ws.getRow(rowKktp);
    ws.mergeCells(rowKktp, 1, rowKktp, 4);
    rKktp.getCell(1).value = "KKTP per Kolom";
    kolomFinal.forEach(function (k, kIdx) {
      const cK = rKktp.getCell(colStartNilai + kIdx);
      cK.value = k.kktp;
      cK.numFmt = "0";
    });
    if (kolomFinal.length > 0) {
      const rngK = colToLetter_(colStartNilai) + rowKktp + ":" + colToLetter_(colEndNilai) + rowKktp;
      rKktp.getCell(colRata).value = { formula: 'IFERROR(ROUND(AVERAGE(' + rngK + '),1),"")' };
      rKktp.getCell(colRata).numFmt = "0.0";
    }
    for (let c = 1; c <= colKet; c++) {
      const cell = rKktp.getCell(c);
      cell.font = { name: "Calibri", size: 9, bold: true, color: { argb: "FF065F46" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFECFDF5" } };
      cell.border = gayaBorderTipis_();
      cell.alignment = { vertical: "middle", horizontal: c <= 4 ? "right" : "center" };
    }
    rKktp.height = 19;

    const firstRow = 6;
    siswaList.forEach(function (s, idx) {
      const rowNum = firstRow + idx;
      const r = ws.getRow(rowNum);
      const fillBg = idx % 2 === 1 ? "FFF8FAFC" : "FFFFFFFF";

      r.getCell(1).value = idx + 1;
      r.getCell(2).value = bersihkanNisn_(s.nisn);
      r.getCell(2).numFmt = "@";
      r.getCell(3).value = s.nama || "";
      r.getCell(4).value = ambilGenderSiswa_(s);

      kolomFinal.forEach(function (k, kIdx) {
        const val = k.kosong ? null : angkaAtauNull_(s.nilai ? s.nilai[k.key] : null);
        const cell = r.getCell(colStartNilai + kIdx);
        cell.value = val;
        cell.numFmt = "0.##";
      });

      const cellRata = r.getCell(colRata);
      const refRata = colToLetter_(colRata) + rowNum;
      if (kolomFinal.length > 0) {
        const range = colToLetter_(colStartNilai) + rowNum + ":" + colToLetter_(colEndNilai) + rowNum;
        cellRata.value = { formula: "IFERROR(ROUND(AVERAGE(" + range + '),1),"")' };
        cellRata.numFmt = "0.0";
        if (isWali) {
          const exprRem = rumusJmlDiBawahKktp_(kolomFinal, colStartNilai, rowNum, rowKktp);
          r.getCell(colKet).value = {
            formula: "IF(COUNT(" + range + ')=0,"",IF((' + exprRem + ')=0,"Tuntas","Remedial"))'
          };
        } else {
          r.getCell(colKet).value = {
            formula: "IF(ISNUMBER(" + refRata + "),IF(" + refRata + ">=" + colToLetter_(colRata) + "$" + rowKktp + ',"Tuntas","Remedial"),"")'
          };
        }
      } else {
        cellRata.value = null;
        r.getCell(colKet).value = "";
      }

      for (let c = 1; c <= colKet; c++) {
        const cell = r.getCell(c);
        cell.font = { name: "Calibri", size: 10, bold: c === colRata || c === 3, color: { argb: "FF0F172A" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fillBg } };
        cell.border = gayaBorderTipis_();
        cell.alignment = { vertical: "middle", horizontal: c === 3 ? "left" : "center" };
      }
      r.height = 20;
    });

    const lastRow = firstRow + siswaList.length - 1;
    if (siswaList.length > 0 && kolomFinal.length > 0) {
      const statusRange = colToLetter_(colKet) + firstRow + ":" + colToLetter_(colKet) + lastRow;
      const statDefs = [
        { label: "Rata-rata Kelas", fn: "AVERAGE", fmt: "0.0" },
        { label: "Nilai Tertinggi", fn: "MAX", fmt: "0.##" },
        { label: "Nilai Terendah", fn: "MIN", fmt: "0.##" },
        { label: "Jumlah Tuntas", fn: "TUNTAS", fmt: "0" },
        { label: "Jumlah Remedial", fn: "REM", fmt: "0" }
      ];

      statDefs.forEach(function (st, sIdx) {
        const rNum = lastRow + 1 + sIdx;
        const r = ws.getRow(rNum);
        ws.mergeCells("A" + rNum + ":D" + rNum);
        r.getCell(1).value = st.label;

        for (let c = colStartNilai; c <= colRata; c++) {
          const colL = colToLetter_(c);
          const range = colL + firstRow + ":" + colL + lastRow;
          const cell = r.getCell(c);
          if (st.fn === "TUNTAS") {
            cell.value = c === colRata
              ? { formula: 'COUNTIF(' + statusRange + ',"Tuntas")' }
              : { formula: 'COUNTIF(' + range + ',">="&' + colL + "$" + rowKktp + ")" };
          } else if (st.fn === "REM") {
            cell.value = c === colRata
              ? { formula: 'COUNTIF(' + statusRange + ',"Remedial")' }
              : { formula: 'COUNTIF(' + range + ',"<"&' + colL + "$" + rowKktp + ")" };
          } else {
            cell.value = { formula: "IFERROR(ROUND(" + st.fn + "(" + range + '),1),"")' };
          }
          cell.numFmt = st.fmt;
        }

        for (let c = 1; c <= colKet; c++) {
          const cell = r.getCell(c);
          cell.font = { name: "Calibri", size: 9, bold: true, color: { argb: "FF065F46" } };
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFECFDF5" } };
          cell.border = gayaBorderTipis_();
          cell.alignment = { vertical: "middle", horizontal: c <= 4 ? "right" : "center" };
        }
        r.height = 19;
      });

      kolomFinal.forEach(function (_, kIdx) {
        const colL = colToLetter_(colStartNilai + kIdx);
        tambahConditionalKktpRef_(ws, colL + firstRow + ":" + colL + lastRow, colL + "$" + rowKktp);
      });
      const colRataL = colToLetter_(colRata);
      tambahConditionalKktpRef_(ws, colRataL + firstRow + ":" + colRataL + lastRow, colRataL + "$" + rowKktp);
      tambahConditionalStatus_(ws, statusRange, "Remedial");
    }

    const widths = [6, 15, 32, 7];
    kolomFinal.forEach(function (k) { widths.push(Math.max(13, Math.min(22, k.label.length + 4))); });
    widths.push(12, 12);
    ws.columns = widths.map(function (w) { return { width: w }; });
    terapkanCetakLandscape_(ws);
  }

  function bangunSheetRiwayat_(wb, opsi) {
    const ws = wb.addWorksheet("Riwayat_Mentah", {
      views: [{ state: "frozen", ySplit: 4, showGridLines: true }]
    });

    const targetKelasKey = normKelas_(dataMatriksAktif.kelas);
    const rows = (Array.isArray(dataRekapAktif) ? dataRekapAktif : []).filter(function (r) {
      return !targetKelasKey || normKelas_(r.kelas_siswa) === targetKelasKey;
    });

    const header = [
      "Waktu", "NISN", "Nama Siswa", "Kelas", "Judul Kuis", "Kode Mapel",
      "Mapel Baku", "Kategori RDM", "Benar", "Total Soal", "Nilai",
      "Percobaan Ke", "Sumber", "Semester / TA", "Status Kirim"
    ];

    tambahHeaderJudul_(
      ws,
      header.length,
      "RIWAYAT KIRIMAN NILAI - " + formatKelasRdm_(dataMatriksAktif.kelas),
      opsi.madrasah + " • Total Baris: " + rows.length
    );

    const hRow = ws.getRow(4);
    header.forEach(function (teks, idx) {
      const cell = hRow.getCell(idx + 1);
      cell.value = teks;
      cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B6E4F" } };
      cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
      cell.border = gayaBorderHeader_();
    });
    hRow.height = 24;

    if (rows.length === 0) {
      ws.mergeCells("A5:" + colToLetter_(header.length) + "5");
      const emptyCell = ws.getCell("A5");
      emptyCell.value = "Belum ada riwayat kiriman nilai untuk kelas ini.";
      emptyCell.font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF64748B" } };
      emptyCell.alignment = { vertical: "middle", horizontal: "center" };
      ws.getRow(5).height = 24;
    } else {
      rows.forEach(function (rData, idx) {
        const r = ws.getRow(5 + idx);
        const fillBg = idx % 2 === 1 ? "FFF8FAFC" : "FFFFFFFF";
        const vals = [
          rData.waktu || "",
          bersihkanNisn_(rData.nisn),
          rData.nama_siswa || "",
          rData.kelas_siswa || "",
          rData.judul_kuis || "",
          rData.kode_mapel || "",
          rData.mapel_baku || "",
          rData.kategori_rdm || "",
          angkaAtauNull_(rData.benar),
          angkaAtauNull_(rData.total_soal),
          angkaAtauNull_(rData.nilai),
          angkaAtauNull_(rData.percobaan_ke),
          rData.sumber || "",
          rData.ta_semester || "",
          rData.status_kirim || ""
        ];
        vals.forEach(function (v, cIdx) {
          const cell = r.getCell(cIdx + 1);
          cell.value = v;
          if (cIdx === 1) cell.numFmt = "@";
          cell.font = { name: "Calibri", size: 9, color: { argb: "FF0F172A" } };
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fillBg } };
          cell.border = gayaBorderTipis_();
          cell.alignment = { vertical: "middle", horizontal: (cIdx === 2 || cIdx === 4 || cIdx === 6) ? "center" : "left" };
        });
        r.height = 19;
      });
    }

    ws.columns = [
      { width: 18 }, { width: 14 }, { width: 26 }, { width: 10 }, { width: 32 },
      { width: 11 }, { width: 20 }, { width: 14 }, { width: 8 }, { width: 10 },
      { width: 9 }, { width: 12 }, { width: 11 }, { width: 16 }, { width: 18 }
    ];
    terapkanCetakLandscape_(ws);
  }

  function siapkanDaftarItemSumatif_(opsi, kolomLm, modeSemua) {
    const paketSumatif = bangunOpsiSumatif_(kolomLm, opsi);
    if (modeSemua || opsi.pilihLmVal === "SEMUA") {
      if (paketSumatif.grup.length > 0) return paketSumatif.grup;
      if (paketSumatif.individu.length > 0) return paketSumatif.individu;
      return [{
        value: "__tpl__LM1",
        namaPendek: "1",
        label: "",
        materi_rdm: opsi.materiKustom || "",
        kelompok: opsi.kelompokAktif,
        sumberKolom: [{ key: "__tpl__LM1", label: "", kelompok: opsi.kelompokAktif, kktpServer: null, kosong: true }]
      }];
    }
    const pilihan = paketSumatif.semua.find(function (x) {
      return x.value === opsi.pilihLmVal;
    });
    if (pilihan) return [pilihan];
    if (paketSumatif.semua.length === 1) return [paketSumatif.semua[0]];
    throw new Error("Pilih satu kuis atau kelompok SLM terlebih dahulu.");
  }

  function buatWorkbookSumatif_(ExcelJS, opsi, kolomLm, modeSemua) {
    const wb = new ExcelJS.Workbook();
    wb.creator = (rekapGuruMeta && rekapGuruMeta.nama) || "LP Maarif NU Silanggaya";
    wb.created = new Date();
    wb.calcProperties.fullCalcOnLoad = true;

    const daftarItem = siapkanDaftarItemSumatif_(opsi, kolomLm, modeSemua);
    daftarItem.forEach(function (item, idx) {
      const materi = (daftarItem.length === 1 && opsi.materiKustom)
        ? opsi.materiKustom
        : (item.materi_rdm || "");
      const infoKktp = resolveKktpOpsiSumatif_(item, opsi);
      bangunSheetRdmStandar_(wb, {
        jenis: "sumatif",
        sheetName: String(idx + 1),
        namaPenilaian: idx + 1,
        materi: materi,
        kktp: infoKktp.nilai,
        opsiItem: item
      });
    });
    return wb;
  }

  function buatWorkbookSas_(ExcelJS, opsi, kolomSas) {
    const wb = new ExcelJS.Workbook();
    wb.creator = (rekapGuruMeta && rekapGuruMeta.nama) || "LP Maarif NU Silanggaya";
    wb.created = new Date();
    wb.calcProperties.fullCalcOnLoad = true;

    bangunSheetRdmStandar_(wb, {
      jenis: "sas",
      sheetName: "PAS",
      namaPenilaian: "PAS",
      kktp: opsi.kktpAktif,
      kolomSas: kolomSas
    });
    return wb;
  }

  async function jalankanEksporExcelRdm_() {
    const errBox = document.getElementById("rdmExError");
    const btn = document.getElementById("rdmExUnduh");
    errBox.style.display = "none";

    const opsiAwal = bacaOpsiUi_();
    if (opsiAwal.isWali && isPaketRdmPerMapel_(opsiAwal.paket)) {
      errBox.textContent = "Pilih satu mata pelajaran pada filter utama lalu klik Muat Matriks terlebih dahulu sebelum mengekspor format RDM.";
      errBox.style.display = "block";
      return;
    }

    try {
      if (opsiAwal.isWali) {
        validasiInputKktp_("rdmExKktpUmum", "KKTP Mapel Umum", true);
        validasiInputKktp_("rdmExKktpPai", "KKTP Mapel PAI", true);
      } else if (opsiAwal.paket !== "rdm_sas_saja") {
        if (opsiAwal.adaFilterMapel) {
          if (opsiAwal.kelompokAktif === "PAI") {
            validasiInputKktp_("rdmExKktpPai", "KKTP Mapel PAI", true);
            validasiInputKktp_("rdmExKktpUmum", "KKTP Mapel Umum", false);
          } else {
            validasiInputKktp_("rdmExKktpUmum", "KKTP Mapel Umum", true);
            validasiInputKktp_("rdmExKktpPai", "KKTP Mapel PAI", false);
          }
        } else {
          validasiInputKktp_("rdmExKktpUmum", "KKTP Mapel Umum", true);
          validasiInputKktp_("rdmExKktpPai", "KKTP Mapel PAI", true);
        }
      }
    } catch (errValidasi) {
      errBox.textContent = errValidasi.message;
      errBox.style.display = "block";
      return;
    }

    const opsi = bacaOpsiUi_();
    const isWali = opsi.isWali;
    const tplInput = document.getElementById("rdmExTplFile");
    const fileTpl = (!isWali && (opsi.paket === "rdm_sumatif_saja" || opsi.paket === "rdm_sas_saja") &&
      tplInput && tplInput.files && tplInput.files[0]) ? tplInput.files[0] : null;

    btn.disabled = true;
    btn.textContent = "Menyiapkan Excel...";

    try {
      const ExcelJS = await muatExcelJS_();
      const kolomFinal = siapkanKolomFinal_(opsi);
      if (kolomFinal.length === 0) {
        throw new Error("Tidak ada kolom penilaian yang cocok dengan filter semester atau kategori saat ini.");
      }

      const kolomLm = kolomFinal.filter(function (k) { return !isKolomSas_(k); });
      const kolomSas = kolomFinal.filter(function (k) { return isKolomSas_(k); });
      const kelasRdm = formatKelasRdm_(dataMatriksAktif.kelas);
      const namaMapel = mapelLabelDariUi_();

      if (fileTpl) {
        const hasil = await isiKeTemplateRdm_(ExcelJS, fileTpl, opsi, kolomLm, kolomSas);
        document.getElementById("rdmExOverlay").classList.remove("aktif");
        if (typeof tampilkanNotifPanel_ === "function") {
          const bagian = [
            "File " + hasil.namaFile + " siap diunggah ke RDM",
            "Cocok via NISN: " + hasil.cocokNisn,
            "Cocok via Nama: " + hasil.cocokNama,
            "Nilai terisi: " + hasil.terisi,
            "Tanpa skor: " + hasil.tanpaSkor
          ];
          if (hasil.kktpDitulis !== null) {
            bagian.push("KKTP C5: " + hasil.kktpDitulis + " (" + hasil.sumberKktp + ")");
          }
          if (hasil.namaAmbigu.length) bagian.push("Nama ganda dilewati: " + hasil.namaAmbigu.join(", "));
          if (hasil.belumCocok.length) bagian.push("Belum cocok: " + hasil.belumCocok.join(", "));
          tampilkanNotifPanel_(bagian.join(" • "), false);
        }
        return;
      }

      if (isWali) {
        const wb = new ExcelJS.Workbook();
        wb.creator = (rekapGuruMeta && rekapGuruMeta.nama) || "LP Maarif NU Silanggaya";
        wb.created = new Date();
        wb.calcProperties.fullCalcOnLoad = true;

        if (opsi.paket === "lengkap") {
          bangunSheetIdentitas_(wb, opsi, kolomFinal);
          bangunSheetRekapWali_(wb, opsi, kolomFinal);
          bangunSheetMatriks_(wb, opsi, kolomFinal);
          bangunSheetRiwayat_(wb, opsi);
        } else if (opsi.paket === "matriks_saja") {
          bangunSheetMatriks_(wb, opsi, kolomFinal);
        } else {
          bangunSheetRekapWali_(wb, opsi, kolomFinal);
        }
        const namaFile = bersihkanNamaFile_("rdm-leger-wali-kelas-" + kelasRdm + "-" + (dataMatriksAktif.ta || "ta")) + ".xlsx";
        await unduhWorkbookExcel_(wb, namaFile);
        document.getElementById("rdmExOverlay").classList.remove("aktif");
        if (typeof tampilkanNotifPanel_ === "function") {
          tampilkanNotifPanel_("File Excel " + namaFile + " berhasil diunduh.", false);
        }
        return;
      }

      if (opsi.paket === "rdm_sumatif_saja") {
        const wbSum = buatWorkbookSumatif_(ExcelJS, opsi, kolomLm, false);
        const namaFile = bersihkanNamaFileRdm_("Nilai Sumatif-" + kelasRdm + "-" + namaMapel) + ".xlsx";
        await unduhWorkbookExcel_(wbSum, namaFile);
        document.getElementById("rdmExOverlay").classList.remove("aktif");
        if (typeof tampilkanNotifPanel_ === "function") {
          tampilkanNotifPanel_("File " + namaFile + " format RDM berhasil diunduh.", false);
        }
      } else if (opsi.paket === "rdm_sas_saja") {
        const wbSas = buatWorkbookSas_(ExcelJS, opsi, kolomSas);
        const namaFile = bersihkanNamaFileRdm_("Nilai SAS-" + kelasRdm + "-" + namaMapel) + ".xlsx";
        await unduhWorkbookExcel_(wbSas, namaFile);
        document.getElementById("rdmExOverlay").classList.remove("aktif");
        if (typeof tampilkanNotifPanel_ === "function") {
          tampilkanNotifPanel_("File " + namaFile + " format RDM berhasil diunduh.", false);
        }
      } else if (opsi.paket === "rdm_lm_sas") {
        const wbSum = buatWorkbookSumatif_(ExcelJS, opsi, kolomLm, true);
        const namaSum = bersihkanNamaFileRdm_("Nilai Sumatif-" + kelasRdm + "-" + namaMapel) + ".xlsx";
        await unduhWorkbookExcel_(wbSum, namaSum);

        await new Promise(function (resolve) { setTimeout(resolve, 450); });

        const wbSas = buatWorkbookSas_(ExcelJS, opsi, kolomSas);
        const namaSas = bersihkanNamaFileRdm_("Nilai SAS-" + kelasRdm + "-" + namaMapel) + ".xlsx";
        await unduhWorkbookExcel_(wbSas, namaSas);

        document.getElementById("rdmExOverlay").classList.remove("aktif");
        if (typeof tampilkanNotifPanel_ === "function") {
          tampilkanNotifPanel_("2 file format RDM diunduh: " + namaSum + " dan " + namaSas + ".", false);
        }
      } else if (opsi.paket === "lengkap") {
        const wb = new ExcelJS.Workbook();
        wb.creator = (rekapGuruMeta && rekapGuruMeta.nama) || "LP Maarif NU Silanggaya";
        wb.created = new Date();
        wb.calcProperties.fullCalcOnLoad = true;

        bangunSheetIdentitas_(wb, opsi, kolomFinal);
        const daftarItem = siapkanDaftarItemSumatif_(opsi, kolomLm, true);
        daftarItem.forEach(function (item, idx) {
          const infoKktp = resolveKktpOpsiSumatif_(item, opsi);
          bangunSheetRdmStandar_(wb, {
            jenis: "sumatif",
            sheetName: String(idx + 1),
            namaPenilaian: idx + 1,
            materi: (daftarItem.length === 1 && opsi.materiKustom) ? opsi.materiKustom : (item.materi_rdm || ""),
            kktp: infoKktp.nilai,
            opsiItem: item
          });
        });
        bangunSheetRdmStandar_(wb, {
          jenis: "sas",
          sheetName: "PAS",
          namaPenilaian: "PAS",
          kktp: opsi.kktpAktif,
          kolomSas: kolomSas
        });
        bangunSheetRekapAkhirMapel_(wb, opsi, kolomFinal);
        bangunSheetRiwayat_(wb, opsi);

        const namaFile = bersihkanNamaFile_("rdm-lengkap-" + namaMapel + "-" + kelasRdm + "-" + (dataMatriksAktif.ta || "ta")) + ".xlsx";
        await unduhWorkbookExcel_(wb, namaFile);
        document.getElementById("rdmExOverlay").classList.remove("aktif");
        if (typeof tampilkanNotifPanel_ === "function") {
          tampilkanNotifPanel_("File Excel " + namaFile + " berhasil diunduh.", false);
        }
      } else {
        const wb = new ExcelJS.Workbook();
        wb.creator = (rekapGuruMeta && rekapGuruMeta.nama) || "LP Maarif NU Silanggaya";
        wb.created = new Date();
        wb.calcProperties.fullCalcOnLoad = true;

        bangunSheetMatriks_(wb, opsi, kolomFinal);
        const namaFile = bersihkanNamaFile_("rdm-matriks-" + namaMapel + "-" + kelasRdm + "-" + (dataMatriksAktif.ta || "ta")) + ".xlsx";
        await unduhWorkbookExcel_(wb, namaFile);
        document.getElementById("rdmExOverlay").classList.remove("aktif");
        if (typeof tampilkanNotifPanel_ === "function") {
          tampilkanNotifPanel_("File Excel " + namaFile + " berhasil diunduh.", false);
        }
      }
    } catch (err) {
      errBox.textContent = err.message || "Gagal membuat file Excel.";
      errBox.style.display = "block";
    } finally {
      perbaruiInfoMode_();
    }
  }

  window.bukaEksporExcelRdm_ = async function () {
    if (typeof sembunyikanNotifPanel_ === "function") sembunyikanNotifPanel_();

    if (!dataMatriksAktif || !Array.isArray(dataMatriksAktif.matriks) || dataMatriksAktif.matriks.length === 0) {
      const kelasSelect = document.getElementById("matriksKelas");
      if (kelasSelect && kelasSelect.value && typeof muatMatriksRdm_ === "function") {
        await muatMatriksRdm_();
      }
    }

    if (!dataMatriksAktif || !Array.isArray(dataMatriksAktif.matriks) || dataMatriksAktif.matriks.length === 0) {
      if (typeof tampilkanErrorPanel_ === "function") {
        tampilkanErrorPanel_("Pilih kelas lalu klik Muat Matriks terlebih dahulu sebelum mengekspor Excel RDM.");
      }
      return;
    }

    buatModalEkspor_();

    const konteksBaru = kunciKonteksAktif_();
    const konteksBerubah = konteksBaru !== konteksModalTerakhir;
    konteksModalTerakhir = konteksBaru;

    const isWali = dataMatriksAktif.mode === "wali";
    const selPaket = document.getElementById("rdmExPaket");
    const optWaliLeger = selPaket.querySelector('option[value="wali_leger"]');
    if (optWaliLeger) {
      optWaliLeger.hidden = !isWali;
      optWaliLeger.disabled = !isWali;
    }

    if (konteksBerubah) {
      kktpUmumDiubah = false;
      kktpPaiDiubah = false;
      const matEl = document.getElementById("rdmExMateri");
      if (matEl) matEl.value = "";
      const selLm = document.getElementById("rdmExLmPilih");
      if (selLm) {
        selLm.innerHTML = "";
        selLm.value = "";
      }
      if (!isWali && selPaket.value === "wali_leger") {
        selPaket.value = "rdm_sumatif_saja";
      }
    }

    const tplInput = document.getElementById("rdmExTplFile");
    if (tplInput) tplInput.value = "";

    perbaruiPilihanSemester_();
    sinkronkanInputKktp_(konteksBerubah);
    perbaruiPilihanLm_();
    sinkronkanInputKktp_(false);
    perbaruiInfoMode_();
    document.getElementById("rdmExError").style.display = "none";
    document.getElementById("rdmExOverlay").classList.add("aktif");
  };
})();
