// Roda Jaya - logika aplikasi servis motor

// ===== Data awal, konstanta, dan penyimpanan =====
const K = 'rodajaya_v1';
const JASA = [['Servis ringan', 50000], ['Ganti oli', 15000], ['Tune up', 120000], ['Servis CVT', 90000], ['Ganti kampas rem', 30000], ['Ganti rantai & gear', 60000], ['Cek kelistrikan', 45000]];
const MEK = ['Pak Dedi', 'Rizal', 'Andi'];
const ST = [['antri', 'Antrean'], ['kerja', 'Dikerjakan'], ['selesai', 'Siap diambil'], ['bayar', 'Sudah dibayar']];
const day = o => {
    const d = new Date();
    d.setDate(d.getDate() + o);
    return d.toISOString().slice(0, 10);
};
const fmt = n => 'Rp' + Math.round(n).toLocaleString('id-ID');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const tot = o => o.items.reduce((a, i) => a + i.q * i.p, 0);
function seed() {
    return { n: 6, parts: [
            { n: 'Oli mesin 0,8 L', s: 24, m: 8, p: 48000 },
            { n: 'Kampas rem depan', s: 6, m: 5, p: 45000 },
            { n: 'Busi iridium', s: 3, m: 6, p: 65000 },
            { n: 'Filter udara', s: 9, m: 4, p: 55000 },
            { n: 'V-belt CVT', s: 2, m: 3, p: 140000 },
            { n: 'Aki 12V 5Ah', s: 5, m: 2, p: 260000 },
            { n: 'Rantai set', s: 4, m: 3, p: 230000 }
        ],
        orders: [
            {
                id: 'S1', plat: 'BH 4521 AB', motor: 'Honda Beat 2019', nama: 'Siti Rahma', hp: '081234567890', km: 34200, keluhan: 'Tarikan berat, bunyi dari CVT', mek: 'Pak Dedi', st: 'kerja', date: day(0), items: [{ t: 'j', n: 'Servis CVT', q: 1, p: 90000 }]
            },
            {
                id: 'S2', plat: 'BH 8812 CD', motor: 'Yamaha NMAX 2021', nama: 'Budi Santoso', hp: '085266778899', km: 18500, keluhan: 'Servis berkala dan ganti oli', mek: 'Rizal', st: 'antri', date: day(0), items: []
            },
            {
                id: 'S3', plat: 'BH 1090 EF', motor: 'Honda Vario 125', nama: 'Agus Salim', hp: '082177889900', km: 52100, keluhan: 'Rem depan bunyi', mek: 'Andi', st: 'selesai', date: day(-1), items: [{ t: 'j', n: 'Ganti kampas rem', q: 1, p: 30000 }, { t: 'p', n: 'Kampas rem depan', q: 1, p: 45000 }]
            },
            {
                id: 'S4', plat: 'BH 3377 GH', motor: 'Suzuki Satria F150', nama: 'Dewi Lestari', hp: '081377665544', km: 27800, keluhan: 'Ganti oli', mek: 'Pak Dedi', st: 'bayar', date: day(-3), paid: day(-3), next: day(4), items: [{ t: 'j', n: 'Ganti oli', q: 1, p: 15000 }, { t: 'p', n: 'Oli mesin 0,8 L', q: 1, p: 48000 }]
            },
            {
                id: 'S5', plat: 'BH 4521 AB', motor: 'Honda Beat 2019', nama: 'Siti Rahma', hp: '081234567890', km: 29800, keluhan: 'Servis ringan', mek: 'Rizal', st: 'bayar', date: day(-5), paid: day(-5), next: day(55), items: [{ t: 'j', n: 'Servis ringan', q: 1, p: 50000 }, { t: 'p', n: 'Busi iridium', q: 1, p: 65000 }]
            }
        ] };
}
let S;
try {
    S = JSON.parse(localStorage.getItem(K));
}
catch (e) {
}
if (!S || !S.orders)
    S = seed();
S.cfg = S.cfg || { nama: 'Bengkel Roda Jaya', alamat: '', qris: '', img: '' };
const save = () => {
    try {
        localStorage.setItem(K, JSON.stringify(S));
    }
    catch (e) {
    }
};
let V = 'dash', Q = '';
// ===== Helper umum =====
const $ = s => document.querySelector(s), app = $('#app'), dlg = $('#dlg');
function toast(m) {
    const t = $('#toast');
    t.textContent = m;
    t.classList.add('on');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.classList.remove('on'), 2200);
}
const byId = id => S.orders.find(o => o.id === id);
const wa = (hp, msg) => {
    let d = String(hp).replace(/\D/g, '');
    if (d[0] === '0')
        d = '62' + d.slice(1);
    return 'https://wa.me/' + d + '?text=' + encodeURIComponent(msg);
};
const plat = p => `<span class="plat">${esc(p)}</span>`;
document.querySelectorAll('nav [data-v]').forEach(b => b.onclick = () => {
    V = b.dataset.v;
    document.querySelectorAll('nav [data-v]').forEach(x => x.classList.toggle('on', x === b));
    render();
});
$('#thm').onclick = () => {
    const r = document.documentElement, d = r.dataset.theme === 'dark' || (!r.dataset.theme && matchMedia('(prefers-color-scheme:dark)').matches);
    r.dataset.theme = d ? 'light' : 'dark';
};
// ===== Navigasi dan tampilan utama =====
function render() {
    ({
        dash, servis, stok, plg, set: pengaturan
    })[V]();
}
// ===== Tampilan: Ringkasan =====
function dash() {
    const t = day(0), paidToday = S.orders.filter(o => o.paid === t).reduce((a, o) => a + tot(o), 0);
    const q = S.orders.filter(o => o.st === 'antri' || o.st === 'kerja').length, rd = S.orders.filter(o => o.st === 'selesai').length;
    const low = S.parts.filter(p => p.s <= p.m);
    const rem = S.orders.filter(o => o.next && o.next <= day(14)).sort((a, b) => a.next.localeCompare(b.next));
    const days = [...Array(7)].map((_, i) => {
        const d = day(i - 6);
        return [d, S.orders.filter(o => o.paid === d).reduce((a, o) => a + tot(o), 0)];
    });
    const mx = Math.max(1, ...days.map(d => d[1]));
    app.innerHTML = `<div class="top"><div><h2>Ringkasan bengkel</h2><p>${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></div><button class="btn" onclick="newOrder()">Servis baru</button></div>
  <div class="stats"><div class="st"><b>${q}</b><span>Motor di bengkel</span></div><div class="st"><b>${rd}</b><span>Siap diambil</span></div><div class="st"><b>${fmt(paidToday)}</b><span>Pendapatan hari ini</span></div><div class="st"><b>${low.length}</b><span>Suku cadang menipis</span></div></div>
  <div class="grid2">
  <div class="card"><h3>Pendapatan 7 hari</h3><div class="bars">${days.map(d => `<div title="${fmt(d[1])}"><i style="height:${d[1] / mx * 100}px"></i>${d[0].slice(8)}</div>`).join('')}</div></div>
  <div class="card"><h3>Pengingat servis berikutnya</h3>${rem.length ? rem.map(o => `<div class="row"><div>${plat(o.plat)} <b>${esc(o.nama)}</b><div class="mute">Jadwal ${o.next < t ? 'terlewat' : 'pada'} ${o.next}</div></div><a class="btn g sm" target="_blank" rel="noopener" href="${wa(o.hp, `Halo ${o.nama}, motor ${o.motor} (${o.plat}) sudah waktunya servis berkala. Kami tunggu di Bengkel Roda Jaya.`)}">Kirim WA</a></div>`).join('') : '<p class="mute">Belum ada jadwal dalam 14 hari ke depan.</p>'}</div>
  <div class="card"><h3>Stok menipis</h3>${low.length ? low.map(p => `<div class="row"><span>${esc(p.n)}</span><span class="tag">sisa ${p.s}</span></div>`).join('') : '<p class="mute">Semua stok aman.</p>'}</div>
  </div>`;
}
// ===== Tampilan: Papan servis =====
function servis() {
    app.innerHTML = `<div class="top"><div><h2>Papan servis</h2><p>Klik kartu untuk menambah jasa, suku cadang, dan membuat tagihan.</p></div><button class="btn" onclick="newOrder()">Servis baru</button></div>
  <div class="kan">${ST.map(([k, l]) => {
        let L = S.orders.filter(o => o.st === k).sort((a, b) => b.date.localeCompare(a.date));
        if (k === 'bayar')
            L = L.slice(0, 5);
        return `<div class="col"><h3>${l}<span class="mute">${L.length}</span></h3>${L.map(o => `<div class="oc" tabindex="0" onclick="openOrder('${o.id}')" onkeydown="if(event.key==='Enter')openOrder('${o.id}')">${plat(o.plat)}<p><b>${esc(o.motor)}</b></p><p class="mute">${esc(o.nama)} · ${esc(o.mek)}</p><p class="mute">${esc(o.keluhan)}</p><p><b>${fmt(tot(o))}</b></p></div>`).join('') || '<p class="mute" style="padding:6px">Kosong</p>'}</div>`;
    }).join('')}</div>`;
}
// ===== Tampilan: Suku cadang =====
function stok() {
    app.innerHTML = `<div class="top"><div><h2>Suku cadang</h2><p>Stok berkurang otomatis saat dipasang pada servis.</p></div></div>
  <div class="card" style="margin-bottom:14px"><h3>Tambah barang</h3><div class="f2" style="grid-template-columns:2fr 1fr 1fr 1fr auto;align-items:end"><label>Nama<input id="pn"></label><label>Stok<input id="ps" type="number" min="0"></label><label>Batas minimum<input id="pm" type="number" min="0"></label><label>Harga jual<input id="pp" type="number" min="0"></label><button class="btn" style="margin-bottom:10px" onclick="addPart()">Simpan</button></div></div>
  <div class="card tw"><table><tr><th>Barang</th><th>Stok</th><th>Minimum</th><th>Harga</th><th></th></tr>${S.parts.map((p, i) => `<tr><td>${esc(p.n)}</td><td><button class="btn g sm" onclick="adj(${i},-1)">−</button> <b>${p.s}</b> <button class="btn g sm" onclick="adj(${i},1)">+</button></td><td>${p.m}</td><td>${fmt(p.p)}</td><td>${p.s <= p.m ? '<span class="tag">Perlu restok</span>' : '<span class="tag ok">Aman</span>'}</td></tr>`).join('')}</table></div>`;
}
function addPart() {
    const n = $('#pn').value.trim();
    if (!n)
        return toast('Isi nama barang dulu');
    S.parts.push({ n, s: +$('#ps').value || 0, m: +$('#pm').value || 0, p: +$('#pp').value || 0 });
    save();
    stok();
}
function adj(i, d) {
    S.parts[i].s = Math.max(0, S.parts[i].s + d);
    save();
    stok();
}
// ===== Tampilan: Pelanggan =====
function plg() {
    app.innerHTML = `<div class="top"><div><h2>Pelanggan</h2><p>Riwayat dikelompokkan per plat nomor.</p></div></div><input id="q" placeholder="Cari nama atau plat nomor" value="${esc(Q)}" style="margin-bottom:14px"><div id="pl" class="grid2"></div>`;
    const draw = () => {
        const m = {};
        S.orders.forEach(o => {
            (m[o.plat] = m[o.plat] || { o: [], plat: o.plat }).o.push(o);
        });
        const L = Object.values(m).filter(c => (c.plat + c.o[0].nama).toLowerCase().includes(Q.toLowerCase()));
        $('#pl').innerHTML = L.map(c => {
            const l = c.o.slice().sort((a, b) => b.date.localeCompare(a.date)), f = l[0], sp = c.o.filter(o => o.st === 'bayar').reduce((a, o) => a + tot(o), 0);
            return `<div class="card">${plat(c.plat)}<h3 style="margin-top:8px">${esc(f.nama)}</h3><p class="mute" style="margin:0 0 8px">${esc(f.motor)} · ${esc(f.hp)}</p><div class="row"><span>Kunjungan</span><b>${c.o.length}x</b></div><div class="row"><span>Total belanja</span><b>${fmt(sp)}</b></div><div class="row"><span>Terakhir</span><b>${f.date}</b></div></div>`;
        }).join('') || '<p class="mute">Tidak ada pelanggan yang cocok.</p>';
    };
    $('#q').oninput = e => {
        Q = e.target.value;
        draw();
    };
    draw();
}
// ===== Servis baru dan detail servis =====
function newOrder() {
    dlg.innerHTML = `<h2>Servis baru</h2><div class="f2"><label>Plat nomor<input id="a1" placeholder="BH 1234 AB"></label><label>Motor<input id="a2" list="mt" placeholder="Honda Beat 2020"></label><label>Nama pelanggan<input id="a3"></label><label>No. HP<input id="a4" type="tel" placeholder="0812..."></label><label>Kilometer<input id="a5" type="number" min="0"></label><label>Mekanik<select id="a6">${MEK.map(m => `<option>${m}</option>`).join('')}</select></label></div><label>Keluhan<textarea id="a7" rows="2"></textarea></label><datalist id="mt"><option>Honda Beat</option><option>Honda Vario</option><option>Honda Scoopy</option><option>Yamaha NMAX</option><option>Yamaha Mio</option><option>Suzuki Satria</option><option>Kawasaki Ninja</option></datalist><div class="acts"><button class="btn" onclick="saveOrder()">Buat servis</button><button class="btn g" onclick="dlg.close()">Batal</button></div>`;
    dlg.showModal();
}
function saveOrder() {
    const v = i => $('#a' + i).value.trim();
    if (!v(1) || !v(3))
        return toast('Plat nomor dan nama wajib diisi');
    S.orders.push({
        id: 'S' + (++S.n), plat: v(1).toUpperCase(), motor: v(2) || '-', nama: v(3), hp: v(4), km: +v(5) || 0, keluhan: v(7) || '-', mek: v(6), st: 'antri', date: day(0), items: []
    });
    save();
    dlg.close();
    V = 'servis';
    document.querySelectorAll('nav [data-v]').forEach(x => x.classList.toggle('on', x.dataset.v === 'servis'));
    render();
    toast('Servis dibuat');
}
function openOrder(id) {
    const o = byId(id), ro = o.st === 'bayar', i = ST.findIndex(s => s[0] === o.st);
    const msg = `Halo ${o.nama}, motor ${o.motor} (${o.plat}) ${o.st === 'selesai' ? 'sudah selesai diservis' : 'sedang kami kerjakan'}. Total: ${fmt(tot(o))}. Terima kasih - Bengkel Roda Jaya`;
    dlg.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:start;gap:10px"><div>${plat(o.plat)}<h2 style="margin-top:6px">${esc(o.motor)}</h2><p class="mute" style="margin:0">${esc(o.nama)} · ${esc(o.hp)} · ${o.km.toLocaleString('id-ID')} km · ${esc(o.mek)}</p></div><span class="tag ok">${ST[i][1]}</span></div>
  <p>${esc(o.keluhan)}</p>
  <div>${o.items.map((t, k) => `<div class="row"><span>${esc(t.n)} <span class="mute">×${t.q}</span></span><span>${fmt(t.q * t.p)} ${ro ? '' : `<button class="btn g sm" aria-label="Hapus" onclick="rmItem('${id}',${k})">Hapus</button>`}</span></div>`).join('') || '<p class="mute">Belum ada jasa atau suku cadang.</p>'}</div>
  ${ro ? '' : `<div class="f2" style="margin-top:12px"><div><select id="sj">${JASA.map((j, k) => `<option value="${k}">${j[0]} – ${fmt(j[1])}</option>`).join('')}</select><button class="btn g sm" style="margin-top:6px" onclick="addJ('${id}')">Tambah jasa</button></div><div><select id="sp">${S.parts.map((p, k) => `<option value="${k}" ${p.s < 1 ? 'disabled' : ''}>${esc(p.n)} (${p.s}) – ${fmt(p.p)}</option>`).join('')}</select><button class="btn g sm" style="margin-top:6px" onclick="addP('${id}')">Pasang suku cadang</button></div></div>`}
  <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:14px"><span class="mute">Total tagihan</span><span class="tot">${fmt(tot(o))}</span></div>
  <div class="acts">${o.st === 'antri' ? `<button class="btn" onclick="setSt('${id}','kerja')">Mulai kerjakan</button>` : ''}${o.st === 'kerja' ? `<button class="btn" onclick="setSt('${id}','selesai')">Tandai selesai</button>` : ''}${o.st === 'selesai' ? `<button class="btn ok" onclick="payOrder('${id}')">Bayar tunai</button><button class="btn" onclick="qris('${id}')">Bayar QRIS</button>` : ''}${o.hp ? `<a class="btn g" target="_blank" rel="noopener" href="${wa(o.hp, msg)}">Kirim via WA</a>` : ''}<button class="btn g" onclick="struk('${id}')">Struk</button><button class="btn g" onclick="dlg.close()">Tutup</button></div>`;
    if (!dlg.open)
        dlg.showModal();
}
function ch(id, f) {
    const o = byId(id);
    f(o);
    save();
    openOrder(id);
    render();
}
const setSt = (id, s) => ch(id, o => {
    o.st = s;
});
const payOrder = (id, m = 'Tunai') => ch(id, o => {
    o.st = 'bayar';
    o.metode = m;
    o.paid = day(0);
    o.next = day(60);
    toast('Pembayaran dicatat. Pengingat servis diatur 60 hari lagi.');
});
const addJ = id => ch(id, o => {
    const j = JASA[+$('#sj').value];
    o.items.push({ t: 'j', n: j[0], q: 1, p: j[1] });
});
function addP(id) {
    const p = S.parts[+$('#sp').value];
    if (!p || p.s < 1)
        return toast('Stok habis');
    ch(id, o => {
        p.s--;
        const e = o.items.find(t => t.t === 'p' && t.n === p.n);
        e ? e.q++ : o.items.push({ t: 'p', n: p.n, q: 1, p: p.p });
    });
}
function rmItem(id, k) {
    ch(id, o => {
        const t = o.items[k];
        if (t.t === 'p') {
            const p = S.parts.find(x => x.n === t.n);
            if (p)
                p.s += t.q;
        }
        o.items.splice(k, 1);
    });
}
// ===== Pengaturan, QRIS, dan struk =====
function pengaturan() {
    const c = S.cfg;
    app.innerHTML = `<div class="top"><div><h2>Pengaturan</h2><p>Data usaha untuk struk dan pembayaran QRIS.</p></div></div><div class="card" style="max-width:640px"><label>Nama bengkel<input id="c1" value="${esc(c.nama)}"></label><label>Alamat dan telepon<input id="c2" value="${esc(c.alamat)}"></label><label>Kode QRIS (teks)<textarea id="c3" rows="3" placeholder="Diawali 000201...">${esc(c.qris)}</textarea></label><p class="mute">Tempel teks QRIS toko Anda (hasil pindai QRIS statis dengan aplikasi pembaca QR). Nominal tagihan akan otomatis dimasukkan ke QR.</p><label>Atau unggah gambar QRIS statis<input id="c4" type="file" accept="image/*"></label>${c.img ? `<img src="${c.img}" alt="QRIS tersimpan" style="width:120px;background:#fff"><br>` : ''}<div class="acts"><button class="btn" onclick="saveCfg()">Simpan</button><button class="btn g" onclick="logout()">Keluar dari akun</button></div></div>`;
}
function saveCfg() {
    const c = S.cfg;
    c.nama = $('#c1').value.trim() || c.nama;
    c.alamat = $('#c2').value.trim();
    c.qris = $('#c3').value.replace(/[\r\n]/g, '').trim();
    const f = $('#c4').files[0];
    const done = () => {
        save();
        pengaturan();
        toast('Pengaturan disimpan');
    };
    if (f) {
        const r = new FileReader();
        r.onload = () => {
            c.img = r.result;
            done();
        };
        r.readAsDataURL(f);
    }
    else
        done();
}
function crc(s) {
    let c = 0xFFFF;
    for (let i = 0; i < s.length; i++) {
        c ^= s.charCodeAt(i) << 8;
        for (let j = 0; j < 8; j++)
            c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF;
    }
    return c.toString(16).toUpperCase().padStart(4, '0');
}
function dynQ(s, amt) {
    if (!s.startsWith('000201') || !s.includes('5802ID'))
        return null;
    s = s.slice(0, -4).replace('010211', '010212');
    const a = String(Math.round(amt)), k = s.indexOf('5802ID');
    s = s.slice(0, k) + '54' + String(a.length).padStart(2, '0') + a + s.slice(k);
    return s + crc(s);
}
function qrSvg(t) {
    const q = qrcode(0, 'M');
    q.addData(t);
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}
function qris(id) {
    const o = byId(id), c = S.cfg, a = tot(o);
    let b;
    if (a <= 0)
        b = '<p class="mute">Tambahkan jasa atau suku cadang dulu.</p>';
    else if (c.qris && typeof qrcode !== 'undefined') {
        const d = dynQ(c.qris, a);
        b = d ? `<div style="background:#fff;padding:8px;width:240px;margin:auto">${qrSvg(d)}</div>` : '<p class="mute">Kode QRIS tidak valid. Periksa di menu Pengaturan.</p>';
    }
    else if (c.img)
        b = `<img src="${c.img}" alt="QRIS" style="width:240px;display:block;margin:auto;background:#fff"><p class="mute" style="text-align:center">QRIS statis: minta pelanggan mengetik nominal ${fmt(a)}.</p>`;
    else
        b = '<p class="mute">QRIS belum diatur. Isi di menu Pengaturan.</p>';
    dlg.innerHTML = `<h2 style="text-align:center">Bayar dengan QRIS</h2><p style="text-align:center" class="mute">${plat(o.plat)} · ${esc(o.nama)}</p><div class="tot" style="text-align:center;margin:8px 0">${fmt(a)}</div>${b}<div class="acts"><button class="btn ok" onclick="payOrder('${id}','QRIS')">Pembayaran diterima</button><button class="btn g" onclick="openOrder('${id}')">Kembali</button></div>`;
}
const strukTxt = o => `*${S.cfg.nama}*\nNo. ${o.id} · ${o.paid || o.date}\n${o.plat} · ${o.motor}\n` + o.items.map(t => `${t.n} x${t.q}  ${fmt(t.q * t.p)}`).join('\n') + `\nTOTAL: ${fmt(tot(o))}\nTerima kasih!`;
function struk(id) {
    const o = byId(id), c = S.cfg;
    dlg.innerHTML = `<div class="rc"><h2 style="text-align:center">${esc(c.nama)}</h2><p class="mute" style="text-align:center;margin:0">${esc(c.alamat)}</p><hr><div>No. ${o.id} · ${o.paid || o.date}</div><div>${esc(o.nama)}</div><div>${esc(o.plat)} · ${esc(o.motor)}</div><div>Mekanik: ${esc(o.mek)}</div><hr>${o.items.map(t => `<div class="rr"><span>${esc(t.n)} ×${t.q}</span><span>${fmt(t.q * t.p)}</span></div>`).join('')}<hr><div class="rr"><b>TOTAL</b><b>${fmt(tot(o))}</b></div><div class="rr"><span>Pembayaran</span><span>${o.st === 'bayar' ? esc(o.metode || 'Tunai') : 'Belum dibayar'}</span></div>${o.next ? `<hr><div>Servis berikutnya: ${o.next}</div>` : ''}<p style="text-align:center">Terima kasih atas kunjungan Anda</p></div><p class="mute noprint" style="text-align:center">Untuk mencetak, pilih Export → PDF di halaman artifact ini.</p><div class="acts noprint">${o.hp ? `<a class="btn" target="_blank" rel="noopener" href="${wa(o.hp, strukTxt(o))}">Kirim struk via WA</a>` : ''}<button class="btn g" onclick="openOrder('${id}')">Kembali</button></div>`;
}
// ===== Login dan sesi =====
let A, ok = false, fails = 0, until = 0;
try {
    A = JSON.parse(localStorage.getItem('rodajaya_auth'));
}
catch (e) {
}
const hash = async (s) => {
    s = 'rj:' + s;
    try {
        return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
    }
    catch (e) {
        let h = 5381;
        for (const c of s)
            h = (h * 33 ^ c.charCodeAt(0)) >>> 0;
        return 'x' + h;
    }
};
const sess = () => {
    try {
        return ok || sessionStorage.getItem('rj_sess') === '1';
    }
    catch (e) {
        return ok;
    }
};
function logout() {
    ok = false;
    try {
        sessionStorage.removeItem('rj_sess');
    }
    catch (e) {
    }
    gate();
}
$('#out').onclick = logout;
function gate() {
    const lg = $('#lg');
    if (A && sess()) {
        lg.hidden = true;
        document.body.classList.remove('lock');
        return;
    }
    document.body.classList.add('lock');
    dlg.open && dlg.close();
    lg.hidden = false;
    const first = !A;
    lg.innerHTML = `<div class="lgl"><div class="logo" style="padding:0"><i></i>Roda Jaya</div><div><h1>Satu layar untuk seluruh servis.</h1><p>Antrean, stok suku cadang, tagihan, struk, dan pembayaran QRIS di satu tempat.</p></div><span class="plat" style="font-size:26px;align-self:flex-start">BH 2026 RJ</span></div><div class="lgr"><div class="lgf"><h2>${first ? 'Buat akun pemilik' : 'Masuk ke Roda Jaya'}</h2><p class="mute">${first ? 'Akun ini dipakai untuk membuka aplikasi di browser ini.' : 'Masukkan nama pengguna dan kata sandi Anda.'}</p><label>Nama pengguna<input id="lu" autocomplete="username"></label><label>Kata sandi<input id="lp" type="password" autocomplete="${first ? 'new-password' : 'current-password'}"></label>${first ? '<label>Ulangi kata sandi<input id="lp2" type="password" autocomplete="new-password"></label>' : ''}<p id="le" class="err" role="alert"></p><button class="btn" style="width:100%" id="lb">${first ? 'Buat akun' : 'Masuk'}</button>${first ? '' : '<p style="margin-top:14px"><button class="lk" id="lr">Lupa kata sandi? Hapus akun di browser ini</button></p>'}</div></div>`;
    lg.onkeydown = e => {
        if (e.key === 'Enter')
            $('#lb').click();
    };
    $('#lb').onclick = async () => {
        const u = $('#lu').value.trim(), p = $('#lp').value, e = $('#le');
        if (Date.now() < until) {
            e.textContent = 'Terlalu banyak percobaan. Coba lagi sebentar.';
            return;
        }
        if (!u || !p) {
            e.textContent = 'Isi nama pengguna dan kata sandi.';
            return;
        }
        if (first) {
            if (p.length < 6) {
                e.textContent = 'Kata sandi minimal 6 karakter.';
                return;
            }
            if (p !== $('#lp2').value) {
                e.textContent = 'Kata sandi tidak sama.';
                return;
            }
            A = { u, h: await hash(p) };
            try {
                localStorage.setItem('rodajaya_auth', JSON.stringify(A));
            }
            catch (x) {
            }
        }
        else if (u.toLowerCase() !== A.u.toLowerCase() || await hash(p) !== A.h) {
            if (++fails >= 5) {
                until = Date.now() + 30000;
                fails = 0;
            }
            e.textContent = 'Nama pengguna atau kata sandi salah.';
            return;
        }
        ok = true;
        try {
            sessionStorage.setItem('rj_sess', '1');
        }
        catch (x) {
        }
        gate();
    };
    const r = $('#lr');
    if (r)
        r.onclick = function () {
            if (!this.dataset.s) {
                this.dataset.s = 1;
                this.textContent = 'Klik sekali lagi untuk menghapus akun (data servis tidak ikut terhapus).';
                return;
            }
            try {
                localStorage.removeItem('rodajaya_auth');
            }
            catch (x) {
            }
            A = null;
            gate();
        };
    $('#lu').focus();
}
render();
gate();
