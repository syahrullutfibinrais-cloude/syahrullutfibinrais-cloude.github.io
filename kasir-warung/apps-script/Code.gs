/**
 * KASIR WARUNG — server Google Spreadsheet
 *
 * Cara pasang (sekali saja):
 * 1. Buat Google Spreadsheet baru, beri nama misalnya "Data Kasir Warung".
 * 2. Menu Ekstensi → Apps Script. Hapus isi Code.gs, tempel seluruh kode ini.
 * 3. Ganti KUNCI_RAHASIA di bawah dengan kata unik Anda (jangan dibagikan).
 * 4. Klik Terapkan → Deployment baru → pilih jenis "Aplikasi web".
 *    Jalankan sebagai: Saya. Yang memiliki akses: Siapa saja. Klik Terapkan, izinkan akses.
 * 5. Salin URL yang berakhiran /exec, tempel di aplikasi: menu Akun → Google Spreadsheet,
 *    lalu isi juga kunci rahasia yang sama.
 *
 * Kalau kode ini diubah, terapkan ulang lewat Terapkan → Kelola deployment → Edit → Versi baru.
 */
const KUNCI_RAHASIA = 'ganti-dengan-kunci-anda';
const FOLDER_FOTO = 'Foto Produk Kasir Warung';

const KOLOM = {
  Produk: ['id', 'nama', 'kategori', 'barcode', 'harga_modal', 'harga_jual', 'stok', 'stok_min', 'disembunyikan', 'foto_url', 'diubah', 'satuan', 'satuan_lain'],
  Transaksi: ['id', 'no', 'waktu', 'kasir', 'metode', 'pelanggan', 'subtotal', 'diskon', 'total', 'dibayar', 'kembalian', 'status', 'alasan_batal'],
  DetailTransaksi: ['trx_id', 'no', 'waktu', 'produk_id', 'nama', 'qty', 'harga', 'modal', 'subtotal', 'satuan', 'isi'],
  Pelanggan: ['id', 'nama', 'hp', 'sisa_kasbon', 'diubah'],
  StokMasuk: ['id', 'waktu', 'pemasok', 'oleh', 'produk_id', 'nama', 'qty', 'harga_modal', 'subtotal'],
  StokOpname: ['id', 'waktu', 'oleh', 'produk_id', 'nama', 'stok_tercatat', 'stok_di_rak', 'selisih', 'nilai_selisih'],
  TutupKasir: ['id', 'dibuka', 'dibuka_oleh', 'modal_awal', 'ditutup', 'ditutup_oleh', 'penjualan_tunai', 'bayar_kasbon_tunai', 'uang_masuk', 'uang_keluar', 'seharusnya', 'uang_di_laci', 'selisih', 'qris', 'transfer', 'kasbon_baru', 'jumlah_transaksi', 'catatan']
};

function sheet_(name) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(KOLOM[name]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, KOLOM[name].length).setFontWeight('bold');
  } else if (sh.getLastColumn() < KOLOM[name].length) {
    // versi baru menambah kolom: lengkapi judul kolom di baris pertama
    sh.getRange(1, 1, 1, KOLOM[name].length).setValues([KOLOM[name]]).setFontWeight('bold');
  }
  return sh;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function tgl_(t) { return Utilities.formatDate(new Date(t), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm'); }
function ids_(sh) { const last = sh.getLastRow(); return last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0])) : []; }

// Perbarui baris dengan id sama, atau tambahkan di bawah
function upsert_(name, rows) {
  if (!rows.length) return;
  const sh = sheet_(name); const ids = ids_(sh); const add = [];
  rows.forEach(r => {
    const i = ids.indexOf(String(r[0]));
    if (i >= 0) sh.getRange(i + 2, 1, 1, r.length).setValues([r]);
    else { add.push(r); ids.push(String(r[0])); }
  });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, add[0].length).setValues(add);
}
// Tambah baris di bawah; baris dengan id (kolom pertama) yang sudah ada dilewati,
// jadi kalau aplikasi mengirim ulang data yang sama, tidak ada baris dobel.
function append_(name, rows) {
  if (!rows.length) return;
  const sh = sheet_(name); const known = new Set(ids_(sh));
  rows = rows.filter(r => !known.has(String(r[0])));
  if (!rows.length) return;
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.key !== KUNCI_RAHASIA) return json_({ ok: false, error: 'Kunci rahasia salah' });

    if (d.action === 'sync') {
      upsert_('Produk', (d.products || []).map(p => [p.id, p.name, p.cat, p.barcode || '', p.cost || 0, p.price || 0, p.stock || 0, p.min || 0, p.hidden ? 'ya' : 'tidak', p.imgUrl || '', tgl_(p.updatedAt || Date.now()), p.unit || 'pcs', (p.units || []).map(u => u.name + '=' + u.mult + '@' + (u.price || 0)).join('; ')]));

      const trx = d.trx || [];
      const known = ids_(sheet_('Transaksi'));
      const detail = [];
      trx.forEach(t => { if (known.indexOf(String(t.id)) < 0) t.items.forEach(i => detail.push([t.id, t.no, tgl_(t.time), i.pid || '', i.name, i.qty, i.price, i.cost || 0, i.qty * i.price, i.unit || '', i.mult || 1])); });
      upsert_('Transaksi', trx.map(t => [t.id, t.no, tgl_(t.time), t.cashier, t.method, t.custName || '', t.subtotal, t.discount || 0, t.total, t.paid || 0, t.change || 0, t.void ? 'batal' : 'ok', t.voidReason || '']));
      append_('DetailTransaksi', detail);

      upsert_('Pelanggan', (d.customers || []).map(c => [c.id, c.name, c.phone || '', c.balance || 0, tgl_(Date.now())]));

      const st = [];
      (d.stockins || []).forEach(s => s.items.forEach(i => st.push([s.id, tgl_(s.time), s.supplier || '', s.by || '', i.pid, i.name, i.qty, i.cost || 0, i.qty * (i.cost || 0)])));
      append_('StokMasuk', st);

      const op = [];
      (d.opnames || []).forEach(o => o.items.forEach(i => op.push([o.id, tgl_(o.time), o.by || '', i.pid, i.name, i.system, i.physical, i.diff, i.diff * (i.cost || 0)])));
      append_('StokOpname', op);

      upsert_('TutupKasir', (d.shifts || []).map(x => { const c = x.calc || {}; return [x.id, tgl_(x.openAt), x.openBy || '', x.openCash || 0, x.closeAt ? tgl_(x.closeAt) : '(masih buka)', x.closeBy || '', c.tunai || 0, c.kasbonPaid || 0, c.cin || 0, c.cout || 0, c.expected || 0, x.closeAt ? x.counted : '', x.closeAt ? x.diff : '', c.qris || 0, c.transfer || 0, c.kasbon || 0, c.count || 0, x.note || '']; }));
      return json_({ ok: true });
    }

    if (d.action === 'image') {
      const it = DriveApp.getFoldersByName(FOLDER_FOTO);
      const folder = it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_FOTO);
      const m = String(d.data).match(/^data:(.+?);base64,(.*)$/);
      if (!m) return json_({ ok: false, error: 'Format foto salah' });
      const old = folder.getFilesByName(d.id + '.jpg');
      while (old.hasNext()) old.next().setTrashed(true);
      const f = folder.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], d.id + '.jpg'));
      f.setDescription(String(d.name || ''));
      const url = f.getUrl();
      const sh = sheet_('Produk'); const i = ids_(sh).indexOf(String(d.id));
      if (i >= 0) sh.getRange(i + 2, 10).setValue(url);
      return json_({ ok: true, url: url });
    }
    return json_({ ok: false, error: 'Aksi tidak dikenal' });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// GET: cek server, atau ambil daftar produk (untuk isi produk dari Spreadsheet)
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'products') {
    if (p.key !== KUNCI_RAHASIA) return json_({ ok: false, error: 'Kunci rahasia salah' });
    const v = sheet_('Produk').getDataRange().getValues();
    const h = v.shift();
    return json_({ ok: true, products: v.map(r => { const o = {}; h.forEach((k, i) => { o[k] = r[i]; }); return o; }) });
  }
  return json_({ ok: true, pesan: 'Server Kasir Warung aktif' });
}

// Jalankan sekali dari editor (pilih fungsi siapkanSheet → Jalankan) untuk membuat semua sheet + header
function siapkanSheet() { Object.keys(KOLOM).forEach(sheet_); }
