/**
 * Modul Ekspor Excel RDM (.xlsx) - Fase 4
 * LP Maarif NU Silanggaya
 * Membutuhkan ExcelJS 4.x (dimuat otomatis dari CDN bila belum tersedia).
 */
(function () {
  "use strict";

  const EXCELJS_CDN = "https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js";

  const MAPEL_TEMPLATE_JENJANG = {
    MI: [
      { key: "QH", label: "Al-Qur'an Hadis" },
      { key: "AA", label: "Akidah Akhlak" },
      { key: "FIK", label: "Fikih" },
      { key: "SKI", label: "SKI" },
      { key: "BAR", label: "Bahasa Arab" },
      { key: "PP", label: "Pendidikan Pancasila" },
      { key: "BIND", label: "Bahasa Indonesia" },
      { key: "MTK", label: "Matematika" },
      { key: "IPAS", label: "IPAS" },
      { key: "BING", label: "Bahasa Inggris" },
      { key: "PJOK", label: "PJOK" },
      { key: "SBD", label: "Seni Budaya" }
    ],
    MTs: [
      { key: "QH", label: "Al-Qur'an Hadis" },
      { key: "AA", label: "Akidah Akhlak" },
      { key: "FIK", label: "Fikih" },
      { key: "SKI", label: "SKI" },
      { key: "BAR", label: "Bahasa Arab" },
      { key: "PP", label: "Pendidikan Pancasila" },
      { key: "BIND", label: "Bahasa Indonesia" },
      { key: "MTK", label: "Matematika" },
      { key: "IPA", label: "IPA" },
      { key: "IPS", label: "IPS" },
      { key: "BING", label: "Bahasa Inggris" },
      { key: "PJOK", label: "PJOK" },
      { key: "SBD", label: "Seni Budaya" },
      { key: "INF", label: "Informatika" }
    ],
    MA: [
      { key: "QH", label: "Al-Qur'an Hadis" },
      { key: "AA", label: "Akidah Akhlak" },
      { key: "FIK", label: "Fikih" },
      { key: "SKI", label: "SKI" },
      { key: "BAR", label: "Bahasa Arab" },
      { key: "PP", label: "Pendidikan Pancasila" },
      { key: "BIND", label: "Bahasa Indonesia" },
      { key: "MTK", label: "Matematika" },
      { key: "BING", label: "Bahasa Inggris" },
      { key: "PJOK", label: "PJOK" },
      { key: "SBD", label: "Seni Budaya" },
      { key: "SEJ", label: "Sejarah" },
      { key: "INF", label: "Informatika" }
    ]
  };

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

  function angkaAtauNull_(val) {
    if (val === null || val === undefined || val === "") return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  }

  function bersihkanNamaFile_(teks) {
    return String(teks || "rekap-rdm")
      .replace(/[\\/:*?"<>|]+/g, "-")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase();
  }

  function deteksiJenjangDariKelas_(kelas) {
    const n = parseInt(normalisasiKelasUi_(kelas), 10);
    if (!Number.isFinite(n)) return "MTs";
    if (n <= 6) return "MI";
    if (n <= 9) return "MTs";
    return "MA";
  }

  function labelAturanSkor_(aturan) {
    const peta = {
      tertinggi: "Nilai Tertinggi",
      pertama: "Percobaan Pertama",
      terakhir: "Percobaan Terakhir",
      remedial_kktp: "Remedial Maksimal KKTP"
    };
    return peta[aturan] || aturan || "Nilai Tertinggi";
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
        max-width: 540px;
        border-radius: 14px;
        overflow: hidden;
        box-shadow: 0 24px 48px rgba(0, 0, 0, 0.28);
      }
      .rdm-ex-head {
        background: #0b6e4f;
        color: #ffffff;
        padding: 14px 18px;
        display: flex;
        justify-content: space-between;
        align-items: center;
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
      .rdm-ex-body { padding: 16px 18px; display: grid; gap: 12px; }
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
      .rdm-ex-input {
        width: 100%;
        box-sizing: border-box;
        padding: 8px 10px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        font-size: 0.88rem;
        color: #0f172a;
        background: #ffffff;
      }
      .rdm-ex-input:focus {
        outline: none;
        border-color: #0b6e4f;
        box-shadow: 0 0 0 3px rgba(11, 110, 79, 0.14);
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
          '<div class="rdm-ex-field">' +
            '<label for="rdmExMadrasah">Nama Satuan Pendidikan</label>' +
            '<input id="rdmExMadrasah" type="text" class="rdm-ex-input" value="LP Maarif NU Silanggaya" />' +
          '</div>' +
          '<div class="rdm-ex-grid">' +
            '<div class="rdm-ex-field">' +
              '<label for="rdmExPaket">Isi File Excel</label>' +
              '<select id="rdmExPaket" class="rdm-ex-input">' +
                '<option value="lengkap">Paket Lengkap (Identitas, Matriks, RDM, Riwayat)</option>' +
                '<option value="rdm_saja">Hanya Sheet Rekap / Impor RDM</option>' +
                '<option value="matriks_saja">Hanya Sheet Matriks</option>' +
              '</select>' +
            '</div>' +
            '<div class="rdm-ex-field">' +
              '<label for="rdmExKktp">KKTP Default</label>' +
              '<input id="rdmExKktp" type="number" min="0" max="100" class="rdm-ex-input" value="75" />' +
            '</div>' +
          '</div>' +
          '<div class="rdm-ex-grid" id="rdmExBobotWrap">' +
            '<div class="rdm-ex-field">' +
              '<label for="rdmExBobotLm">Bobot Sumatif LM (%)</label>' +
              '<input id="rdmExBobotLm" type="number" min="0" max="100" class="rdm-ex-input" value="60" />' +
            '</div>' +
            '<div class="rdm-ex-field">' +
              '<label for="rdmExBobotSas">Bobot SAS / PAS (%)</label>' +
              '<input id="rdmExBobotSas" type="number" min="0" max="100" class="rdm-ex-input" value="40" />' +
            '</div>' +
          '</div>' +
          '<label class="rdm-ex-check">' +
            '<input id="rdmExTemplateKosong" type="checkbox" checked />' +
            '<span>Sertakan kolom kosong LM/SAS atau Mapel otomatis bila nilai pada kelas ini belum tersedia, agar file tetap siap diisi di Excel.</span>' +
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

  function siapkanKolomFinal_(opsi) {
    const sumber = Array.isArray(dataMatriksAktif.kolom) ? dataMatriksAktif.kolom : [];
    const kktpDef = opsi.kktp;

    if (sumber.length > 0) {
      return sumber.map(function (c) {
        return {
          key: c.key,
          label: c.label || c.key,
          kategori_rdm: String(c.kategori_rdm || "").toUpperCase(),
          kktp: angkaAtauNull_(c.kktp) !== null ? Number(c.kktp) : kktpDef,
          kosong: false
        };
      });
    }

    if (!opsi.templateKosong) return [];

    if (dataMatriksAktif.mode === "wali") {
      const jenjang = deteksiJenjangDariKelas_(dataMatriksAktif.kelas);
      const daftar = MAPEL_TEMPLATE_JENJANG[jenjang] || MAPEL_TEMPLATE_JENJANG.MTs;
      return daftar.map(function (m) {
        return { key: "__tpl__" + m.key, label: m.label, kategori_rdm: "MAPEL", kktp: kktpDef, kosong: true };
      });
    }

    return [
      { key: "__tpl__LM1", label: "LM 1", kategori_rdm: "SUMATIF_LM", kktp: kktpDef, kosong: true },
      { key: "__tpl__LM2", label: "LM 2", kategori_rdm: "SUMATIF_LM", kktp: kktpDef, kosong: true },
      { key: "__tpl__LM3", label: "LM 3", kategori_rdm: "SUMATIF_LM", kktp: kktpDef, kosong: true },
      { key: "__tpl__LM4", label: "LM 4", kategori_rdm: "SUMATIF_LM", kktp: kktpDef, kosong: true },
      { key: "__tpl__SAS", label: "SAS", kategori_rdm: "SAS", kktp: kktpDef, kosong: true }
    ];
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
      bottom: { style: "medium", color: { argb: "FF064E3B" } },
      right: { style: "thin", color: { argb: "FF08543C" } }
    };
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

  function tambahHeaderJudul_(ws, jumlahKolom, judul, subJudul) {
    const colAkhir = colToLetter_(Math.max(jumlahKolom, 4));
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

  function tambahConditionalKktp_(ws, ref, kktp) {
    if (!ref) return;
    ws.addConditionalFormatting({
      ref: ref,
      rules: [
        {
          type: "cellIs",
          operator: "lessThan",
          formulae: [kktp],
          style: {
            fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFFEE2E2" } },
            font: { color: { argb: "FF991B1B" }, bold: true }
          }
        }
      ]
    });
  }

  function bangunSheetIdentitas_(wb, opsi, kolomFinal) {
    const ws = wb.addWorksheet("Identitas", { views: [{ showGridLines: true }] });
    tambahHeaderJudul_(
      ws,
      3,
      "REKAPITULASI NILAI & TEMPLATE RDM",
      opsi.madrasah + " • " + (dataMatriksAktif.kelas || "-") + (dataMatriksAktif.ta ? " • TA " + dataMatriksAktif.ta : "")
    );

    const tglUnduh = new Date().toLocaleString("id-ID", {
      day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit"
    });
    const modeLabel = dataMatriksAktif.mode === "wali" ? "Rekap Wali Kelas (Lintas Mapel)" : "Rekap Mata Pelajaran";
    const infoBaris = [
      ["Satuan Pendidikan", opsi.madrasah],
      ["Jenjang / Kelas", deteksiJenjangDariKelas_(dataMatriksAktif.kelas) + " / " + (dataMatriksAktif.kelas || "-")],
      ["Mode Rekap", modeLabel],
      ["Nama Guru / Wali Kelas", (rekapGuruMeta && rekapGuruMeta.nama) || "-"],
      ["Semester / Tahun Ajaran", dataMatriksAktif.ta || "-"],
      ["Aturan Agregasi Skor", labelAturanSkor_(dataMatriksAktif.aturan)],
      ["KKTP Default", opsi.kktp],
      ["Bobot Nilai Akhir (Mode Mapel)", "Sumatif LM " + opsi.bobotLm + "% + SAS " + opsi.bobotSas + "%"],
      ["Jumlah Siswa", dataMatriksAktif.matriks.length],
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
    ws.mergeCells("A" + catRow + ":C" + catRow);
    const cat = ws.getCell("A" + catRow);
    cat.value = "Catatan: Kolom NISN diformat sebagai teks (@) agar angka nol di depan tidak hilang saat disalin atau diimpor ke RDM. Sel merah muda menandakan nilai di bawah KKTP.";
    cat.font = { name: "Calibri", size: 9, italic: true, color: { argb: "FF334155" } };
    cat.alignment = { wrapText: true, vertical: "middle" };
    ws.getRow(catRow).height = 30;

    ws.columns = [{ width: 6 }, { width: 32 }, { width: 46 }];
    terapkanCetakLandscape_(ws);
  }

  function bangunSheetMatriks_(wb, opsi, kolomFinal) {
    const ws = wb.addWorksheet("Matriks_RDM", {
      views: [{ state: "frozen", xSplit: 3, ySplit: 4, showGridLines: true }]
    });

    const siswaList = dataMatriksAktif.matriks;
    const colStartNilai = 5;
    const colEndNilai = colStartNilai + kolomFinal.length - 1;
    const colRata = kolomFinal.length > 0 ? colEndNilai + 1 : 5;
    const colKet = colRata + 1;

    tambahHeaderJudul_(
      ws,
      colKet,
      "MATRIKS NILAI " + (dataMatriksAktif.mode === "wali" ? "WALI KELAS" : "MATA PELAJARAN") + " - " + (dataMatriksAktif.kelas || ""),
      opsi.madrasah + " • TA " + (dataMatriksAktif.ta || "-") + " • KKTP " + opsi.kktp + " • " + labelAturanSkor_(dataMatriksAktif.aturan)
    );

    const header = ["No", "NISN", "Nama Siswa", "Kelas"]
      .concat(kolomFinal.map(function (c) { return c.label; }))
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
    hRow.height = 30;

    const firstRow = 5;
    siswaList.forEach(function (s, idx) {
      const rowNum = firstRow + idx;
      const r = ws.getRow(rowNum);
      const fillBg = idx % 2 === 1 ? "FFF8FAFC" : "FFFFFFFF";

      r.getCell(1).value = idx + 1;
      const nisnCell = r.getCell(2);
      nisnCell.value = String(s.nisn || "");
      nisnCell.numFmt = "@";
      r.getCell(3).value = s.nama || "";
      r.getCell(4).value = s.kelas || dataMatriksAktif.kelas || "";

      kolomFinal.forEach(function (k, kIdx) {
        const cell = r.getCell(colStartNilai + kIdx);
        const val = k.kosong ? null : angkaAtauNull_(s.nilai ? s.nilai[k.key] : null);
        cell.value = val;
        cell.numFmt = "0.##";
      });

      const cellRata = r.getCell(colRata);
      if (kolomFinal.length > 0) {
        const range = colToLetter_(colStartNilai) + rowNum + ":" + colToLetter_(colEndNilai) + rowNum;
        cellRata.value = { formula: 'IFERROR(ROUND(AVERAGE(' + range + '),1),"")' };
        cellRata.numFmt = "0.0";
      } else {
        cellRata.value = null;
      }

      const cellKet = r.getCell(colKet);
      const refRata = colToLetter_(colRata) + rowNum;
      cellKet.value = {
        formula: 'IF(ISNUMBER(' + refRata + '),IF(' + refRata + ">=" + opsi.kktp + ',"Tuntas","Remedial"),"")'
      };

      for (let c = 1; c <= colKet; c++) {
        const cell = r.getCell(c);
        cell.font = {
          name: "Calibri",
          size: 10,
          bold: c === colRata || c === 3,
          color: { argb: "FF0F172A" }
        };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fillBg } };
        cell.border = gayaBorderTipis_();
        cell.alignment = {
          vertical: "middle",
          horizontal: c === 3 ? "left" : "center"
        };
      }
      r.height = 20;
    });

    const lastRow = firstRow + siswaList.length - 1;
    if (siswaList.length > 0 && kolomFinal.length > 0) {
      const statDefs = [
        { label: "Rata-rata Kelas", fn: "AVERAGE", fmt: "0.0" },
        { label: "Nilai Tertinggi", fn: "MAX", fmt: "0.##" },
        { label: "Nilai Terendah", fn: "MIN", fmt: "0.##" },
        { label: "Jumlah Tuntas (>= " + opsi.kktp + ")", fn: "TUNTAS", fmt: "0" },
        { label: "Jumlah Remedial (< " + opsi.kktp + ")", fn: "REM", fmt: "0" }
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
            cell.value = { formula: 'COUNTIF(' + range + ',">=' + opsi.kktp + '")' };
          } else if (st.fn === "REM") {
            cell.value = { formula: 'COUNTIF(' + range + ',"<' + opsi.kktp + '")' };
          } else {
            cell.value = { formula: 'IFERROR(ROUND(' + st.fn + '(' + range + '),1),"")' };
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

      const refNilai = colToLetter_(colStartNilai) + firstRow + ":" + colToLetter_(colRata) + lastRow;
      tambahConditionalKktp_(ws, refNilai, opsi.kktp);
    }

    if (siswaList.length > 0) {
      const refStatus = colToLetter_(colKet) + firstRow + ":" + colToLetter_(colKet) + lastRow;
      ws.addConditionalFormatting({
        ref: refStatus,
        rules: [
          {
            type: "cellIs",
            operator: "equal",
            formulae: ['"Tuntas"'],
            style: {
              fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFDCFCE7" } },
              font: { color: { argb: "FF166534" }, bold: true }
            }
          },
          {
            type: "cellIs",
            operator: "equal",
            formulae: ['"Remedial"'],
            style: {
              fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFFEF3C7" } },
              font: { color: { argb: "FF92400E" }, bold: true }
            }
          }
        ]
      });
    }

    const widths = [6, 15, 30, 11];
    kolomFinal.forEach(function (k) {
      widths.push(Math.max(12, Math.min(20, k.label.length + 3)));
    });
    widths.push(12, 12);
    ws.columns = widths.map(function (w) { return { width: w }; });
    terapkanCetakLandscape_(ws);
  }

  function bangunSheetImporRdm_(wb, opsi, kolomFinal) {
    const isWali = dataMatriksAktif.mode === "wali";
    const namaSheet = isWali ? "Rekap_Wali_RDM" : "Impor_RDM_Sumatif";
    const ws = wb.addWorksheet(namaSheet, {
      views: [{ state: "frozen", xSplit: 3, ySplit: 4, showGridLines: true }]
    });

    const siswaList = dataMatriksAktif.matriks;

    if (isWali) {
      const colStart = 4;
      const colEnd = colStart + kolomFinal.length - 1;
      const colRata = kolomFinal.length > 0 ? colEnd + 1 : 4;
      const colJml = colRata + 1;
      const colRem = colJml + 1;
      const colKet = colRem + 1;

      tambahHeaderJudul_(
        ws,
        colKet,
        "REKAPITULASI NILAI RAPOR (RDM) - " + (dataMatriksAktif.kelas || ""),
        opsi.madrasah + " • TA " + (dataMatriksAktif.ta || "-") + " • KKTP " + opsi.kktp
      );

      const header = ["No", "NISN", "Nama Siswa"]
        .concat(kolomFinal.map(function (c) { return c.label; }))
        .concat(["Rata-rata", "Mapel Terisi", "Mapel < KKTP", "Status"]);

      const hRow = ws.getRow(4);
      header.forEach(function (teks, idx) {
        const cell = hRow.getCell(idx + 1);
        cell.value = teks;
        cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B6E4F" } };
        cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
        cell.border = gayaBorderHeader_();
      });
      hRow.height = 30;

      const firstRow = 5;
      siswaList.forEach(function (s, idx) {
        const rowNum = firstRow + idx;
        const r = ws.getRow(rowNum);
        const fillBg = idx % 2 === 1 ? "FFF8FAFC" : "FFFFFFFF";

        r.getCell(1).value = idx + 1;
        r.getCell(2).value = String(s.nisn || "");
        r.getCell(2).numFmt = "@";
        r.getCell(3).value = s.nama || "";

        kolomFinal.forEach(function (k, kIdx) {
          const val = k.kosong ? null : angkaAtauNull_(s.nilai ? s.nilai[k.key] : null);
          const cell = r.getCell(colStart + kIdx);
          cell.value = val;
          cell.numFmt = "0";
        });

        const range = kolomFinal.length > 0
          ? colToLetter_(colStart) + rowNum + ":" + colToLetter_(colEnd) + rowNum
          : "";
        r.getCell(colRata).value = range ? { formula: 'IFERROR(ROUND(AVERAGE(' + range + '),1),"")' } : null;
        r.getCell(colRata).numFmt = "0.0";
        r.getCell(colJml).value = range ? { formula: 'COUNT(' + range + ')' } : 0;
        r.getCell(colRem).value = range ? { formula: 'COUNTIF(' + range + ',"<' + opsi.kktp + '")' } : 0;
        const refR = colToLetter_(colRata) + rowNum;
        r.getCell(colKet).value = {
          formula: 'IF(ISNUMBER(' + refR + '),IF(' + refR + ">=" + opsi.kktp + ',"Tuntas","Perlu Remedial"),"")'
        };

        for (let c = 1; c <= colKet; c++) {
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
        tambahConditionalKktp_(ws, colToLetter_(colStart) + firstRow + ":" + colToLetter_(colRata) + lastRow, opsi.kktp);
      }

      const widths = [6, 15, 30];
      kolomFinal.forEach(function (k) { widths.push(Math.max(12, Math.min(20, k.label.length + 3))); });
      widths.push(12, 12, 13, 15);
      ws.columns = widths.map(function (w) { return { width: w }; });
      terapkanCetakLandscape_(ws);
      return;
    }

    // Mode Mapel: pisahkan Sumatif LM dan SAS sesuai format kerja RDM
    const kolomLm = kolomFinal.filter(function (k) { return k.kategori_rdm !== "SAS"; });
    const kolomSas = kolomFinal.filter(function (k) { return k.kategori_rdm === "SAS"; });
    const urutKolom = kolomLm.concat(kolomSas);

    const colStartLm = 4;
    const colEndLm = colStartLm + kolomLm.length - 1;
    const colStartSas = colStartLm + kolomLm.length;
    const colEndSas = colStartSas + kolomSas.length - 1;

    const colRataLm = 4 + urutKolom.length;
    const colRataSas = colRataLm + 1;
    const colNilaiAkhir = colRataSas + 1;
    const colKet = colNilaiAkhir + 1;

    const wLm = (opsi.bobotLm / 100).toFixed(2);
    const wSas = (opsi.bobotSas / 100).toFixed(2);

    tambahHeaderJudul_(
      ws,
      colKet,
      "TEMPLATE IMPOR NILAI RDM (SUMATIF LM & SAS) - " + (dataMatriksAktif.kelas || ""),
      opsi.madrasah + " • TA " + (dataMatriksAktif.ta || "-") + " • Bobot LM " + opsi.bobotLm + "% / SAS " + opsi.bobotSas + "% • KKTP " + opsi.kktp
    );

    const header = ["No", "NISN", "Nama Siswa"]
      .concat(urutKolom.map(function (c) { return c.label; }))
      .concat(["Rata-rata LM", "Nilai SAS", "Nilai Akhir", "Keterangan"]);

    const hRow = ws.getRow(4);
    header.forEach(function (teks, idx) {
      const cell = hRow.getCell(idx + 1);
      cell.value = teks;
      cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B6E4F" } };
      cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
      cell.border = gayaBorderHeader_();
    });
    hRow.height = 30;

    const firstRow = 5;
    siswaList.forEach(function (s, idx) {
      const rowNum = firstRow + idx;
      const r = ws.getRow(rowNum);
      const fillBg = idx % 2 === 1 ? "FFF8FAFC" : "FFFFFFFF";

      r.getCell(1).value = idx + 1;
      r.getCell(2).value = String(s.nisn || "");
      r.getCell(2).numFmt = "@";
      r.getCell(3).value = s.nama || "";

      urutKolom.forEach(function (k, kIdx) {
        const val = k.kosong ? null : angkaAtauNull_(s.nilai ? s.nilai[k.key] : null);
        const cell = r.getCell(colStartLm + kIdx);
        cell.value = val;
        cell.numFmt = "0";
      });

      const cellLm = r.getCell(colRataLm);
      if (kolomLm.length > 0) {
        const rngLm = colToLetter_(colStartLm) + rowNum + ":" + colToLetter_(colEndLm) + rowNum;
        cellLm.value = { formula: 'IFERROR(ROUND(AVERAGE(' + rngLm + '),1),"")' };
        cellLm.numFmt = "0.0";
      } else {
        cellLm.value = null;
      }

      const cellSas = r.getCell(colRataSas);
      if (kolomSas.length > 0) {
        const rngSas = colToLetter_(colStartSas) + rowNum + ":" + colToLetter_(colEndSas) + rowNum;
        cellSas.value = { formula: 'IFERROR(ROUND(AVERAGE(' + rngSas + '),1),"")' };
        cellSas.numFmt = "0.0";
      } else {
        cellSas.value = null;
      }

      const refLm = colToLetter_(colRataLm) + rowNum;
      const refSas = colToLetter_(colRataSas) + rowNum;
      const cellNa = r.getCell(colNilaiAkhir);
      cellNa.value = {
        formula:
          'IF(AND(ISNUMBER(' + refLm + '),ISNUMBER(' + refSas + ')),ROUND(' +
          refLm + '*' + wLm + '+' + refSas + '*' + wSas + ',0),IF(ISNUMBER(' +
          refLm + '),ROUND(' + refLm + ',0),IF(ISNUMBER(' + refSas + '),ROUND(' + refSas + ',0),"")))'
      };
      cellNa.numFmt = "0";

      const refNa = colToLetter_(colNilaiAkhir) + rowNum;
      r.getCell(colKet).value = {
        formula: 'IF(ISNUMBER(' + refNa + '),IF(' + refNa + ">=" + opsi.kktp + ',"Tuntas","Remedial"),"")'
      };

      for (let c = 1; c <= colKet; c++) {
        const cell = r.getCell(c);
        cell.font = {
          name: "Calibri",
          size: 10,
          bold: c === 3 || c === colNilaiAkhir,
          color: { argb: "FF0F172A" }
        };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: c === colNilaiAkhir ? "FFECFDF5" : fillBg }
        };
        cell.border = gayaBorderTipis_();
        cell.alignment = { vertical: "middle", horizontal: c === 3 ? "left" : "center" };
      }
      r.height = 20;
    });

    const lastRow = firstRow + siswaList.length - 1;
    if (siswaList.length > 0 && urutKolom.length > 0) {
      tambahConditionalKktp_(ws, colToLetter_(colStartLm) + firstRow + ":" + colToLetter_(colNilaiAkhir) + lastRow, opsi.kktp);
    }

    const widths = [6, 15, 30];
    urutKolom.forEach(function (k) { widths.push(Math.max(11, Math.min(18, k.label.length + 3))); });
    widths.push(13, 12, 13, 13);
    ws.columns = widths.map(function (w) { return { width: w }; });
    terapkanCetakLandscape_(ws);
  }

  function bangunSheetRiwayat_(wb, opsi) {
    const ws = wb.addWorksheet("Riwayat_Mentah", {
      views: [{ state: "frozen", ySplit: 4, showGridLines: true }]
    });

    const targetKelasKey = normalisasiKelasUi_(dataMatriksAktif.kelas);
    const rows = (Array.isArray(dataRekapAktif) ? dataRekapAktif : []).filter(function (r) {
      return !targetKelasKey || normalisasiKelasUi_(r.kelas_siswa) === targetKelasKey;
    });

    const header = [
      "Waktu", "NISN", "Nama Siswa", "Kelas", "Judul Kuis", "Kode Mapel",
      "Mapel Baku", "Kategori RDM", "Benar", "Total Soal", "Nilai",
      "Percobaan Ke", "Sumber", "Semester / TA", "Status Kirim"
    ];

    tambahHeaderJudul_(
      ws,
      header.length,
      "RIWAYAT KIRIMAN NILAI (JEJAK AUDIT) - " + (dataMatriksAktif.kelas || "Semua Kelas"),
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
          String(rData.nisn || ""),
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

  async function jalankanEksporExcelRdm_() {
    const errBox = document.getElementById("rdmExError");
    const btn = document.getElementById("rdmExUnduh");
    errBox.style.display = "none";

    const madrasah = document.getElementById("rdmExMadrasah").value.trim() || "LP Maarif NU Silanggaya";
    const paket = document.getElementById("rdmExPaket").value;
    const kktpRaw = Number(document.getElementById("rdmExKktp").value);
    const kktp = Number.isFinite(kktpRaw) ? Math.max(0, Math.min(100, kktpRaw)) : 75;
    const bobotLm = Math.max(0, Math.min(100, Number(document.getElementById("rdmExBobotLm").value) || 0));
    const bobotSas = 100 - bobotLm;
    const templateKosong = document.getElementById("rdmExTemplateKosong").checked;

    const opsi = { madrasah, paket, kktp, bobotLm, bobotSas, templateKosong };

    btn.disabled = true;
    btn.textContent = "Menyiapkan Excel...";

    try {
      const ExcelJS = await muatExcelJS_();
      const kolomFinal = siapkanKolomFinal_(opsi);

      const wb = new ExcelJS.Workbook();
      wb.creator = (rekapGuruMeta && rekapGuruMeta.nama) || "LP Maarif NU Silanggaya";
      wb.created = new Date();
      wb.calcProperties.fullCalcOnLoad = true;

      if (paket === "lengkap") {
        bangunSheetIdentitas_(wb, opsi, kolomFinal);
        bangunSheetMatriks_(wb, opsi, kolomFinal);
        bangunSheetImporRdm_(wb, opsi, kolomFinal);
        bangunSheetRiwayat_(wb, opsi);
      } else if (paket === "rdm_saja") {
        bangunSheetImporRdm_(wb, opsi, kolomFinal);
      } else {
        bangunSheetMatriks_(wb, opsi, kolomFinal);
      }

      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const namaFile = bersihkanNamaFile_(
        "rdm-" + (dataMatriksAktif.kelas || "kelas") + "-" + dataMatriksAktif.mode + "-" + (dataMatriksAktif.ta || "ta")
      ) + ".xlsx";
      a.href = url;
      a.download = namaFile;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);

      document.getElementById("rdmExOverlay").classList.remove("aktif");
      if (typeof tampilkanNotifPanel_ === "function") {
        tampilkanNotifPanel_("File Excel " + namaFile + " berhasil dibuat dan diunduh.", false);
      }
    } catch (err) {
      errBox.textContent = err.message || "Gagal membuat file Excel.";
      errBox.style.display = "block";
    } finally {
      btn.disabled = false;
      btn.textContent = "Unduh Excel (.xlsx)";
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

    const isWali = dataMatriksAktif.mode === "wali";
    document.getElementById("rdmExBobotWrap").style.display = isWali ? "none" : "grid";
    document.getElementById("rdmExError").style.display = "none";

    const jmlKolom = Array.isArray(dataMatriksAktif.kolom) ? dataMatriksAktif.kolom.length : 0;
    document.getElementById("rdmExRingkas").textContent =
      "Target ekspor: " + (dataMatriksAktif.kelas || "-") +
      " • " + (isWali ? "Mode Wali Kelas" : "Mode Mapel") +
      " • " + dataMatriksAktif.matriks.length + " siswa" +
      " • " + jmlKolom + " kolom nilai terdeteksi" +
      (dataMatriksAktif.ta ? " • TA " + dataMatriksAktif.ta : "") + ".";

    document.getElementById("rdmExOverlay").classList.add("aktif");
  };
})();
