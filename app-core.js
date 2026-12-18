/**
 * ============================================================================
 * FILE: app-core.js (Versi 8.1 — Edisi GitHub Pages + Auto Favicon & Judul Tab)
 * - Jembatan Otomatis GitHub <-> Google Apps Script API (doPost)
 * - Auto-Update Ikon Tab Browser (Favicon) & Judul Tab + Cache Logo Instan
 * - Soft Recovery Timeout (Anti Layar Putih Blank)
 * - Cache Detail Kelas & Update In-Memory (Edit Bergiliran Tetap Cepat)
 * - Filter Admin Terfokus (Menyembunyikan Kategori Lain Saat Fokus 1 Kategori)
 * - Fitur Kunci / Buka Kunci Data Valid (Hijau / Kuning / Biru) & Kunci Massal
 * - Backup Otomatis Download Excel (.xlsx): Seluruh Database & Kelas Aktif
 * - Pengaturan Terpisah Per Kelas: Atur Kolom, Kategori Manual & Jenis Berkas Baru
 * - Laman Orang Tua Otomatis Menyesuaikan Kategori Aktif Kelas & Domain GitHub
 * ============================================================================
 */

// ==================== JEMBATAN KONEKSI GITHUB PAGES -> GOOGLE APPS SCRIPT ====================

(function initGasApiBridge() {
  if (window.google && window.google.script && window.google.script.run) {
    return;
  }

  function createRunner(successCb, failureCb) {
    return new Proxy({}, {
      get: function(target, prop) {
        if (prop === 'withSuccessHandler') {
          return function(fn) { return createRunner(fn, failureCb); };
        }
        if (prop === 'withFailureHandler') {
          return function(fn) { return createRunner(successCb, fn); };
        }
        if (prop === 'withUserObject') {
          return function() { return createRunner(successCb, failureCb); };
        }
        if (typeof prop !== 'string') return undefined;

        return function() {
          var args = Array.prototype.slice.call(arguments);
          var apiUrl = String(window.GAS_API_URL || '').trim();

          if (!apiUrl || apiUrl.indexOf('TEMPEL_URL_WEB_APP') !== -1 || apiUrl.indexOf('http') !== 0) {
            var cfgErr = new Error('URL Google Apps Script (/exec) belum diisi di bagian bawah file index.html.');
            if (typeof failureCb === 'function') failureCb(cfgErr);
            return;
          }

          fetch(apiUrl, {
            method: 'POST',
            redirect: 'follow',
            headers: {
              'Content-Type': 'text/plain;charset=utf-8'
            },
            body: JSON.stringify({
              action: prop,
              args: args
            })
          })
          .then(function(response) {
            return response.text().then(function(text) {
              var parsed = null;
              try {
                parsed = JSON.parse(text);
              } catch (e) {
                throw new Error(
                  'Respons server bukan JSON yang valid (HTTP ' + response.status + '). ' +
                  'Pastikan Deployment Web App Google Apps Script sudah diatur ke "Yang memiliki akses: Siapa saja (Anyone)" dan URL berakhiran /exec.'
                );
              }
              if (parsed && parsed.__gasApiError) {
                throw new Error(parsed.message || 'Terjadi kesalahan pada API server.');
              }
              return parsed;
            });
          })
          .then(function(data) {
            if (typeof successCb === 'function') successCb(data);
          })
          .catch(function(err) {
            if (typeof failureCb === 'function') {
              failureCb(err instanceof Error ? err : new Error(String(err || 'Gagal terhubung ke server.')));
            }
          });
        };
      }
    });
  }

  window.google = window.google || {};
  window.google.script = window.google.script || {};
  Object.defineProperty(window.google.script, 'run', {
    get: function() {
      return createRunner(null, null);
    },
    configurable: true
  });
})();

// ==================== DATA REFERENSI MASTER (KOTA BOGOR KAPITAL) ====================

var KOTA_BOGOR_DATA = {
  'BOGOR BARAT': [
    'BALUMBANGJAYA', 'BUBULAK', 'CILENDEK BARAT', 'CILENDEK TIMUR',
    'CURUG', 'CURUGMEKAR', 'GUNUNGBATU', 'LOJI',
    'MARGAJAYA', 'MENTENG', 'PASIRJAYA', 'PASIRKUDA',
    'PASIRMULYA', 'SEMPLAK', 'SINDANGBARANG', 'SITUGEDE'
  ],
  'BOGOR SELATAN': [
    'BATUTULIS', 'BOJONGKERTA', 'BONDONGAN', 'CIKARET',
    'CIPAKU', 'EMPANG', 'GENTENG', 'HARJASARI',
    'KERTAMAYA', 'LAWANGGINTUNG', 'MUARASARI', 'MULYAHARJA',
    'PAKUAN', 'PAMOYANAN', 'RANCAMAYA', 'RANGGAMEKAR'
  ],
  'BOGOR TENGAH': [
    'BABAKAN', 'BABAKANPASAR', 'CIBOGOR', 'CIWARINGIN',
    'GUDANG', 'KEBONKELAPA', 'PABATON', 'PALEDANG',
    'PANARAGAN', 'SEMPUR', 'TEGALLEGA'
  ],
  'BOGOR TIMUR': [
    'BARANANGSIANG', 'KATULAMPA', 'SINDANGRASA',
    'SINDANGSARI', 'SUKASARI', 'TAJUR'
  ],
  'BOGOR UTARA': [
    'BANTARJATI', 'CIBULUH', 'CILUAR', 'CIMAHPAR',
    'CIPARIGI', 'KEDUNGHALANG', 'TANAHBARU', 'TEGAL GUNDIL'
  ],
  'TANAH SAREAL': [
    'CIBADAK', 'KAYUMANIS', 'KEBONPEDES', 'KEDUNGBADAK',
    'KEDUNGJAYA', 'KEDUNGWARINGIN', 'KENCANA', 'MEKARWANGI',
    'SUKADAMAI', 'SUKARESMI', 'TANAHSAREAL'
  ]
};

var AGAMA_LIST = [
  'Islam',
  'Kristen Protestan',
  'Katolik',
  'Hindu',
  'Buddha',
  'Khonghucu'
];

var BULAN_LIST = [
  { val: '01', label: 'Januari' },
  { val: '02', label: 'Februari' },
  { val: '03', label: 'Maret' },
  { val: '04', label: 'April' },
  { val: '05', label: 'Mei' },
  { val: '06', label: 'Juni' },
  { val: '07', label: 'Juli' },
  { val: '08', label: 'Agustus' },
  { val: '09', label: 'September' },
  { val: '10', label: 'Oktober' },
  { val: '11', label: 'November' },
  { val: '12', label: 'Desember' }
];

var PEKERJAAN_UMUM_LIST = [
  'Karyawan Swasta',
  'Wiraswasta / Pedagang',
  'PNS / ASN',
  'TNI / POLRI',
  'Guru / Dosen',
  'Tenaga Kesehatan (Dokter / Perawat / Bidan)',
  'Pegawai BUMN / BUMD',
  'Buruh Harian Lepas / Pekerja Pabrik',
  'Petani / Pekebun / Peternak',
  'Sopir / Ojek Online / Transportasi',
  'Pensiunan',
  'Sudah Meninggal',
  'Lainnya (Ketik Manual)'
];

var PEKERJAAN_AYAH_LIST = ['Tidak Bekerja'].concat(PEKERJAAN_UMUM_LIST);
var PEKERJAAN_IBU_LIST = ['Tidak Bekerja / Ibu Rumah Tangga'].concat(PEKERJAAN_UMUM_LIST);
var PEKERJAAN_WALI_LIST = ['Tidak Bekerja / Ibu Rumah Tangga'].concat(PEKERJAAN_UMUM_LIST);

var FIELD_CATALOG_CLIENT = [
  { key: 'Nama_Lengkap', label: 'Nama Lengkap' },
  { key: 'NISN', label: 'NISN' },
  { key: 'NIPD', label: 'NIPD' },
  { key: 'NIK', label: 'NIK Anak' },
  { key: 'Jenis_Kelamin', label: 'Jenis Kelamin' },
  { key: 'Tempat_Lahir', label: 'Tempat Lahir' },
  { key: 'Tanggal_Lahir', label: 'Tanggal Lahir' },
  { key: 'Agama', label: 'Agama' },
  { key: 'Alamat', label: 'Alamat Lengkap' },
  { key: 'RT', label: 'RT' },
  { key: 'RW', label: 'RW' },
  { key: 'Kecamatan', label: 'Kecamatan' },
  { key: 'Kelurahan', label: 'Kelurahan' },
  { key: 'Nama_Ayah', label: 'Nama Ayah' },
  { key: 'Pekerjaan_Ayah', label: 'Pekerjaan Ayah' },
  { key: 'NIK_Ayah', label: 'NIK Ayah' },
  { key: 'Nama_Ibu', label: 'Nama Ibu' },
  { key: 'Pekerjaan_Ibu', label: 'Pekerjaan Ibu' },
  { key: 'NIK_Ibu', label: 'NIK Ibu' },
  { key: 'Nama_Wali', label: 'Nama Wali' },
  { key: 'Pekerjaan_Wali', label: 'Pekerjaan Wali' },
  { key: 'NIK_Wali', label: 'NIK Wali' },
  { key: 'Catatan', label: 'Catatan Khusus' }
];

var BUILTIN_DOCS_META_CLIENT = {
  AKTE: {
    id: 'AKTE', name: 'Akte Kelahiran', shortName: 'Akte',
    fields: ['Nama_Lengkap', 'Jenis_Kelamin', 'Tempat_Lahir', 'Tanggal_Lahir', 'Nama_Ayah', 'Nama_Ibu']
  },
  KK: {
    id: 'KK', name: 'Kartu Keluarga (KK)', shortName: 'KK',
    fields: ['Nama_Lengkap', 'NIK', 'Jenis_Kelamin', 'Tempat_Lahir', 'Tanggal_Lahir', 'Agama', 'Alamat', 'RT', 'RW', 'Kecamatan', 'Kelurahan', 'Nama_Ayah', 'Pekerjaan_Ayah', 'NIK_Ayah', 'Nama_Ibu', 'Pekerjaan_Ibu', 'NIK_Ibu', 'Nama_Wali', 'Pekerjaan_Wali', 'NIK_Wali']
  },
  DAPODIK: {
    id: 'DAPODIK', name: 'Dapodik', shortName: 'Dapodik',
    fields: ['Nama_Lengkap', 'NIPD', 'NISN', 'NIK', 'Jenis_Kelamin', 'Tempat_Lahir', 'Tanggal_Lahir', 'Agama', 'Alamat', 'RT', 'RW', 'Kecamatan', 'Kelurahan', 'Nama_Ayah', 'Pekerjaan_Ayah', 'NIK_Ayah', 'Nama_Ibu', 'Pekerjaan_Ibu', 'NIK_Ibu', 'Nama_Wali', 'Pekerjaan_Wali', 'NIK_Wali']
  },
  NISN: {
    id: 'NISN', name: 'Data NISN', shortName: 'NISN',
    fields: ['NISN', 'Nama_Lengkap', 'Tempat_Lahir', 'Tanggal_Lahir', 'Jenis_Kelamin']
  },
  BIO_RAPOR: {
    id: 'BIO_RAPOR', name: 'Bio Rapor', shortName: 'Bio',
    fields: ['NISN', 'Nama_Lengkap', 'Tempat_Lahir', 'Tanggal_Lahir', 'Jenis_Kelamin', 'Alamat']
  }
};

function getFieldLabelClient(key) {
  for (var i = 0; i < FIELD_CATALOG_CLIENT.length; i++) {
    if (FIELD_CATALOG_CLIENT[i].key === key) return FIELD_CATALOG_CLIENT[i].label;
  }
  return String(key || '').replace(/_/g, ' ');
}

function getDefaultClassConfigClient() {
  return {
    categories: [
      {
        id: 'akte_kk',
        name: 'Akte Kelahiran & KK',
        docs: ['AKTE', 'KK'],
        fields: ['Nama_Lengkap', 'Jenis_Kelamin', 'Tempat_Lahir', 'Tanggal_Lahir', 'Nama_Ayah', 'Nama_Ibu'],
        isBuiltin: true,
        color: 'teal',
        icon: '📄'
      },
      {
        id: 'dapodik_kk',
        name: 'Dapodik & KK',
        docs: ['DAPODIK', 'KK'],
        fields: ['Nama_Lengkap', 'Jenis_Kelamin', 'Tempat_Lahir', 'Tanggal_Lahir', 'NIK', 'Agama', 'Alamat', 'RT', 'RW', 'Kecamatan', 'Kelurahan', 'Nama_Ayah', 'NIK_Ayah', 'Nama_Ibu', 'NIK_Ibu', 'Nama_Wali', 'NIK_Wali'],
        isBuiltin: true,
        color: 'purple',
        icon: '🏫'
      },
      {
        id: 'nisn_kk_dapodik',
        name: 'NISN, KK & Dapodik',
        docs: ['NISN', 'KK', 'DAPODIK'],
        fields: ['NISN', 'Nama_Lengkap', 'Tempat_Lahir', 'Tanggal_Lahir', 'Jenis_Kelamin'],
        isBuiltin: true,
        color: 'sky',
        icon: '🆔'
      },
      {
        id: 'bio_rapor',
        name: 'Bio Rapor, KK & Dapodik',
        docs: ['BIO_RAPOR', 'KK', 'DAPODIK'],
        fields: ['NISN', 'Nama_Lengkap', 'Tempat_Lahir', 'Tanggal_Lahir', 'Jenis_Kelamin', 'Alamat'],
        isBuiltin: true,
        color: 'amber',
        icon: '📘'
      }
    ],
    customDocs: []
  };
}

function getDocMetaClient(docId, classCfg) {
  if (BUILTIN_DOCS_META_CLIENT[docId]) return BUILTIN_DOCS_META_CLIENT[docId];
  var cfg = classCfg || APP_STATE.classConfig;
  var list = (cfg && cfg.customDocs) || [];
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === docId) return list[i];
  }
  return null;
}

function getAllDocsForClassClient(classCfg) {
  var cfg = classCfg || APP_STATE.classConfig;
  var out = [
    BUILTIN_DOCS_META_CLIENT.AKTE,
    BUILTIN_DOCS_META_CLIENT.KK,
    BUILTIN_DOCS_META_CLIENT.DAPODIK,
    BUILTIN_DOCS_META_CLIENT.NISN,
    BUILTIN_DOCS_META_CLIENT.BIO_RAPOR
  ];
  ((cfg && cfg.customDocs) || []).forEach(function(cd) {
    out.push(cd);
  });
  return out;
}

function parseJsonSafe(str, fallback) {
  try {
    return str ? JSON.parse(str) : fallback;
  } catch (e) {
    return fallback;
  }
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// ==================== STATE GLOBAL APLIKASI ====================

var APP_STATE = {
  sessionToken: '',
  initialMode: 'admin',
  webAppUrl: '',
  spreadsheetUrl: '',
  config: {
    angkatanList: ['2026/2027'],
    kelasList: ['6A', '6B'],
    kelasByAngkatan: { '2026/2027': ['6A', '6B'] },
    customRT: [],
    customRW: [],
    logoConfig: {
      dataUrl: '',
      schoolName: 'Sistem Sinkronisasi Data Murid',
      size: 'medium',
      position: 'left'
    }
  },
  // State Admin (Terisolasi Per Kelas)
  adminStep: 'angkatan',
  selectedAngkatan: '',
  selectedKelas: '',
  classConfig: getDefaultClassConfigClient(),
  recapStudents: [],
  detailsCache: {},
  classFiltersMap: {},
  draftClassConfig: null,
  currentDetail: null,
  pendingSavePayload: null,
  importPreviewData: null,
  repairQueue: [],
  tempLogoDataUrl: '',
  // State Soft Recovery Timeout
  activeRequestId: 0,
  loaderInterval: null,
  loaderStartMs: 0,
  loaderCurrentTitle: '',
  loaderWarnSec: 20,
  loaderSoftTimeoutSec: 38,
  loaderTimedOut: false,
  // State Smart Auto-Refresh
  autoSyncTimer: null,
  autoSyncCountdown: 30,
  isFetchingRecap: false,
  // State Orang Tua
  parentAngkatan: '',
  parentKelas: '',
  parentCategories: [],
  parentCategory: '',
  parentStudents: [],
  parentStudentsLoadedFor: ''
};

// ==================== INISIALISASI SAAT HALAMAN DIMUAT ====================

function detectInitialModeFromUrl() {
  try {
    var params = new URLSearchParams(window.location.search || '');
    var mode = (params.get('mode') || params.get('view') || '').toLowerCase();
    if (mode === 'ortu' || mode === 'parent') return 'ortu';
  } catch (e) {}
  var attr = document.body.getAttribute('data-initial-mode');
  return attr === 'ortu' ? 'ortu' : 'admin';
}

function getPublicSiteBaseUrl() {
  try {
    if (window.location && window.location.protocol && window.location.protocol.indexOf('http') === 0) {
      return window.location.origin + window.location.pathname;
    }
  } catch (e) {}
  return document.body.getAttribute('data-webapp-url') || '';
}

function loadCachedLogoConfig() {
  try {
    var raw = localStorage.getItem('SDM_LOGO_CACHE');
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        APP_STATE.config.logoConfig = Object.assign({}, APP_STATE.config.logoConfig, parsed);
        applyLogoConfigToUI(true);
      }
    }
  } catch (e) {}
}

function saveCachedLogoConfig(logoCfg) {
  try {
    if (logoCfg && typeof logoCfg === 'object') {
      localStorage.setItem('SDM_LOGO_CACHE', JSON.stringify(logoCfg));
    }
  } catch (e) {}
}

document.addEventListener('DOMContentLoaded', function() {
  APP_STATE.initialMode = detectInitialModeFromUrl();
  APP_STATE.webAppUrl = getPublicSiteBaseUrl();

  // Terapkan langsung logo & favicon dari cache browser agar tab langsung berubah tanpa jeda
  loadCachedLogoConfig();
  populateMasterDropdowns();
  setupGlobalListeners();

  var apiUrl = String(window.GAS_API_URL || '').trim();
  if (!apiUrl || apiUrl.indexOf('TEMPEL_URL_WEB_APP') !== -1) {
    showScreen('view-login');
    var errBox = document.getElementById('login-error-box');
    if (errBox) {
      errBox.textContent = '⚠️ Konfigurasi belum selesai: buka index.html, lalu tempel URL Web App Google Apps Script (/exec) pada baris window.GAS_API_URL.';
      errBox.classList.remove('hidden');
    }
    return;
  }

  if (APP_STATE.initialMode === 'ortu') {
    initParentPortal(false);
  } else {
    var savedToken = '';
    try { savedToken = sessionStorage.getItem('SDM_SESSION_TOKEN') || ''; } catch (e) {}

    if (savedToken) {
      var reqId = beginRequest();
      showLoader('Memeriksa Sesi...', 'Menghubungkan ke database Google Sheets.');
      google.script.run
        .withSuccessHandler(function(res) {
          if (isRequestStale(reqId)) return;
          hideLoader();
          if (res && res.config) {
            mergeServerConfig(res.config);
            applyLogoConfigToUI();
            populateMasterDropdowns();
          }
          if (res && res.authenticated) {
            APP_STATE.sessionToken = savedToken;
            APP_STATE.spreadsheetUrl = res.spreadsheetUrl || '';
            enterAdminDashboard();
          } else {
            clearSessionToken();
            showScreen('view-login');
          }
        })
        .withFailureHandler(function(err) {
          if (isRequestStale(reqId)) return;
          hideLoader();
          showScreen('view-login');
          if (err && err.message) showToast(err.message, 'error');
        })
        .checkSession(savedToken);
    } else {
      google.script.run
        .withSuccessHandler(function(res) {
          if (res && res.logoConfig) {
            APP_STATE.config.logoConfig = res.logoConfig;
            applyLogoConfigToUI();
          }
        })
        .withFailureHandler(function() {})
        .getParentInitData();
      showScreen('view-login');
    }
  }
});

function mergeServerConfig(cfg) {
  if (!cfg) return;
  APP_STATE.config = Object.assign({}, APP_STATE.config, cfg);
}

function setupGlobalListeners() {
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      var modals = document.querySelectorAll('.modal-backdrop:not(.hidden)');
      if (modals.length > 0) {
        var topModal = modals[modals.length - 1];
        topModal.classList.add('hidden');
        syncBodyScrollLock();
        updateAutoSyncIndicator();
      }
    }
  });
  document.addEventListener('visibilitychange', function() {
    updateAutoSyncIndicator();
  });
}

function getKelasListForAngkatan(angkatan) {
  var map = APP_STATE.config && APP_STATE.config.kelasByAngkatan;
  if (map && angkatan && Array.isArray(map[angkatan])) {
    return map[angkatan];
  }
  return (APP_STATE.config && APP_STATE.config.kelasList) || [];
}

function escapeJsStr(str) {
  return escapeHtml(String(str || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
}

// ==================== SOFT RECOVERY LOADER (ANTI LAYAR PUTIH BLANK) ====================

function beginRequest() {
  APP_STATE.activeRequestId++;
  return APP_STATE.activeRequestId;
}

function isRequestStale(reqId) {
  return reqId !== APP_STATE.activeRequestId;
}

function showLoader(title, sub, options) {
  var opts = options || {};
  var warnSec = opts.warnSec || 20;
  var softTimeoutSec = opts.reloadSec || opts.softTimeoutSec || 38;

  stopLoaderWatchdog();

  APP_STATE.loaderStartMs = Date.now();
  APP_STATE.loaderCurrentTitle = title || 'Memproses Data...';
  APP_STATE.loaderWarnSec = warnSec;
  APP_STATE.loaderSoftTimeoutSec = softTimeoutSec;
  APP_STATE.loaderTimedOut = false;

  document.getElementById('loader-title').textContent = APP_STATE.loaderCurrentTitle;
  document.getElementById('loader-sub').textContent = sub || 'Mohon tunggu sebentar, jangan tutup halaman ini.';
  document.getElementById('loader-elapsed').textContent = 'Waktu proses: 0 detik';
  document.getElementById('loader-slow-box').classList.add('hidden');
  document.getElementById('global-loader').classList.remove('hidden');

  APP_STATE.loaderInterval = setInterval(function() {
    var elapsed = Math.floor((Date.now() - APP_STATE.loaderStartMs) / 1000);
    var elapsedEl = document.getElementById('loader-elapsed');
    if (elapsedEl) elapsedEl.textContent = 'Waktu proses: ' + elapsed + ' detik';

    if (elapsed >= APP_STATE.loaderWarnSec) {
      var remain = Math.max(0, APP_STATE.loaderSoftTimeoutSec - elapsed);
      var slowBox = document.getElementById('loader-slow-box');
      var slowMsg = document.getElementById('loader-slow-msg');
      if (slowBox) slowBox.classList.remove('hidden');
      if (slowMsg) {
        slowMsg.innerHTML =
          'Koneksi sedang melambat atau server Google sedang sibuk. ' +
          'Layar akan dipulihkan otomatis dalam <strong>' + remain + ' detik</strong> (tanpa layar putih blank).';
      }
    }

    if (elapsed >= APP_STATE.loaderSoftTimeoutSec && !APP_STATE.loaderTimedOut) {
      triggerSoftTimeoutRecovery(false);
    }
  }, 1000);
}

function stopLoaderWatchdog() {
  if (APP_STATE.loaderInterval) {
    clearInterval(APP_STATE.loaderInterval);
    APP_STATE.loaderInterval = null;
  }
}

function hideLoader() {
  stopLoaderWatchdog();
  var slowBox = document.getElementById('loader-slow-box');
  var overlay = document.getElementById('global-loader');
  if (slowBox) slowBox.classList.add('hidden');
  if (overlay) overlay.classList.add('hidden');
}

function triggerSoftTimeoutRecovery(isManual) {
  if (APP_STATE.loaderTimedOut) return;
  APP_STATE.loaderTimedOut = true;

  APP_STATE.activeRequestId++;
  APP_STATE.isFetchingRecap = false;
  hideLoader();

  var processName = APP_STATE.loaderCurrentTitle || 'pemrosesan data';
  var timeStr = new Date().toLocaleTimeString('id-ID');
  var msg = (isManual
    ? 'Anda menghentikan loading pada proses "' + processName + '" (' + timeStr + '). '
    : 'Proses "' + processName + '" melewati batas waktu karena jaringan atau server lambat (' + timeStr + '). ') +
    'Layar dipulihkan tanpa reload penuh. Klik "Cek Data Terbaru" untuk memastikan apakah perubahan terakhir Anda sudah masuk ke Spreadsheet.';

  var banner = document.getElementById('reload-recovery-banner');
  var msgEl = document.getElementById('reload-recovery-msg');
  if (msgEl) msgEl.textContent = msg;
  if (banner) banner.classList.remove('hidden');

  showToast('Loading terlalu lama — layar dipulihkan otomatis. Silakan klik "Cek Data Terbaru".', 'warning');
}

function retryAfterSoftRecovery() {
  dismissRecoveryBanner();
  if (!document.getElementById('view-admin').classList.contains('hidden') && APP_STATE.adminStep === 'rekap') {
    loadAdminRecap(false);
  } else if (!document.getElementById('view-parent').classList.contains('hidden') && APP_STATE.parentKelas) {
    loadParentRecap(true);
  } else {
    showToast('Koneksi siap. Silakan lanjutkan aktivitas Anda.', 'info');
  }
}

function dismissRecoveryBanner() {
  var banner = document.getElementById('reload-recovery-banner');
  if (banner) banner.classList.add('hidden');
}

// ==================== UTILITAS UI, TOAST & FORMATTER ====================

function showScreen(screenId) {
  ['view-login', 'view-parent', 'view-admin'].forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.classList.toggle('hidden', id !== screenId);
  });
  if (screenId !== 'view-admin') stopAutoSync();
}

function showToast(message, type) {
  var container = document.getElementById('toast-container');
  var toast = document.createElement('div');
  var icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  var t = type || 'info';
  toast.className = 'toast toast-' + t;
  toast.innerHTML = '<span>' + (icons[t] || 'ℹ️') + '</span> <span>' + escapeHtml(message) + '</span>';
  container.appendChild(toast);

  setTimeout(function() {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.25s ease';
    setTimeout(function() {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 260);
  }, 4600);
}

function syncBodyScrollLock() {
  document.body.style.overflow = isAnyModalOpen() ? 'hidden' : '';
}

function openModal(modalId) {
  var el = document.getElementById(modalId);
  if (el) {
    el.classList.remove('hidden');
    syncBodyScrollLock();
    updateAutoSyncIndicator();
  }
}

function closeModal(modalId) {
  var el = document.getElementById(modalId);
  if (el) {
    el.classList.add('hidden');
    syncBodyScrollLock();
    updateAutoSyncIndicator();
  }
}

function isAnyModalOpen() {
  return document.querySelectorAll('.modal-backdrop:not(.hidden)').length > 0;
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function togglePasswordVisibility(inputId, btnId) {
  var input = document.getElementById(inputId);
  var btn = document.getElementById(btnId);
  if (!input || !btn) return;
  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = '👀';
  } else {
    input.type = 'password';
    btn.textContent = '🙈';
  }
}

function forceUppercase(el) {
  if (!el) return;
  var pos = el.selectionStart;
  el.value = el.value.toUpperCase();
  try { el.setSelectionRange(pos, pos); } catch (e) {}
}

function toTitleCase(str) {
  return String(str || '').toLowerCase().replace(/(^|[\s\/\-])([^\s\/\-])/g, function(match, sep, ch) {
    return sep + ch.toUpperCase();
  });
}

function forceTitleCase(el) {
  if (!el) return;
  var pos = el.selectionStart;
  el.value = toTitleCase(el.value);
  try { el.setSelectionRange(pos, pos); } catch (e) {}
}

function enforceNumericOnly(el, warnId, expectedLen, label) {
  if (!el) return;
  var cleaned = el.value.replace(/[^0-9]/g, '');
  if (el.value !== cleaned) el.value = cleaned;
  if (warnId) {
    var warnEl = document.getElementById(warnId);
    if (!warnEl) return;
    if (cleaned.length > 0 && expectedLen > 0 && cleaned.length !== expectedLen) {
      warnEl.textContent = '⚠️ Peringatan lunak: ' + label + ' saat ini ' + cleaned.length + ' digit (standar ' + expectedLen + ' digit).';
      warnEl.classList.remove('hidden');
    } else {
      warnEl.classList.add('hidden');
    }
  }
}

// ==================== AUTO-MATCH CERDAS SISI CLIENT ====================

function compactKeyClient(str) {
  return String(str || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function normalizeGenderClient(val) {
  var s = String(val || '').replace(/\s+/g, ' ').trim().toUpperCase();
  if (!s) return '';
  if (s === 'L' || s === 'LAKI-LAKI' || s === 'LAKI LAKI' || s === 'LK' || s === 'PRIA') return 'Laki-laki';
  if (s === 'P' || s === 'PEREMPUAN' || s === 'PR' || s === 'WANITA') return 'Perempuan';
  return String(val || '').trim();
}

function normalizeAgamaClient(val) {
  var s = String(val || '').replace(/\s+/g, ' ').trim();
  if (!s || s === '-') return s;
  var up = s.toUpperCase();
  if (up.indexOf('ISLAM') !== -1) return 'Islam';
  if (up.indexOf('KATOLIK') !== -1 || up.indexOf('KATHOLIK') !== -1) return 'Katolik';
  if (up.indexOf('PROTESTAN') !== -1 || up === 'KRISTEN' || up.indexOf('KRISTEN') !== -1) return 'Kristen Protestan';
  if (up.indexOf('HINDU') !== -1) return 'Hindu';
  if (up.indexOf('BUDDHA') !== -1 || up.indexOf('BUDHA') !== -1) return 'Buddha';
  if (up.indexOf('KHONGHUCU') !== -1 || up.indexOf('KONGHUCU') !== -1 || up.indexOf('KONG HU CU') !== -1 || up.indexOf('KHONG HU CU') !== -1) return 'Khonghucu';
  return s;
}

function normalizeJobClient(val, role) {
  var s = String(val || '').replace(/\s+/g, ' ').trim();
  if (!s || s === '-') return s;
  var low = s.toLowerCase();

  if (low === 'tidak bekerja' || low === 'belum bekerja' || low === 'belum/tidak bekerja' ||
      low === 'belum / tidak bekerja' || low === 'tidak/belum bekerja' ||
      low === 'ibu rumah tangga' || low === 'mengurus rumah tangga' || low === 'irt' ||
      low === 'tidak bekerja / ibu rumah tangga' || low === 'tidak bekerja/ibu rumah tangga') {
    return role === 'AYAH' ? 'Tidak Bekerja' : 'Tidak Bekerja / Ibu Rumah Tangga';
  }
  if (low === 'buruh' || low.indexOf('buruh harian') !== -1 || low.indexOf('pekerja pabrik') !== -1 ||
      low.indexOf('karyawan pabrik') !== -1 || low === 'buruh harian lepas / pekerja pabrik') {
    return 'Buruh Harian Lepas / Pekerja Pabrik';
  }
  if (low === 'karyawan swasta' || low === 'pegawai swasta' || low === 'swasta' || low === 'karyawan') return 'Karyawan Swasta';
  if (low === 'wiraswasta' || low === 'wirausaha' || low === 'pedagang' || low === 'dagang' || low === 'wiraswasta / pedagang' || low === 'wiraswasta/pedagang') return 'Wiraswasta / Pedagang';
  if (low === 'pns' || low === 'asn' || low === 'pns/asn' || low === 'pns / asn' || low === 'pegawai negeri' || low === 'pegawai negeri sipil') return 'PNS / ASN';
  if (low === 'tni' || low === 'polri' || low === 'polisi' || low === 'tentara' || low === 'tni/polri' || low === 'tni / polri' || low === 'pns/tni/polri') return 'TNI / POLRI';
  if (low === 'guru' || low === 'dosen' || low === 'guru / dosen' || low === 'guru/dosen') return 'Guru / Dosen';
  if (low === 'dokter' || low === 'perawat' || low === 'bidan' || low.indexOf('tenaga kesehatan') !== -1 || low === 'nakes') return 'Tenaga Kesehatan (Dokter / Perawat / Bidan)';
  if (low === 'bumn' || low === 'bumd' || low.indexOf('pegawai bumn') !== -1 || low.indexOf('karyawan bumn') !== -1 || low === 'pegawai bumn / bumd') return 'Pegawai BUMN / BUMD';
  if (low === 'petani' || low === 'pekebun' || low === 'peternak' || low === 'petani / pekebun / peternak') return 'Petani / Pekebun / Peternak';
  if (low === 'sopir' || low === 'supir' || low === 'ojek' || low === 'ojek online' || low === 'ojol' || low === 'driver' || low === 'transportasi' || low === 'sopir / ojek online / transportasi') return 'Sopir / Ojek Online / Transportasi';
  if (low === 'pensiunan' || low === 'pensiun' || low === 'purnawirawan') return 'Pensiunan';
  if (low === 'sudah meninggal' || low === 'meninggal' || low === 'meninggal dunia' || low === 'almarhum' || low === 'almarhumah' || low === 'alm' || low === 'alm.') return 'Sudah Meninggal';
  return toTitleCase(s);
}

function resolveBogorRegionClient(kecVal, kelVal) {
  var kecClean = String(kecVal || '').replace(/\s+/g, ' ').trim().toUpperCase()
    .replace(/^(KECAMATAN|KEC\.?)\s+/i, '')
    .replace(/\s*[-,]\s*KOTA\s+BOGOR$/i, '')
    .replace(/^KOTA\s+BOGOR\s*[-,]\s*/i, '')
    .trim();
  var kelClean = String(kelVal || '').replace(/\s+/g, ' ').trim().toUpperCase()
    .replace(/^(KELURAHAN|KEL\.?|DESA|DS\.?)\s+/i, '')
    .trim();

  var kecComp = compactKeyClient(kecClean);
  if (kecComp === 'TANAHSEREAL') kecComp = 'TANAHSAREAL';
  var kelComp = compactKeyClient(kelClean);
  if (kelComp === 'TANAHSEREAL') kelComp = 'TANAHSAREAL';

  var bogorKecs = Object.keys(KOTA_BOGOR_DATA);
  var matchedKec = '';
  for (var i = 0; i < bogorKecs.length; i++) {
    if (compactKeyClient(bogorKecs[i]) === kecComp) {
      matchedKec = bogorKecs[i];
      break;
    }
  }

  if (matchedKec) {
    var kels = KOTA_BOGOR_DATA[matchedKec];
    var matchedKel = '';
    for (var j = 0; j < kels.length; j++) {
      if (compactKeyClient(kels[j]) === kelComp) {
        matchedKel = kels[j];
        break;
      }
    }
    return { isBogor: true, kecamatan: matchedKec, kelurahan: matchedKel || kelClean };
  }

  if ((!kecComp || kecComp === 'KOTABOGOR' || kecComp === 'BOGOR') && kelComp) {
    for (var k = 0; k < bogorKecs.length; k++) {
      var listK = KOTA_BOGOR_DATA[bogorKecs[k]];
      for (var m = 0; m < listK.length; m++) {
        if (compactKeyClient(listK[m]) === kelComp) {
          return { isBogor: true, kecamatan: bogorKecs[k], kelurahan: listK[m] };
        }
      }
    }
  }

  return { isBogor: false, kecamatan: kecClean, kelurahan: kelClean };
}

function normalizeRtRwClient(val) {
  var digits = String(val || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  var num = parseInt(digits, 10);
  return isNaN(num) ? '' : String(num);
}

// ==================== PEMILIH TANGGAL 3-DROPDOWN (WAJIB DD/MM/YYYY) ====================

function getMaxDaysInMonth(monthStr, yearStr) {
  var m = parseInt(monthStr, 10);
  if (isNaN(m) || m < 1 || m > 12) return 31;
  var y = parseInt(yearStr, 10);
  if (isNaN(y)) y = 2024;
  return new Date(y, m, 0).getDate();
}

function buildDayOptionsHtml(maxDays, selectedDay) {
  var maxD = maxDays || 31;
  var html = '<option value="">Tanggal</option>';
  for (var d = 1; d <= maxD; d++) {
    var val = d < 10 ? ('0' + d) : String(d);
    html += '<option value="' + val + '"' + (selectedDay === val ? ' selected' : '') + '>' + val + '</option>';
  }
  return html;
}

function buildMonthOptionsHtml(selectedMonth) {
  var html = '<option value="">Bulan</option>';
  BULAN_LIST.forEach(function(b) {
    html += '<option value="' + b.val + '"' + (selectedMonth === b.val ? ' selected' : '') + '>' + b.label + '</option>';
  });
  return html;
}

function buildYearOptionsHtml(selectedYear) {
  var currentYear = new Date().getFullYear();
  var html = '<option value="">Tahun</option>';
  for (var y = currentYear; y >= 1990; y--) {
    var val = String(y);
    html += '<option value="' + val + '"' + (selectedYear === val ? ' selected' : '') + '>' + val + '</option>';
  }
  return html;
}

function initTripleDateDropdowns(prefix) {
  var dayEl = document.getElementById(prefix + '_tgl_day');
  var monEl = document.getElementById(prefix + '_tgl_month');
  var yrEl = document.getElementById(prefix + '_tgl_year');
  if (!dayEl || !monEl || !yrEl) return;

  var prevDay = dayEl.value, prevMon = monEl.value, prevYr = yrEl.value;
  dayEl.innerHTML = buildDayOptionsHtml(getMaxDaysInMonth(prevMon, prevYr), prevDay);
  monEl.innerHTML = buildMonthOptionsHtml(prevMon);
  yrEl.innerHTML = buildYearOptionsHtml(prevYr);
}

function syncTripleDate(prefix) {
  var dayEl = document.getElementById(prefix + '_tgl_day');
  var monEl = document.getElementById(prefix + '_tgl_month');
  var yrEl = document.getElementById(prefix + '_tgl_year');
  var hiddenEl = document.getElementById(prefix + '_Tanggal_Lahir');
  var badgeEl = document.getElementById(prefix + '_Tanggal_Lahir_badge');
  if (!dayEl || !monEl || !yrEl || !hiddenEl) return;

  var d = dayEl.value, m = monEl.value, y = yrEl.value;
  var maxDays = getMaxDaysInMonth(m, y);
  if (d && parseInt(d, 10) > maxDays) {
    d = maxDays < 10 ? ('0' + maxDays) : String(maxDays);
  }
  dayEl.innerHTML = buildDayOptionsHtml(maxDays, d);

  if (d && m && y) {
    var formatted = d + '/' + m + '/' + y;
    hiddenEl.value = formatted;
    if (badgeEl) {
      badgeEl.textContent = '✓ ' + formatted;
      badgeEl.classList.add('ready');
    }
  } else {
    hiddenEl.value = '';
    if (badgeEl) {
      badgeEl.textContent = 'Belum lengkap';
      badgeEl.classList.remove('ready');
    }
  }
}

function setTripleDateValue(prefix, ddmmyyyy) {
  var dayEl = document.getElementById(prefix + '_tgl_day');
  var monEl = document.getElementById(prefix + '_tgl_month');
  var yrEl = document.getElementById(prefix + '_tgl_year');
  if (!dayEl || !monEl || !yrEl) return;

  var match = String(ddmmyyyy || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (match) {
    var d = match[1], m = match[2], y = match[3];
    yrEl.innerHTML = buildYearOptionsHtml(y);
    if (!yrEl.querySelector('option[value="' + y + '"]')) {
      var opt = document.createElement('option');
      opt.value = y;
      opt.textContent = y;
      opt.selected = true;
      yrEl.appendChild(opt);
    }
    monEl.innerHTML = buildMonthOptionsHtml(m);
    dayEl.innerHTML = buildDayOptionsHtml(getMaxDaysInMonth(m, y), d);
  } else {
    dayEl.innerHTML = buildDayOptionsHtml(31, '');
    monEl.innerHTML = buildMonthOptionsHtml('');
    yrEl.innerHTML = buildYearOptionsHtml('');
  }
  syncTripleDate(prefix);
}

// Badge Status (4 Warna Admin vs 3 Warna Orang Tua)
function renderStatusBadge(status, isParentView) {
  var st = status || 'BELUM_LENGKAP';
  if (isParentView && st === 'VALID_CATATAN') st = 'VALID';

  switch (st) {
    case 'VALID':
      return '<span class="badge badge-valid">✓ Valid</span>';
    case 'VALID_CATATAN':
      return '<span class="badge badge-note">★ Valid dgn Catatan</span>';
    case 'TIDAK_SESUAI':
      return '<span class="badge badge-mismatch">✕ Belum Sesuai</span>';
    case 'VALID_DIPERBAIKI':
      return '<span class="badge badge-repaired">✓ Valid (Diperbaiki)</span>';
    default:
      return '<span class="badge badge-incomplete">○ Belum Lengkap</span>';
  }
}

// ==================== POPULATE DROPDOWN MASTER ====================

function populateJobSelectGroup(selector, list) {
  document.querySelectorAll(selector).forEach(function(sel) {
    var prev = sel.value;
    var html = '<option value="">-- Pilih Pekerjaan --</option>';
    list.forEach(function(p) {
      html += '<option value="' + escapeHtml(p) + '">' + escapeHtml(p) + '</option>';
    });
    sel.innerHTML = html;
    if (prev) sel.value = prev;
  });
}

function populateMasterDropdowns() {
  document.querySelectorAll('.select-agama').forEach(function(sel) {
    var prev = sel.value;
    var html = '<option value="">-- Pilih Agama --</option>';
    AGAMA_LIST.forEach(function(a) {
      html += '<option value="' + escapeHtml(a) + '">' + escapeHtml(a) + '</option>';
    });
    sel.innerHTML = html;
    if (prev) sel.value = prev;
  });

  populateJobSelectGroup('.select-pekerjaan-ayah', PEKERJAAN_AYAH_LIST);
  populateJobSelectGroup('.select-pekerjaan-ibu', PEKERJAAN_IBU_LIST);
  populateJobSelectGroup('.select-pekerjaan-wali', PEKERJAAN_WALI_LIST);

  ['akte', 'kk', 'dap', 'nisn', 'bio'].forEach(function(prefix) {
    initTripleDateDropdowns(prefix);
  });

  populateRtRwDropdowns();
  populateBogorKecamatanDropdown('kk_Kecamatan_select');
  populateBogorKecamatanDropdown('dap_Kecamatan_select');
}

function buildRtRwOptionsHtml(customArr, prefix) {
  var nums = [];
  for (var i = 1; i <= 20; i++) nums.push(i);
  (customArr || []).forEach(function(n) {
    var num = parseInt(n, 10);
    if (!isNaN(num) && nums.indexOf(num) === -1) nums.push(num);
  });
  nums.sort(function(a, b) { return a - b; });

  var html = '<option value="">-- Pilih ' + prefix + ' --</option>';
  nums.forEach(function(n) {
    var label = n < 10 ? ('0' + n) : String(n);
    html += '<option value="' + n + '">' + prefix + ' ' + label + '</option>';
  });
  return html;
}

function populateRtRwDropdowns() {
  var rtHtml = buildRtRwOptionsHtml(APP_STATE.config.customRT, 'RT');
  var rwHtml = buildRtRwOptionsHtml(APP_STATE.config.customRW, 'RW');

  document.querySelectorAll('.select-rt').forEach(function(sel) {
    var prev = sel.value;
    sel.innerHTML = rtHtml;
    if (prev) sel.value = prev;
  });

  document.querySelectorAll('.select-rw').forEach(function(sel) {
    var prev = sel.value;
    sel.innerHTML = rwHtml;
    if (prev) sel.value = prev;
  });
}

function populateBogorKecamatanDropdown(selectId) {
  var sel = document.getElementById(selectId);
  if (!sel) return;
  var prev = String(sel.value || '').toUpperCase();
  var html = '<option value="">-- Pilih Kecamatan Kota Bogor --</option>';
  Object.keys(KOTA_BOGOR_DATA).forEach(function(kec) {
    html += '<option value="' + escapeHtml(kec) + '">' + escapeHtml(kec) + '</option>';
  });
  sel.innerHTML = html;
  if (prev) sel.value = prev;
}

function populateKelurahanBogor(prefix, selectedKel) {
  var kecSel = document.getElementById(prefix + '_Kecamatan_select');
  var kelSel = document.getElementById(prefix + '_Kelurahan_select');
  if (!kecSel || !kelSel) return;

  var kec = String(kecSel.value || '').toUpperCase();
  var list = KOTA_BOGOR_DATA[kec] || [];
  var html = '<option value="">-- Pilih Kelurahan --</option>';
  list.forEach(function(kel) {
    html += '<option value="' + escapeHtml(kel) + '">' + escapeHtml(kel) + '</option>';
  });
  kelSel.innerHTML = html;
  if (selectedKel) {
    var targetComp = compactKeyClient(selectedKel);
    var matched = '';
    for (var i = 0; i < list.length; i++) {
      if (compactKeyClient(list[i]) === targetComp) {
        matched = list[i];
        break;
      }
    }
    kelSel.value = matched || String(selectedKel).toUpperCase();
  }
}

// ==================== AUTENTIKASI: LOGIN, LOGOUT & UBAH PASSWORD ====================

function clearSessionToken() {
  APP_STATE.sessionToken = '';
  try { sessionStorage.removeItem('SDM_SESSION_TOKEN'); } catch (e) {}
}

function handleAuthError(msg) {
  stopAutoSync();
  clearSessionToken();
  document.querySelectorAll('.modal-backdrop').forEach(function(m) { m.classList.add('hidden'); });
  syncBodyScrollLock();
  showScreen('view-login');
  showToast(msg || 'Sesi Anda telah berakhir. Silakan login kembali.', 'warning');
}

function handleLoginSubmit(event) {
  event.preventDefault();
  var passInput = document.getElementById('login-password');
  var errBox = document.getElementById('login-error-box');
  var pass = passInput.value;

  errBox.classList.add('hidden');
  if (!pass) return;

  var reqId = beginRequest();
  showLoader('Memverifikasi Kata Sandi...', 'Menghubungkan ke server Google Apps Script.');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (!res || !res.success) {
        errBox.textContent = (res && res.message) ? res.message : 'Login gagal.';
        errBox.classList.remove('hidden');
        passInput.select();
        return;
      }

      APP_STATE.sessionToken = res.token;
      mergeServerConfig(res.config);
      APP_STATE.spreadsheetUrl = res.spreadsheetUrl || '';

      try { sessionStorage.setItem('SDM_SESSION_TOKEN', res.token); } catch (e) {}
      passInput.value = '';
      applyLogoConfigToUI();
      populateMasterDropdowns();
      showToast('Login berhasil. Selamat datang!', 'success');
      enterAdminDashboard();
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      errBox.textContent = 'Gagal terhubung ke server: ' + err.message;
      errBox.classList.remove('hidden');
    })
    .loginAdmin(pass);
}

function handleLogout() {
  var token = APP_STATE.sessionToken;
  stopAutoSync();
  var reqId = beginRequest();
  showLoader('Keluar dari Sistem...', 'Menutup sesi keamanan.');
  google.script.run
    .withSuccessHandler(function() { if (!isRequestStale(reqId)) finishLogoutUI(); })
    .withFailureHandler(function() { if (!isRequestStale(reqId)) finishLogoutUI(); })
    .logoutAdmin(token);
}

function finishLogoutUI() {
  hideLoader();
  clearSessionToken();
  APP_STATE.selectedAngkatan = '';
  APP_STATE.selectedKelas = '';
  APP_STATE.recapStudents = [];
  APP_STATE.detailsCache = {};
  document.querySelectorAll('.modal-backdrop').forEach(function(m) { m.classList.add('hidden'); });
  syncBodyScrollLock();
  document.getElementById('login-password').value = '';
  document.getElementById('login-error-box').classList.add('hidden');
  showScreen('view-login');
  showToast('Anda telah keluar dari aplikasi.', 'info');
}

function openChangePasswordModal() {
  document.getElementById('cp-token').value = '';
  document.getElementById('cp-new-pass').value = '';
  document.getElementById('cp-confirm-pass').value = '';
  document.getElementById('pass-token-status').textContent = '';
  openModal('modal-change-password');
}

function requestPasswordChangeToken() {
  var btn = document.getElementById('btn-req-pass-token');
  var statusEl = document.getElementById('pass-token-status');
  btn.disabled = true;
  var reqId = beginRequest();
  showLoader('Mengirim Token Email...', 'Mengirim kode verifikasi 6 digit ke email Anda.');

  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      btn.disabled = false;
      if (res && res.success) {
        statusEl.textContent = res.message;
        statusEl.style.color = '#166534';
        showToast(res.message, 'success');
      } else {
        statusEl.textContent = (res && res.message) ? res.message : 'Gagal mengirim token.';
        statusEl.style.color = '#991B1B';
        showToast(statusEl.textContent, 'error');
      }
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      btn.disabled = false;
      showToast('Gagal mengirim email token: ' + err.message, 'error');
    })
    .requestEmailToken('CHANGE_PASSWORD', APP_STATE.sessionToken);
}

function submitChangePassword() {
  var token = document.getElementById('cp-token').value.trim();
  var newPass = document.getElementById('cp-new-pass').value.trim();
  var confirmPass = document.getElementById('cp-confirm-pass').value.trim();

  if (!token || token.length < 6) return showToast('Masukkan 6 digit kode token dari email Anda.', 'warning');
  if (newPass.length < 6) return showToast('Password baru minimal 6 karakter.', 'warning');
  if (newPass !== confirmPass) return showToast('Konfirmasi password baru tidak cocok.', 'error');

  var reqId = beginRequest();
  showLoader('Memperbarui Password...', 'Memverifikasi token keamanan.');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.success) {
        closeModal('modal-change-password');
        showToast(res.message, 'success');
      } else {
        showToast((res && res.message) ? res.message : 'Gagal mengubah password.', 'error');
      }
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Error: ' + err.message, 'error');
    })
    .confirmChangePassword(token, newPass);
}

// ==================== HELPER STATUS DINAMIS, KUNCI & UPDATE IN-MEMORY ====================

function getStudentCatStatusObj(student, cat) {
  if (!student || !cat) return { status: 'BELUM_LENGKAP', keterangan: '' };
  if (cat.id === 'akte_kk') {
    return { status: student.Status_Akte_KK || 'BELUM_LENGKAP', keterangan: student.Keterangan_Akte_KK || '' };
  }
  if (cat.id === 'dapodik_kk') {
    return { status: student.Status_Dapodik_KK || 'BELUM_LENGKAP', keterangan: student.Keterangan_Dapodik_KK || '' };
  }
  if (cat.id === 'nisn_kk_dapodik') {
    return { status: student.Status_NISN_KK_Dapodik || 'BELUM_LENGKAP', keterangan: student.Keterangan_NISN_KK_Dapodik || '' };
  }
  if (cat.id === 'bio_rapor') {
    return { status: student.Status_Bio_Rapor || 'BELUM_LENGKAP', keterangan: student.Keterangan_Bio_Rapor || '' };
  }
  var customMap = parseJsonSafe(student.Status_Kustom_JSON, {});
  var entry = customMap[cat.id];
  return entry
    ? { status: entry.status || 'BELUM_LENGKAP', keterangan: entry.keterangan || '' }
    : { status: 'BELUM_LENGKAP', keterangan: 'Belum dievaluasi' };
}

function isStudentLocked(student) {
  return !!(student && String(student.Terkunci) === 'TRUE');
}

function isStudentAllValidClient(student, classCfg) {
  var cfg = classCfg || APP_STATE.classConfig;
  var cats = (cfg && cfg.categories) || [];
  if (cats.length === 0) return false;
  for (var i = 0; i < cats.length; i++) {
    var st = getStudentCatStatusObj(student, cats[i]).status;
    if (st !== 'VALID' && st !== 'VALID_CATATAN' && st !== 'VALID_DIPERBAIKI') return false;
  }
  return true;
}

function studentHasAnyMismatch(student, classCfg) {
  var cfg = classCfg || APP_STATE.classConfig;
  var cats = (cfg && cfg.categories) || [];
  for (var i = 0; i < cats.length; i++) {
    if (getStudentCatStatusObj(student, cats[i]).status === 'TIDAK_SESUAI') return true;
  }
  return false;
}

function studentHasDocClient(student, docId) {
  if (!student) return false;
  if (docId === 'AKTE') return student.Punya_Akte === 'TRUE';
  if (docId === 'KK') return student.Punya_KK === 'TRUE';
  if (docId === 'DAPODIK') return student.Punya_Dapodik === 'TRUE';
  if (docId === 'NISN') return student.Punya_NISN === 'TRUE';
  if (docId === 'BIO_RAPOR') return student.Punya_Bio_Rapor === 'TRUE';
  var map = parseJsonSafe(student.Punya_Kustom_JSON, {});
  return !!(map[docId] && map[docId].punya === 'TRUE');
}

function getStudentSkipReasonClient(student, docId) {
  if (!student) return '';
  if (docId === 'AKTE') return student.Alasan_Skip_Akte || '';
  if (docId === 'KK') return student.Alasan_Skip_KK || '';
  if (docId === 'DAPODIK') return student.Alasan_Skip_Dapodik || '';
  if (docId === 'NISN') return student.Alasan_Skip_NISN || '';
  if (docId === 'BIO_RAPOR') return student.Alasan_Skip_Bio_Rapor || '';
  var map = parseJsonSafe(student.Punya_Kustom_JSON, {});
  return (map[docId] && map[docId].alasanSkip) || '';
}

function upsertStudentInMemory(rekapObj, detailObj, serverTime) {
  if (!rekapObj || !rekapObj.ID_Murid) return;
  var id = rekapObj.ID_Murid;
  var list = APP_STATE.recapStudents || [];
  var foundIdx = -1;
  for (var i = 0; i < list.length; i++) {
    if (list[i].ID_Murid === id) {
      foundIdx = i;
      break;
    }
  }
  if (foundIdx !== -1) list[foundIdx] = rekapObj;
  else list.push(rekapObj);

  list.sort(function(a, b) {
    return String(a.Nama_Tampil || '').localeCompare(String(b.Nama_Tampil || ''));
  });
  APP_STATE.recapStudents = list;

  if (detailObj) {
    APP_STATE.detailsCache[id] = detailObj;
  } else if (APP_STATE.detailsCache[id]) {
    APP_STATE.detailsCache[id].rekap = rekapObj;
  }

  if (serverTime) {
    document.getElementById('last-sync-label').textContent = 'Terakhir sinkron: ' + serverTime;
  }
  APP_STATE.autoSyncCountdown = 30;
  updateRecapStats();
  renderAdminRecapTable();
}

function removeStudentFromMemory(idMurid) {
  APP_STATE.recapStudents = (APP_STATE.recapStudents || []).filter(function(s) {
    return s.ID_Murid !== idMurid;
  });
  delete APP_STATE.detailsCache[idMurid];
  updateRecapStats();
  renderAdminRecapTable();
}

// ==================== NAVIGASI ADMIN: ANGKATAN -> KELAS -> REKAP ====================

function enterAdminDashboard() {
  showScreen('view-admin');
  adminGoToAngkatan();
}

function setAdminStep(step) {
  APP_STATE.adminStep = step;
  ['angkatan', 'kelas', 'rekap'].forEach(function(s) {
    document.getElementById('admin-step-' + s).classList.toggle('hidden', s !== step);
  });

  var pill = document.getElementById('autosync-pill');
  if (step === 'rekap') {
    pill.classList.remove('hidden');
    startAutoSync();
  } else {
    pill.classList.add('hidden');
    stopAutoSync();
  }
}

function adminGoToAngkatan() {
  APP_STATE.selectedAngkatan = '';
  APP_STATE.selectedKelas = '';
  APP_STATE.detailsCache = {};
  setAdminStep('angkatan');
  renderAdminAngkatanCards();
}

function renderAdminAngkatanCards() {
  var grid = document.getElementById('admin-angkatan-grid');
  var list = APP_STATE.config.angkatanList || [];

  if (list.length === 0) {
    grid.innerHTML =
      '<div class="card" style="grid-column:1/-1;text-align:center;padding:34px;">' +
        '<strong>Belum ada Tahun Angkatan</strong>' +
        '<p class="hint-text">Klik tombol <strong>+ Tambah Angkatan</strong> di kanan atas untuk membuat angkatan baru.</p>' +
      '</div>';
    return;
  }

  var html = '';
  list.forEach(function(angk) {
    var klsCount = getKelasListForAngkatan(angk).length;
    var safeJs = escapeJsStr(angk);
    html += '<div class="select-card">' +
      '<div class="select-card-clickable" onclick="selectAdminAngkatan(\'' + safeJs + '\')">' +
        '<div class="select-card-icon">🎓</div>' +
        '<div class="select-card-title">' + escapeHtml(angk) + '</div>' +
        '<div class="select-card-sub">' + klsCount + ' kelas terdaftar • Klik untuk buka</div>' +
      '</div>' +
      '<div class="select-card-actions">' +
        '<button type="button" class="btn btn-outline btn-xs" onclick="openRenameMasterModal(\'angkatan\', \'' + safeJs + '\')">✏️ Edit Nama</button>' +
        '<button type="button" class="btn btn-danger-outline btn-xs" onclick="openDeleteMasterModal(\'angkatan\', \'' + safeJs + '\')">🗑 Hapus</button>' +
      '</div>' +
    '</div>';
  });
  grid.innerHTML = html;
}

function selectAdminAngkatan(angkatan) {
  APP_STATE.selectedAngkatan = angkatan;
  document.getElementById('admin-selected-angkatan-label').textContent = angkatan;
  document.getElementById('admin-selected-angkatan-title').textContent = angkatan;
  adminGoToKelas();
}

function adminGoToKelas() {
  if (!APP_STATE.selectedAngkatan) return adminGoToAngkatan();
  APP_STATE.selectedKelas = '';
  APP_STATE.detailsCache = {};
  setAdminStep('kelas');
  renderAdminKelasCards();
}

function renderAdminKelasCards() {
  var grid = document.getElementById('admin-kelas-grid');
  var list = getKelasListForAngkatan(APP_STATE.selectedAngkatan);

  if (list.length === 0) {
    grid.innerHTML =
      '<div class="card" style="grid-column:1/-1;text-align:center;padding:34px;">' +
        '<strong>Belum ada kelas di Angkatan ' + escapeHtml(APP_STATE.selectedAngkatan) + '</strong>' +
        '<p class="hint-text">Klik tombol <strong>+ Tambah Kelas</strong> di kanan atas untuk menambahkan kelas baru.</p>' +
      '</div>';
    return;
  }

  var html = '';
  list.forEach(function(kls) {
    var safeJs = escapeJsStr(kls);
    html += '<div class="select-card">' +
      '<div class="select-card-clickable" onclick="selectAdminKelas(\'' + safeJs + '\')">' +
        '<div class="select-card-icon">🏫</div>' +
        '<div class="select-card-title">Kelas ' + escapeHtml(kls) + '</div>' +
        '<div class="select-card-sub">Angkatan ' + escapeHtml(APP_STATE.selectedAngkatan) + ' • Pengaturan terpisah</div>' +
      '</div>' +
      '<div class="select-card-actions">' +
        '<button type="button" class="btn btn-outline btn-xs" onclick="openRenameMasterModal(\'kelas\', \'' + safeJs + '\')">✏️ Edit Nama</button>' +
        '<button type="button" class="btn btn-danger-outline btn-xs" onclick="openDeleteMasterModal(\'kelas\', \'' + safeJs + '\')">🗑 Hapus</button>' +
      '</div>' +
    '</div>';
  });
  grid.innerHTML = html;
}

function selectAdminKelas(kelas) {
  APP_STATE.selectedKelas = kelas;
  APP_STATE.recapStudents = [];
  APP_STATE.detailsCache = {};
  document.getElementById('rekap-kelas-title').textContent = kelas;
  document.getElementById('rekap-angkatan-title').textContent = APP_STATE.selectedAngkatan;
  var statKlsBadge = document.getElementById('stat-kelas-badge');
  if (statKlsBadge) statKlsBadge.textContent = kelas + ' (' + APP_STATE.selectedAngkatan + ')';
  setAdminStep('rekap');
  loadAdminRecap(false);
}

// ==================== LOAD REKAP, CACHE DETAIL & SINKRON ULANG KHUSUS KELAS ====================

function getActiveClassFilterKey() {
  return APP_STATE.selectedAngkatan + '||' + APP_STATE.selectedKelas;
}

function manualRefreshRecap() {
  APP_STATE.autoSyncCountdown = 30;
  loadAdminRecap(false);
}

function loadAdminRecap(isSilent) {
  if (!APP_STATE.selectedAngkatan || !APP_STATE.selectedKelas) return;
  if (APP_STATE.isFetchingRecap) return;

  APP_STATE.isFetchingRecap = true;
  var reqId = isSilent ? APP_STATE.activeRequestId : beginRequest();
  var reqAngk = APP_STATE.selectedAngkatan;
  var reqKls = APP_STATE.selectedKelas;

  if (!isSilent) {
    showLoader('Memuat Data Kelas ' + reqKls + '...', 'Mengambil pengaturan kelas, rekap status & cache berkas agar edit cepat.');
  }

  google.script.run
    .withSuccessHandler(function(res) {
      APP_STATE.isFetchingRecap = false;
      if (!isSilent && isRequestStale(reqId)) return;
      if (!isSilent) hideLoader();

      if (APP_STATE.selectedAngkatan !== reqAngk || APP_STATE.selectedKelas !== reqKls) return;

      if (res && res.authError) return handleAuthError(res.message);
      if (!res || !res.success) {
        if (!isSilent) showToast((res && res.message) ? res.message : 'Gagal memuat rekap.', 'error');
        return;
      }

      APP_STATE.classConfig = res.classConfig || getDefaultClassConfigClient();
      APP_STATE.recapStudents = res.students || [];
      APP_STATE.detailsCache = res.detailsMap || {};

      document.getElementById('last-sync-label').textContent = 'Terakhir sinkron: ' + (res.serverTime || '-');
      APP_STATE.autoSyncCountdown = 30;

      populateFilterCategoryDropdown();
      updateRecapStats();
      renderAdminRecapTable();
      if (!isSilent) {
        showToast('Data Kelas ' + reqKls + ' siap (mode cepat aktif).', 'success');
      }
    })
    .withFailureHandler(function(err) {
      APP_STATE.isFetchingRecap = false;
      if (!isSilent && isRequestStale(reqId)) return;
      if (!isSilent) {
        hideLoader();
        showToast('Gagal memuat data: ' + err.message, 'error');
      }
    })
    .getClassRecap(APP_STATE.sessionToken, reqAngk, reqKls);
}

function resyncAllClassStudents() {
  if (!APP_STATE.selectedAngkatan || !APP_STATE.selectedKelas) return;
  if (APP_STATE.isFetchingRecap) return;

  APP_STATE.isFetchingRecap = true;
  var reqId = beginRequest();
  showLoader(
    'Sinkron Ulang Kelas ' + APP_STATE.selectedKelas + '...',
    'Mengecek ulang seluruh berkas khusus kelas ini tanpa mengganggu kelas lain.',
    { warnSec: 28, softTimeoutSec: 55 }
  );

  google.script.run
    .withSuccessHandler(function(res) {
      APP_STATE.isFetchingRecap = false;
      if (isRequestStale(reqId)) return;
      hideLoader();

      if (res && res.authError) return handleAuthError(res.message);
      if (!res || !res.success) {
        showToast((res && res.message) ? res.message : 'Gagal sinkron ulang kelas.', 'error');
        return;
      }

      if (res.classConfig) APP_STATE.classConfig = res.classConfig;
      APP_STATE.recapStudents = res.students || [];
      APP_STATE.detailsCache = res.detailsMap || {};
      if (res.customRT) APP_STATE.config.customRT = res.customRT;
      if (res.customRW) APP_STATE.config.customRW = res.customRW;
      populateRtRwDropdowns();

      document.getElementById('last-sync-label').textContent = 'Terakhir sinkron: ' + (res.serverTime || '-');
      APP_STATE.autoSyncCountdown = 30;
      populateFilterCategoryDropdown();
      updateRecapStats();
      renderAdminRecapTable();
      showToast(res.message, 'success');
    })
    .withFailureHandler(function(err) {
      APP_STATE.isFetchingRecap = false;
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Gagal sinkron ulang: ' + err.message, 'error');
    })
    .resyncClassData(APP_STATE.sessionToken, APP_STATE.selectedAngkatan, APP_STATE.selectedKelas);
}

// ==================== DASHBOARD STATISTIK DINAMIS ====================

function updateRecapStats() {
  var list = APP_STATE.recapStudents || [];
  var cats = (APP_STATE.classConfig && APP_STATE.classConfig.categories) || [];
  var customDocCount = ((APP_STATE.classConfig && APP_STATE.classConfig.customDocs) || []).length;

  var lockedCount = 0;
  list.forEach(function(s) { if (isStudentLocked(s)) lockedCount++; });

  document.getElementById('stat-total').textContent = list.length;
  var lockBadge = document.getElementById('stat-locked-badge');
  if (lockBadge) lockBadge.textContent = '🔒 ' + lockedCount + ' Terkunci';

  var subEl = document.getElementById('stat-class-meta-sub');
  if (subEl) {
    subEl.textContent = cats.length + ' kategori perbandingan aktif' +
      (customDocCount > 0 ? (' • ' + customDocCount + ' jenis berkas tambahan') : '') +
      ' — klik angka kartu di bawah untuk filter cepat';
  }

  var grid = document.getElementById('stats-categories-grid');
  if (cats.length === 0) {
    grid.innerHTML = '<div class="card">Belum ada kategori perbandingan aktif di kelas ini. Klik <strong>🎛️ Pengaturan Kelas &amp; Kategori</strong> untuk menambahkan.</div>';
    return;
  }

  var html = '';
  cats.forEach(function(cat) {
    var b = { valid: 0, note: 0, err: 0, rep: 0, inc: 0 };
    list.forEach(function(s) {
      var st = getStudentCatStatusObj(s, cat).status;
      if (st === 'VALID') b.valid++;
      else if (st === 'VALID_CATATAN') b.note++;
      else if (st === 'TIDAK_SESUAI') b.err++;
      else if (st === 'VALID_DIPERBAIKI') b.rep++;
      else b.inc++;
    });

    var safeCatId = escapeJsStr(cat.id);
    html += '<div class="stat-cat-card cat-' + escapeHtml(cat.color || 'teal') + '">' +
      '<div class="stat-cat-title">' +
        '<span>' + escapeHtml(cat.icon || '📑') + ' ' + escapeHtml(cat.name) + '</span>' +
        '<span class="badge badge-incomplete" style="font-size:10.5px;cursor:pointer;" onclick="quickFilterByStat(\'' + safeCatId + '\', \'BELUM_LENGKAP\')" title="Filter Belum Lengkap">Abu: ' + b.inc + '</span>' +
      '</div>' +
      '<div class="stat-cat-metrics">' +
        '<div class="mini-stat ms-valid" onclick="quickFilterByStat(\'' + safeCatId + '\', \'VALID\')" title="Klik untuk tampilkan hanya ' + escapeHtml(cat.name) + ' yang Valid">' +
          '<div class="ms-val">' + b.valid + '</div><div class="ms-lbl">Valid</div>' +
        '</div>' +
        '<div class="mini-stat ms-note" onclick="quickFilterByStat(\'' + safeCatId + '\', \'VALID_CATATAN\')" title="Klik untuk tampilkan Valid Catatan">' +
          '<div class="ms-val">' + b.note + '</div><div class="ms-lbl">Catatan</div>' +
        '</div>' +
        '<div class="mini-stat ms-err" onclick="quickFilterByStat(\'' + safeCatId + '\', \'TIDAK_SESUAI\')" title="Klik untuk tampilkan Belum Sesuai">' +
          '<div class="ms-val">' + b.err + '</div><div class="ms-lbl">Beda</div>' +
        '</div>' +
        '<div class="mini-stat ms-rep" onclick="quickFilterByStat(\'' + safeCatId + '\', \'VALID_DIPERBAIKI\')" title="Klik untuk tampilkan Valid Diperbaiki">' +
          '<div class="ms-val">' + b.rep + '</div><div class="ms-lbl">Diperbaiki</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  });

  grid.innerHTML = html;
}

function quickFilterByStat(catId, statusVal) {
  document.getElementById('filter-category').value = catId;
  document.getElementById('filter-status').value = statusVal;
  saveCurrentClassFilters();
  renderAdminRecapTable();
}

// ==================== SISTEM FILTER RAPI & KOLOM TABEL FOKUS ====================

function populateFilterCategoryDropdown() {
  var sel = document.getElementById('filter-category');
  if (!sel) return;
  var cats = (APP_STATE.classConfig && APP_STATE.classConfig.categories) || [];
  var html = '<option value="ALL">📊 Semua Kategori (' + cats.length + ' Kategori)</option>';
  cats.forEach(function(c) {
    html += '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.icon || '📑') + ' Fokus: ' + escapeHtml(c.name) + '</option>';
  });
  sel.innerHTML = html;

  var saved = APP_STATE.classFiltersMap[getActiveClassFilterKey()] || {
    search: '', category: 'ALL', status: '', completeness: ''
  };
  var validCat = (saved.category === 'ALL') || cats.some(function(c) { return c.id === saved.category; });

  document.getElementById('filter-search').value = saved.search || '';
  sel.value = validCat ? saved.category : 'ALL';
  document.getElementById('filter-status').value = saved.status || '';
  document.getElementById('filter-completeness').value = saved.completeness || '';
}

function saveCurrentClassFilters() {
  if (!APP_STATE.selectedAngkatan || !APP_STATE.selectedKelas) return;
  APP_STATE.classFiltersMap[getActiveClassFilterKey()] = {
    search: document.getElementById('filter-search').value || '',
    category: document.getElementById('filter-category').value || 'ALL',
    status: document.getElementById('filter-status').value || '',
    completeness: document.getElementById('filter-completeness').value || ''
  };
}

function onFilterCategoryChange() {
  saveCurrentClassFilters();
  renderAdminRecapTable();
}

function resetRecapFilters(skipRender) {
  document.getElementById('filter-search').value = '';
  document.getElementById('filter-category').value = 'ALL';
  document.getElementById('filter-status').value = '';
  document.getElementById('filter-completeness').value = '';
  saveCurrentClassFilters();
  if (!skipRender) renderAdminRecapTable();
}

function getVisibleCategoriesForTable() {
  var cats = (APP_STATE.classConfig && APP_STATE.classConfig.categories) || [];
  var chosen = document.getElementById('filter-category').value || 'ALL';
  if (chosen === 'ALL') return cats;
  return cats.filter(function(c) { return c.id === chosen; });
}

function getFilteredRecapList() {
  saveCurrentClassFilters();
  var q = (document.getElementById('filter-search').value || '').trim().toLowerCase();
  var fCat = document.getElementById('filter-category').value || 'ALL';
  var fStatus = document.getElementById('filter-status').value || '';
  var fComp = document.getElementById('filter-completeness').value || '';

  var allCats = (APP_STATE.classConfig && APP_STATE.classConfig.categories) || [];
  var visibleCats = getVisibleCategoriesForTable();
  var allDocs = getAllDocsForClassClient(APP_STATE.classConfig);

  return (APP_STATE.recapStudents || []).filter(function(s) {
    if (q) {
      var hay = String(s.Nama_Tampil || '');
      visibleCats.forEach(function(c) {
        hay += ' ' + getStudentCatStatusObj(s, c).keterangan;
      });
      if (hay.toLowerCase().indexOf(q) === -1) return false;
    }

    if (fStatus) {
      if (fStatus === 'LOCKED') {
        if (!isStudentLocked(s)) return false;
      } else if (fStatus === 'UNLOCKED') {
        if (isStudentLocked(s)) return false;
      } else if (fStatus === 'ALL_VALID') {
        if (fCat === 'ALL') {
          if (!isStudentAllValidClient(s, APP_STATE.classConfig)) return false;
        } else {
          var stOne = getStudentCatStatusObj(s, visibleCats[0]).status;
          if (stOne !== 'VALID' && stOne !== 'VALID_CATATAN' && stOne !== 'VALID_DIPERBAIKI') return false;
        }
      } else if (fCat !== 'ALL' && visibleCats.length > 0) {
        if (getStudentCatStatusObj(s, visibleCats[0]).status !== fStatus) return false;
      } else {
        if (fStatus === 'VALID') {
          var allGreen = allCats.length > 0 && allCats.every(function(c) {
            return getStudentCatStatusObj(s, c).status === 'VALID';
          });
          if (!allGreen) return false;
        } else {
          var anyMatch = allCats.some(function(c) {
            return getStudentCatStatusObj(s, c).status === fStatus;
          });
          if (!anyMatch) return false;
        }
      }
    }

    if (fComp) {
      var completeAll = allDocs.every(function(d) { return studentHasDocClient(s, d.id); });
      if (fComp === 'COMPLETE' && !completeAll) return false;
      if (fComp === 'INCOMPLETE' && completeAll) return false;
    }

    return true;
  });
}

function renderAdminRecapTable() {
  var thead = document.getElementById('admin-recap-thead');
  var tbody = document.getElementById('admin-recap-tbody');
  var infoStrip = document.getElementById('filter-active-info');

  var fCat = document.getElementById('filter-category').value || 'ALL';
  var fStatus = document.getElementById('filter-status').value || '';
  var fComp = document.getElementById('filter-completeness').value || '';
  var q = (document.getElementById('filter-search').value || '').trim();

  var visibleCats = getVisibleCategoriesForTable();
  var rows = getFilteredRecapList();
  var allDocs = getAllDocsForClassClient(APP_STATE.classConfig);

  if (fCat !== 'ALL' || fStatus || fComp || q) {
    var descParts = [];
    if (fCat !== 'ALL' && visibleCats[0]) {
      descParts.push('Menampilkan khusus kategori <strong>' + escapeHtml(visibleCats[0].name) + '</strong> (kategori lain disembunyikan agar fokus)');
    }
    if (fStatus) {
      var stSel = document.getElementById('filter-status');
      var stText = stSel.options[stSel.selectedIndex] ? stSel.options[stSel.selectedIndex].text : fStatus;
      descParts.push('Status: <strong>' + escapeHtml(stText) + '</strong>');
    }
    if (q) descParts.push('Kata kunci: <strong>"' + escapeHtml(q) + '"</strong>');
    descParts.push('Ditemukan <strong>' + rows.length + '</strong> dari ' + (APP_STATE.recapStudents || []).length + ' murid');

    infoStrip.innerHTML =
      '<span>🔎 ' + descParts.join(' • ') + '</span>' +
      '<button type="button" class="btn btn-outline btn-xs" onclick="resetRecapFilters()">Tampilkan Semua Kategori</button>';
    infoStrip.classList.remove('hidden');
  } else {
    infoStrip.classList.add('hidden');
  }

  var thHtml = '<tr><th style="width:42px;">No</th><th style="min-width:175px;">Nama Lengkap Murid</th>';
  visibleCats.forEach(function(cat) {
    thHtml += '<th>' + escapeHtml(cat.icon || '📑') + ' ' + escapeHtml(cat.name) + '</th>';
  });
  thHtml += '<th style="width:155px;">Berkas Terisi</th><th style="width:210px;">Aksi</th></tr>';
  thead.innerHTML = thHtml;

  var totalCols = 4 + visibleCats.length;
  if (rows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="' + totalCols + '" class="empty-cell">Tidak ada data murid yang cocok dengan filter saat ini.</td></tr>';
    return;
  }

  var docsToShowPills = (fCat !== 'ALL' && visibleCats[0])
    ? visibleCats[0].docs.map(function(did) { return getDocMetaClient(did, APP_STATE.classConfig); }).filter(Boolean)
    : allDocs;

  var html = '';
  rows.forEach(function(s, idx) {
    var locked = isStudentLocked(s);
    var allValid = isStudentAllValidClient(s, APP_STATE.classConfig);
    var hasMismatch = studentHasAnyMismatch(s, APP_STATE.classConfig);
    var safeId = escapeJsStr(s.ID_Murid);
    var safeNama = escapeJsStr(s.Nama_Tampil);

    var badgesUnderName = '';
    if (locked) {
      badgesUnderName += '<div class="mt-6"><span class="badge badge-locked" title="Dikunci pada ' + escapeHtml(s.Terkunci_At || '-') + '">🔒 Terkunci</span></div>';
    }
    if (s.Mode_Banding_Wali === 'WALI') {
      badgesUnderName += '<div class="mt-6"><span class="badge badge-info" style="font-size:10.5px;padding:2px 7px;">⚖️ Mode Wali</span></div>';
    }

    var catCells = '';
    visibleCats.forEach(function(cat) {
      var stObj = getStudentCatStatusObj(s, cat);
      var noteHtml = (stObj.keterangan && stObj.status !== 'VALID')
        ? '<div class="status-subnote">' + escapeHtml(stObj.keterangan) + '</div>'
        : '';
      catCells += '<td>' + renderStatusBadge(stObj.status, false) + noteHtml + '</td>';
    });

    var pillsHtml = '<div class="doc-pill-row">';
    docsToShowPills.forEach(function(d) {
      var hasIt = studentHasDocClient(s, d.id);
      var skipTitle = getStudentSkipReasonClient(s, d.id) || d.name;
      pillsHtml += '<span class="doc-mini' + (hasIt ? '' : ' missing') + '" title="' + escapeHtml(skipTitle) + '">' + escapeHtml(d.shortName || d.name) + '</span>';
    });
    pillsHtml += '</div>';

    var actionsHtml = '<div class="action-cell">' +
      '<button type="button" class="btn btn-outline btn-xs" onclick="openStudentDetailModal(\'' + safeId + '\')">👁 Detail</button>';

    if (locked) {
      actionsHtml += '<button type="button" class="btn btn-lock-outline btn-xs" onclick="handleToggleStudentLock(\'' + safeId + '\', false)" title="Buka kunci agar data bisa diedit kembali">🔓 Buka Kunci</button>';
    } else {
      if (allValid) {
        actionsHtml += '<button type="button" class="btn btn-lock-outline btn-xs" onclick="handleToggleStudentLock(\'' + safeId + '\', true)" title="Semua kategori sudah valid — kunci data ini">🔒 Kunci</button>';
      }
      if (hasMismatch) {
        actionsHtml += '<button type="button" class="btn btn-warning btn-xs" onclick="openRepairModalDirect(\'' + safeId + '\')">🔧 Perbaiki</button>';
      }
      actionsHtml += '<button type="button" class="btn btn-outline btn-xs" onclick="openStudentFormModal(\'' + safeId + '\')">✏️ Edit</button>';
      actionsHtml += '<button type="button" class="btn btn-danger-outline btn-xs" onclick="openDeleteModal(\'' + safeId + '\', \'' + safeNama + '\')">🗑</button>';
    }
    actionsHtml += '</div>';

    html += '<tr class="' + (locked ? 'row-locked' : '') + '">' +
      '<td>' + (idx + 1) + '</td>' +
      '<td><strong>' + escapeHtml(s.Nama_Tampil) + '</strong>' + badgesUnderName + '</td>' +
      catCells +
      '<td>' + pillsHtml + '</td>' +
      '<td>' + actionsHtml + '</td>' +
    '</tr>';
  });

  tbody.innerHTML = html;
}

// ==================== FITUR KUNCI / BUKA KUNCI ====================

function handleToggleStudentLock(idMurid, lockState, fromDetailModal) {
  var reqId = beginRequest();
  showLoader(lockState ? 'Mengunci Data Murid...' : 'Membuka Kunci Data...', 'Menyimpan status kunci ke Spreadsheet.');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);
      if (!res || !res.success) {
        showToast((res && res.message) ? res.message : 'Gagal mengubah status kunci.', 'warning');
        return;
      }

      upsertStudentInMemory(res.rekap, null, null);
      if (fromDetailModal && APP_STATE.currentDetail && APP_STATE.currentDetail.rekap.ID_Murid === idMurid) {
        APP_STATE.currentDetail.rekap = res.rekap;
        renderStudentDetailModal(APP_STATE.currentDetail);
      }
      showToast(res.message, 'success');
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Error: ' + err.message, 'error');
    })
    .toggleStudentLock(APP_STATE.sessionToken, idMurid, lockState);
}

function handleLockAllValidInClass() {
  if (!APP_STATE.selectedAngkatan || !APP_STATE.selectedKelas) return;
  var eligibleCount = (APP_STATE.recapStudents || []).filter(function(s) {
    return !isStudentLocked(s) && isStudentAllValidClient(s, APP_STATE.classConfig);
  }).length;

  if (eligibleCount === 0) {
    showToast('Tidak ada murid baru yang semua kategorinya sudah Valid (Hijau/Kuning/Biru) untuk dikunci.', 'info');
    return;
  }

  var reqId = beginRequest();
  showLoader('Mengunci ' + eligibleCount + ' Murid Valid...', 'Mengunci seluruh data valid di Kelas ' + APP_STATE.selectedKelas + '.');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);
      if (!res || !res.success) {
        showToast((res && res.message) ? res.message : 'Gagal mengunci data massal.', 'error');
        return;
      }

      APP_STATE.recapStudents = res.students || APP_STATE.recapStudents;
      APP_STATE.recapStudents.forEach(function(s) {
        if (APP_STATE.detailsCache[s.ID_Murid]) {
          APP_STATE.detailsCache[s.ID_Murid].rekap = s;
        }
      });
      updateRecapStats();
      renderAdminRecapTable();
      showToast(res.message, 'success');
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Error: ' + err.message, 'error');
    })
    .lockAllValidInClass(APP_STATE.sessionToken, APP_STATE.selectedAngkatan, APP_STATE.selectedKelas);
}

// ==================== BACKUP OTOMATIS DOWNLOAD FILE EXCEL (.XLSX) ====================

function downloadExcelBackup(scope) {
  var isClass = (scope === 'CLASS');
  if (isClass && (!APP_STATE.selectedAngkatan || !APP_STATE.selectedKelas)) {
    showToast('Buka salah satu kelas terlebih dahulu untuk mengunduh backup khusus kelas.', 'warning');
    return;
  }

  var reqId = beginRequest();
  showLoader(
    isClass ? ('Menyiapkan Backup Excel Kelas ' + APP_STATE.selectedKelas + '...') : 'Menyiapkan Backup Excel Seluruh Database...',
    'Mengekspor Spreadsheet ke file Microsoft Excel (.xlsx) untuk diunduh otomatis.',
    { warnSec: 25, softTimeoutSec: 55 }
  );

  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);
      if (!res || !res.success || !res.base64) {
        showToast((res && res.message) ? res.message : 'Gagal membuat file backup Excel.', 'error');
        return;
      }

      try {
        var byteChars = atob(res.base64);
        var byteNumbers = new Array(byteChars.length);
        for (var i = 0; i < byteChars.length; i++) {
          byteNumbers[i] = byteChars.charCodeAt(i);
        }
        var blob = new Blob([new Uint8Array(byteNumbers)], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = res.fileName || 'Backup_Sinkronisasi_Data_Murid.xlsx';
        document.body.appendChild(a);
        a.click();
        setTimeout(function() {
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }, 1200);
        showToast('Backup Excel berhasil diunduh: ' + res.fileName, 'success');
      } catch (dlErr) {
        showToast('File terbentuk, namun browser memblokir unduhan otomatis: ' + dlErr.message, 'warning');
      }
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Gagal backup Excel: ' + err.message, 'error');
    })
    .exportBackupExcel(APP_STATE.sessionToken, scope, APP_STATE.selectedAngkatan, APP_STATE.selectedKelas);
}

// ==================== PENGATURAN KHUSUS KELAS: KATEGORI & JENIS BERKAS BARU ====================

function openClassSettingsModal() {
  if (!APP_STATE.selectedAngkatan || !APP_STATE.selectedKelas) {
    showToast('Buka salah satu kelas terlebih dahulu.', 'warning');
    return;
  }
  APP_STATE.draftClassConfig = deepClone(APP_STATE.classConfig || getDefaultClassConfigClient());
  document.getElementById('cs-kelas-title').textContent = APP_STATE.selectedKelas;
  document.getElementById('cs-angkatan-title').textContent = APP_STATE.selectedAngkatan;

  toggleNewCategoryBuilder(false);
  toggleNewDocBuilder(false);
  renderCsCategoriesList();
  renderCsCustomDocsList();
  switchClassSettingsTab('categories');
  openModal('modal-class-settings');
}

function switchClassSettingsTab(tab) {
  document.getElementById('cs-tab-categories').classList.toggle('hidden', tab !== 'categories');
  document.getElementById('cs-tab-docs').classList.toggle('hidden', tab !== 'docs');
  document.querySelectorAll('#modal-class-settings .doc-tab').forEach(function(btn) {
    btn.classList.toggle('active', btn.getAttribute('data-cstab') === tab);
  });
}

function getEligibleFieldsForDocs(docIds, classCfg) {
  var counts = {};
  (docIds || []).forEach(function(did) {
    var meta = getDocMetaClient(did, classCfg);
    if (!meta || !meta.fields) return;
    meta.fields.forEach(function(fk) {
      counts[fk] = (counts[fk] || 0) + 1;
    });
  });
  return FIELD_CATALOG_CLIENT.filter(function(f) { return (counts[f.key] || 0) >= 2; });
}

function renderCsCategoriesList() {
  var container = document.getElementById('cs-categories-list');
  var cfg = APP_STATE.draftClassConfig;
  var cats = (cfg && cfg.categories) || [];

  if (cats.length === 0) {
    container.innerHTML = '<div class="alert alert-warning" style="grid-column:1/-1;">Belum ada kategori perbandingan di kelas ini. Klik tombol <strong>+ Tambah Kategori Perbandingan Baru</strong> di atas.</div>';
    return;
  }

  var html = '';
  cats.forEach(function(cat, idx) {
    var eligible = getEligibleFieldsForDocs(cat.docs, cfg);
    var docNames = cat.docs.map(function(did) {
      var m = getDocMetaClient(did, cfg);
      return m ? m.name : did;
    }).join(' + ');

    var chipsHtml = '';
    eligible.forEach(function(f) {
      var checked = (cat.fields || []).indexOf(f.key) !== -1;
      chipsHtml += '<label class="rule-chip">' +
        '<input type="checkbox" ' + (checked ? 'checked' : '') + ' onchange="toggleDraftCatField(' + idx + ', \'' + escapeJsStr(f.key) + '\', this.checked)"> ' +
        '<span>' + escapeHtml(f.label) + '</span>' +
      '</label>';
    });

    html += '<div class="rule-cat-card cat-' + escapeHtml(cat.color || 'teal') + '">' +
      '<div class="rule-cat-head">' +
        '<div>' +
          '<div class="rule-cat-title">' + escapeHtml(cat.icon || '📑') + ' ' + escapeHtml(cat.name) + '</div>' +
          '<div class="rule-cat-sub">Berkas: ' + escapeHtml(docNames) + ' • ' + (cat.fields || []).length + '/' + eligible.length + ' kolom aktif</div>' +
        '</div>' +
        '<div class="btn-group">' +
          '<button type="button" class="btn btn-outline btn-xs" onclick="setAllDraftCatFields(' + idx + ', true)" title="Pilih semua kolom">Semua</button>' +
          '<button type="button" class="btn btn-ghost btn-xs" onclick="setAllDraftCatFields(' + idx + ', false)" title="Kosongkan semua kolom">Kosong</button>' +
          '<button type="button" class="btn btn-outline btn-xs" onclick="toggleNewCategoryBuilder(true, ' + idx + ')" title="Ubah nama/berkas kategori">✏️</button>' +
          '<button type="button" class="btn btn-danger-outline btn-xs" onclick="removeDraftCategory(' + idx + ')" title="Hapus kategori dari kelas ini">🗑</button>' +
        '</div>' +
      '</div>' +
      '<div class="rule-chip-list">' + (chipsHtml || '<span class="hint-text">Tidak ada kolom irisan antar berkas.</span>') + '</div>' +
    '</div>';
  });

  container.innerHTML = html;
}

function toggleDraftCatField(catIdx, fieldKey, isChecked) {
  var cat = APP_STATE.draftClassConfig.categories[catIdx];
  if (!cat) return;
  var pos = cat.fields.indexOf(fieldKey);
  if (isChecked && pos === -1) cat.fields.push(fieldKey);
  if (!isChecked && pos !== -1) cat.fields.splice(pos, 1);
  renderCsCategoriesList();
}

function setAllDraftCatFields(catIdx, selectAll) {
  var cat = APP_STATE.draftClassConfig.categories[catIdx];
  if (!cat) return;
  if (selectAll) {
    cat.fields = getEligibleFieldsForDocs(cat.docs, APP_STATE.draftClassConfig).map(function(f) { return f.key; });
  } else {
    cat.fields = [];
  }
  renderCsCategoriesList();
}

function removeDraftCategory(catIdx) {
  APP_STATE.draftClassConfig.categories.splice(catIdx, 1);
  renderCsCategoriesList();
  showToast('Kategori dihapus dari daftar kelas ini. Klik Simpan untuk menerapkan.', 'info');
}

function toggleNewCategoryBuilder(show, editIdx) {
  var box = document.getElementById('cs-new-category-box');
  if (!show) {
    box.classList.add('hidden');
    return;
  }

  var isEdit = (editIdx !== undefined && editIdx !== null && editIdx >= 0);
  document.getElementById('cs-edit-cat-idx').value = isEdit ? String(editIdx) : '';
  document.getElementById('cs-cat-builder-title').textContent = isEdit ? '✏️ Edit Kategori Perbandingan' : '➕ Buat Kategori Perbandingan Baru';

  var existing = isEdit ? APP_STATE.draftClassConfig.categories[editIdx] : null;
  document.getElementById('cs-cat-name').value = existing ? existing.name : '';

  var selectedDocs = existing ? existing.docs.slice() : ['KK', 'DAPODIK'];
  var selectedFields = existing ? existing.fields.slice() : null;

  renderCsCatBuilderDocs(selectedDocs);
  onCsCatBuilderDocsChange(selectedFields);

  box.classList.remove('hidden');
  document.getElementById('cs-cat-name').focus();
}

function renderCsCatBuilderDocs(selectedDocs) {
  var grid = document.getElementById('cs-cat-docs-grid');
  var allDocs = getAllDocsForClassClient(APP_STATE.draftClassConfig);
  var html = '';
  allDocs.forEach(function(d) {
    var checked = selectedDocs.indexOf(d.id) !== -1;
    html += '<label class="rule-chip">' +
      '<input type="checkbox" name="cs_cat_doc" value="' + escapeHtml(d.id) + '" ' + (checked ? 'checked' : '') + ' onchange="onCsCatBuilderDocsChange(null)"> ' +
      '<span>' + escapeHtml(d.name) + '</span>' +
    '</label>';
  });
  grid.innerHTML = html;
}

function onCsCatBuilderDocsChange(presetFields) {
  var selectedDocs = [];
  document.querySelectorAll('input[name="cs_cat_doc"]:checked').forEach(function(cb) {
    selectedDocs.push(cb.value);
  });

  var prevChecked = [];
  if (Array.isArray(presetFields)) {
    prevChecked = presetFields;
  } else {
    document.querySelectorAll('input[name="cs_cat_field"]:checked').forEach(function(cb) {
      prevChecked.push(cb.value);
    });
  }

  var grid = document.getElementById('cs-cat-fields-grid');
  if (selectedDocs.length < 2) {
    grid.innerHTML = '<span class="hint-text">Pilih minimal 2 berkas di atas untuk memunculkan daftar kolom yang bisa dibandingkan.</span>';
    return;
  }

  var eligible = getEligibleFieldsForDocs(selectedDocs, APP_STATE.draftClassConfig);
  if (eligible.length === 0) {
    grid.innerHTML = '<span class="hint-text">Tidak ada kolom yang sama di antara berkas terpilih.</span>';
    return;
  }

  var autoSelectAll = (presetFields === null && prevChecked.length === 0);
  var html = '';
  eligible.forEach(function(f) {
    var isChk = autoSelectAll || prevChecked.indexOf(f.key) !== -1;
    html += '<label class="rule-chip">' +
      '<input type="checkbox" name="cs_cat_field" value="' + escapeHtml(f.key) + '" ' + (isChk ? 'checked' : '') + '> ' +
      '<span>' + escapeHtml(f.label) + '</span>' +
    '</label>';
  });
  grid.innerHTML = html;
}

function saveCategoryFromBuilder() {
  var name = document.getElementById('cs-cat-name').value.trim();
  if (!name) return showToast('Nama kategori perbandingan wajib diisi.', 'warning');

  var selectedDocs = [];
  document.querySelectorAll('input[name="cs_cat_doc"]:checked').forEach(function(cb) {
    selectedDocs.push(cb.value);
  });
  if (selectedDocs.length < 2) return showToast('Pilih minimal 2 berkas yang akan dibandingkan.', 'warning');

  var selectedFields = [];
  document.querySelectorAll('input[name="cs_cat_field"]:checked').forEach(function(cb) {
    selectedFields.push(cb.value);
  });

  var editIdxStr = document.getElementById('cs-edit-cat-idx').value;
  var colors = ['indigo', 'rose', 'teal', 'purple', 'sky', 'amber'];

  if (editIdxStr !== '') {
    var idx = parseInt(editIdxStr, 10);
    var target = APP_STATE.draftClassConfig.categories[idx];
    if (target) {
      target.name = name;
      target.docs = selectedDocs;
      target.fields = selectedFields;
    }
  } else {
    var newId = 'cat_' + new Date().getTime();
    APP_STATE.draftClassConfig.categories.push({
      id: newId,
      name: name,
      docs: selectedDocs,
      fields: selectedFields,
      isBuiltin: false,
      color: colors[APP_STATE.draftClassConfig.categories.length % colors.length],
      icon: '📑'
    });
  }

  toggleNewCategoryBuilder(false);
  renderCsCategoriesList();
  showToast('Kategori "' + name + '" masuk ke daftar. Klik "Simpan Pengaturan Kelas" di bawah untuk menerapkan.', 'success');
}

// ----- TAB B: JENIS BERKAS TAMBAHAN (KUSTOM) -----

function renderCsCustomDocsList() {
  var container = document.getElementById('cs-custom-docs-list');
  var docs = (APP_STATE.draftClassConfig && APP_STATE.draftClassConfig.customDocs) || [];

  if (docs.length === 0) {
    container.innerHTML = '<div class="alert alert-info" style="grid-column:1/-1;">Belum ada jenis berkas tambahan di Kelas ' + escapeHtml(APP_STATE.selectedKelas) + '. Klik <strong>+ Tambah Jenis Berkas Baru</strong> jika ingin menambah berkas lain (misal Ijazah TK, KIA, KIP, dll).</div>';
    return;
  }

  var html = '';
  docs.forEach(function(doc, idx) {
    var fieldLabels = (doc.fields || []).map(function(fk) {
      return '<span class="badge badge-info" style="font-size:11px;">' + escapeHtml(getFieldLabelClient(fk)) + '</span>';
    }).join(' ');

    html += '<div class="rule-cat-card cat-indigo">' +
      '<div class="rule-cat-head">' +
        '<div>' +
          '<div class="rule-cat-title">📁 ' + escapeHtml(doc.name) + '</div>' +
          '<div class="rule-cat-sub">' + (doc.fields || []).length + ' kolom isian • Tab Spreadsheet: <code>' + escapeHtml(doc.sheetName || 'Otomatis saat disimpan') + '</code></div>' +
        '</div>' +
        '<div class="btn-group">' +
          '<button type="button" class="btn btn-outline btn-xs" onclick="toggleNewDocBuilder(true, ' + idx + ')">✏️ Edit</button>' +
          '<button type="button" class="btn btn-danger-outline btn-xs" onclick="removeDraftCustomDoc(' + idx + ')">🗑 Hapus</button>' +
        '</div>' +
      '</div>' +
      '<div class="rule-chip-list">' + fieldLabels + '</div>' +
    '</div>';
  });

  container.innerHTML = html;
}

function toggleNewDocBuilder(show, editIdx) {
  var box = document.getElementById('cs-new-doc-box');
  if (!show) {
    box.classList.add('hidden');
    return;
  }

  var isEdit = (editIdx !== undefined && editIdx !== null && editIdx >= 0);
  document.getElementById('cs-edit-doc-idx').value = isEdit ? String(editIdx) : '';
  document.getElementById('cs-doc-builder-title').textContent = isEdit ? '✏️ Edit Jenis Berkas Tambahan' : '📁 Buat Jenis Berkas Baru';

  var existing = isEdit ? APP_STATE.draftClassConfig.customDocs[editIdx] : null;
  document.getElementById('cs-doc-name').value = existing ? existing.name : '';

  var activeFields = existing ? existing.fields : ['Nama_Lengkap', 'Tempat_Lahir', 'Tanggal_Lahir', 'Jenis_Kelamin'];
  var html = '';
  FIELD_CATALOG_CLIENT.forEach(function(f) {
    var isName = (f.key === 'Nama_Lengkap');
    var checked = isName || activeFields.indexOf(f.key) !== -1;
    html += '<label class="rule-chip">' +
      '<input type="checkbox" name="cs_doc_field" value="' + escapeHtml(f.key) + '" ' +
        (checked ? 'checked' : '') + (isName ? ' disabled' : '') + '> ' +
      '<span>' + escapeHtml(f.label) + (isName ? ' (Wajib)' : '') + '</span>' +
    '</label>';
  });
  document.getElementById('cs-doc-fields-grid').innerHTML = html;

  box.classList.remove('hidden');
  document.getElementById('cs-doc-name').focus();
}

function saveCustomDocFromBuilder() {
  var name = document.getElementById('cs-doc-name').value.trim();
  if (!name) return showToast('Masukkan nama jenis berkas baru terlebih dahulu.', 'warning');

  var fields = ['Nama_Lengkap'];
  document.querySelectorAll('input[name="cs_doc_field"]:checked').forEach(function(cb) {
    if (fields.indexOf(cb.value) === -1) fields.push(cb.value);
  });

  var editIdxStr = document.getElementById('cs-edit-doc-idx').value;
  if (editIdxStr !== '') {
    var idx = parseInt(editIdxStr, 10);
    var target = APP_STATE.draftClassConfig.customDocs[idx];
    if (target) {
      target.name = name;
      target.shortName = name.substring(0, 12);
      target.fields = fields;
    }
  } else {
    APP_STATE.draftClassConfig.customDocs.push({
      id: 'CDOC_' + new Date().getTime(),
      name: name,
      shortName: name.substring(0, 12),
      sheetName: '',
      fields: fields
    });
  }

  toggleNewDocBuilder(false);
  renderCsCustomDocsList();
  renderCsCategoriesList();
  showToast('Jenis berkas "' + name + '" ditambahkan! Anda bisa langsung memakainya di tab Kategori Perbandingan.', 'success');
}

function removeDraftCustomDoc(idx) {
  var doc = APP_STATE.draftClassConfig.customDocs[idx];
  if (!doc) return;
  APP_STATE.draftClassConfig.customDocs.splice(idx, 1);

  APP_STATE.draftClassConfig.categories = APP_STATE.draftClassConfig.categories.filter(function(c) {
    c.docs = c.docs.filter(function(did) { return did !== doc.id; });
    return c.docs.length >= 2;
  });

  renderCsCustomDocsList();
  renderCsCategoriesList();
  showToast('Berkas "' + doc.name + '" dihapus dari kelas ini. Klik Simpan untuk menerapkan.', 'info');
}

function resetClassSettingsToDefault() {
  var def = getDefaultClassConfigClient();
  APP_STATE.draftClassConfig.categories = def.categories;
  renderCsCategoriesList();
  showToast('Kategori dikembalikan ke 4 kategori bawaan. Klik Simpan Pengaturan Kelas untuk menerapkan.', 'info');
}

function submitClassSettings() {
  if (!APP_STATE.draftClassConfig) return;
  closeModal('modal-class-settings');

  var reqId = beginRequest();
  showLoader(
    'Menyimpan Pengaturan Kelas ' + APP_STATE.selectedKelas + '...',
    'Menyiapkan tab berkas baru (jika ada) & menghitung ulang status murid kelas ini saja.',
    { warnSec: 25, softTimeoutSec: 55 }
  );

  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);
      if (!res || !res.success) {
        showToast((res && res.message) ? res.message : 'Gagal menyimpan pengaturan kelas.', 'error');
        return;
      }

      APP_STATE.classConfig = res.classConfig;
      APP_STATE.recapStudents = res.students || [];
      APP_STATE.detailsCache = res.detailsMap || {};
      document.getElementById('last-sync-label').textContent = 'Terakhir sinkron: ' + (res.serverTime || '-');

      populateFilterCategoryDropdown();
      updateRecapStats();
      renderAdminRecapTable();
      showToast(res.message, 'success');
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Error: ' + err.message, 'error');
    })
    .saveClassSettings(APP_STATE.sessionToken, APP_STATE.selectedAngkatan, APP_STATE.selectedKelas, APP_STATE.draftClassConfig);
}

// ==================== SMART AUTO-REFRESH 30 DETIK ====================

function shouldPauseAutoSync() {
  if (APP_STATE.adminStep !== 'rekap') return true;
  if (document.hidden) return true;
  if (isAnyModalOpen()) return true;
  if (APP_STATE.isFetchingRecap) return true;

  var active = document.activeElement;
  if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT')) {
    return true;
  }
  return false;
}

function updateAutoSyncIndicator() {
  var pill = document.getElementById('autosync-pill');
  var text = document.getElementById('autosync-text');
  if (!pill || !text || APP_STATE.adminStep !== 'rekap') return;

  if (shouldPauseAutoSync()) {
    text.textContent = 'Auto-Sync Jeda';
  } else {
    text.textContent = 'Sinkron ' + APP_STATE.autoSyncCountdown + 'd';
  }
}

function startAutoSync() {
  stopAutoSync();
  APP_STATE.autoSyncCountdown = 30;
  updateAutoSyncIndicator();

  APP_STATE.autoSyncTimer = setInterval(function() {
    if (shouldPauseAutoSync()) {
      updateAutoSyncIndicator();
      return;
    }
    APP_STATE.autoSyncCountdown--;
    updateAutoSyncIndicator();

    if (APP_STATE.autoSyncCountdown <= 0) {
      APP_STATE.autoSyncCountdown = 30;
      loadAdminRecap(true);
    }
  }, 1000);
}

function stopAutoSync() {
  if (APP_STATE.autoSyncTimer) {
    clearInterval(APP_STATE.autoSyncTimer);
    APP_STATE.autoSyncTimer = null;
  }
}

// ==================== MASTER DATA: TAMBAH, EDIT NAMA & HAPUS UTUH ANGKATAN / KELAS ====================

function openAddAngkatanModal() {
  document.getElementById('input-new-angkatan').value = '';
  openModal('modal-add-angkatan');
  setTimeout(function() { document.getElementById('input-new-angkatan').focus(); }, 100);
}

function submitAddAngkatan() {
  var val = document.getElementById('input-new-angkatan').value.trim();
  if (!/^\d{4}\/\d{4}$/.test(val)) return showToast('Format Angkatan wajib TAHUN/TAHUN, contoh: 2027/2028.', 'warning');

  var reqId = beginRequest();
  showLoader('Menambahkan Angkatan...', 'Menyimpan ke pengaturan database.');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);
      if (res && res.success) {
        APP_STATE.config.angkatanList = res.angkatanList;
        if (res.kelasList) APP_STATE.config.kelasList = res.kelasList;
        if (res.kelasByAngkatan) APP_STATE.config.kelasByAngkatan = res.kelasByAngkatan;
        closeModal('modal-add-angkatan');
        renderAdminAngkatanCards();
        showToast(res.message, 'success');
      } else {
        showToast((res && res.message) ? res.message : 'Gagal menambahkan angkatan.', 'error');
      }
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Error: ' + err.message, 'error');
    })
    .addAngkatan(APP_STATE.sessionToken, val);
}

function openAddKelasModal() {
  document.getElementById('input-new-kelas').value = '';
  openModal('modal-add-kelas');
  setTimeout(function() { document.getElementById('input-new-kelas').focus(); }, 100);
}

function submitAddKelas() {
  var val = document.getElementById('input-new-kelas').value.trim().toUpperCase();
  if (!val) return showToast('Masukkan nama kelas terlebih dahulu.', 'warning');

  var reqId = beginRequest();
  showLoader('Menambahkan Kelas...', 'Menyimpan kelas baru untuk Angkatan ' + APP_STATE.selectedAngkatan + '.');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);
      if (res && res.success) {
        if (res.kelasList) APP_STATE.config.kelasList = res.kelasList;
        if (res.kelasByAngkatan) APP_STATE.config.kelasByAngkatan = res.kelasByAngkatan;
        closeModal('modal-add-kelas');
        renderAdminKelasCards();
        showToast(res.message, 'success');
      } else {
        showToast((res && res.message) ? res.message : 'Gagal menambahkan kelas.', 'error');
      }
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Error: ' + err.message, 'error');
    })
    .addKelas(APP_STATE.sessionToken, val, APP_STATE.selectedAngkatan);
}

function openRenameMasterModal(type, oldVal) {
  document.getElementById('rename-master-type').value = type;
  document.getElementById('rename-master-old').value = oldVal;
  var titleEl = document.getElementById('rename-master-title');
  var descEl = document.getElementById('rename-master-desc');
  var labelEl = document.getElementById('rename-master-label');
  var inputEl = document.getElementById('rename-master-new');
  var hintEl = document.getElementById('rename-master-hint');

  inputEl.value = oldVal;
  if (type === 'angkatan') {
    titleEl.textContent = 'Edit Nama Tahun Angkatan';
    descEl.innerHTML = 'Mengubah nama Angkatan <strong>' + escapeHtml(oldVal) + '</strong>. Seluruh daftar kelas, pengaturan per kelas, dan data murid di dalamnya otomatis ikut diperbarui.';
    labelEl.textContent = 'Nama Angkatan Baru (Format TAHUN/TAHUN) *';
    inputEl.placeholder = 'Contoh: 2027/2028';
    inputEl.maxLength = 9;
    inputEl.classList.remove('input-uppercase');
    inputEl.oninput = null;
    hintEl.innerHTML = 'Format wajib <code>TAHUN/TAHUN</code>.';
  } else {
    titleEl.textContent = 'Edit Nama Kelas';
    descEl.innerHTML = 'Mengubah nama <strong>Kelas ' + escapeHtml(oldVal) + '</strong> pada Angkatan <strong>' + escapeHtml(APP_STATE.selectedAngkatan) + '</strong>.';
    labelEl.textContent = 'Nama Kelas Baru *';
    inputEl.placeholder = 'Contoh: 6C';
    inputEl.maxLength = 15;
    inputEl.classList.add('input-uppercase');
    inputEl.oninput = function() { forceUppercase(inputEl); };
    hintEl.textContent = 'Otomatis HURUF KAPITAL, maksimal 15 karakter.';
  }

  openModal('modal-rename-master');
  setTimeout(function() { inputEl.focus(); inputEl.select(); }, 100);
}

function submitRenameMaster() {
  var type = document.getElementById('rename-master-type').value;
  var oldVal = document.getElementById('rename-master-old').value;
  var newVal = document.getElementById('rename-master-new').value.trim();
  if (!newVal) return showToast('Masukkan nama baru terlebih dahulu.', 'warning');

  var reqId = beginRequest();
  if (type === 'angkatan') {
    if (!/^\d{4}\/\d{4}$/.test(newVal)) return showToast('Format Angkatan wajib TAHUN/TAHUN.', 'warning');
    if (newVal === oldVal) return closeModal('modal-rename-master');
    showLoader('Mengubah Nama Angkatan...', 'Memperbarui seluruh tab database.', { warnSec: 25, softTimeoutSec: 50 });
    google.script.run
      .withSuccessHandler(function(res) {
        if (isRequestStale(reqId)) return;
        hideLoader();
        if (res && res.authError) return handleAuthError(res.message);
        if (res && res.success) {
          APP_STATE.config.angkatanList = res.angkatanList;
          if (res.kelasList) APP_STATE.config.kelasList = res.kelasList;
          if (res.kelasByAngkatan) APP_STATE.config.kelasByAngkatan = res.kelasByAngkatan;
          closeModal('modal-rename-master');
          renderAdminAngkatanCards();
          showToast(res.message, 'success');
        } else {
          showToast((res && res.message) ? res.message : 'Gagal mengubah nama angkatan.', 'error');
        }
      })
      .withFailureHandler(function(err) {
        if (isRequestStale(reqId)) return;
        hideLoader();
        showToast('Error: ' + err.message, 'error');
      })
      .renameAngkatan(APP_STATE.sessionToken, oldVal, newVal);
  } else {
    newVal = newVal.toUpperCase();
    if (newVal === oldVal) return closeModal('modal-rename-master');
    showLoader('Mengubah Nama Kelas...', 'Memperbarui seluruh tab database.', { warnSec: 25, softTimeoutSec: 50 });
    google.script.run
      .withSuccessHandler(function(res) {
        if (isRequestStale(reqId)) return;
        hideLoader();
        if (res && res.authError) return handleAuthError(res.message);
        if (res && res.success) {
          if (res.kelasList) APP_STATE.config.kelasList = res.kelasList;
          if (res.kelasByAngkatan) APP_STATE.config.kelasByAngkatan = res.kelasByAngkatan;
          closeModal('modal-rename-master');
          renderAdminKelasCards();
          showToast(res.message, 'success');
        } else {
          showToast((res && res.message) ? res.message : 'Gagal mengubah nama kelas.', 'error');
        }
      })
      .withFailureHandler(function(err) {
        if (isRequestStale(reqId)) return;
        hideLoader();
        showToast('Error: ' + err.message, 'error');
      })
      .renameKelas(APP_STATE.sessionToken, APP_STATE.selectedAngkatan, oldVal, newVal);
  }
}

function openDeleteMasterModal(type, targetVal) {
  document.getElementById('delete-master-type').value = type;
  document.getElementById('delete-master-target').value = targetVal;

  var titleEl = document.getElementById('delete-master-title');
  var warnEl = document.getElementById('delete-master-warning');
  var inputEl = document.getElementById('delete-master-confirm-input');
  var hintEl = document.getElementById('delete-master-confirm-hint');
  var btnEl = document.getElementById('btn-confirm-delete-master');

  if (type === 'angkatan') {
    titleEl.textContent = 'Hapus Angkatan ' + targetVal + '?';
    warnEl.innerHTML = '<strong>⚠️ PERINGATAN KERAS:</strong> Anda akan menghapus <strong>Angkatan ' + escapeHtml(targetVal) + '</strong> beserta SELURUH kelas, data murid, semua berkas, dan riwayatnya secara permanen dan utuh.';
  } else {
    titleEl.textContent = 'Hapus Kelas ' + targetVal + '?';
    warnEl.innerHTML = '<strong>⚠️ PERINGATAN KERAS:</strong> Anda akan menghapus <strong>Kelas ' + escapeHtml(targetVal) + ' (Angkatan ' + escapeHtml(APP_STATE.selectedAngkatan) + ')</strong> beserta SELURUH data murid, berkas, dan riwayatnya secara permanen dan utuh.';
  }

  inputEl.value = '';
  hintEl.innerHTML = 'Tombol hapus hanya aktif jika Anda mengetik tepat kata <strong>hapus</strong>.';
  hintEl.style.color = '';
  btnEl.disabled = true;

  openModal('modal-delete-master');
  setTimeout(function() { inputEl.focus(); }, 100);
}

function validateDeleteMasterInput() {
  var inputEl = document.getElementById('delete-master-confirm-input');
  var hintEl = document.getElementById('delete-master-confirm-hint');
  var btnEl = document.getElementById('btn-confirm-delete-master');
  var isMatch = (String(inputEl.value || '').trim().toLowerCase() === 'hapus');
  btnEl.disabled = !isMatch;
  if (isMatch) {
    hintEl.innerHTML = '✓ Konfirmasi cocok. Klik <strong>Hapus Secara Utuh</strong> untuk melanjutkan.';
    hintEl.style.color = '#B91C1C';
  } else {
    hintEl.innerHTML = 'Tombol hapus hanya aktif jika Anda mengetik tepat kata <strong>hapus</strong>.';
    hintEl.style.color = '';
  }
}

function submitDeleteMaster() {
  var type = document.getElementById('delete-master-type').value;
  var targetVal = document.getElementById('delete-master-target').value;
  var confirmText = String(document.getElementById('delete-master-confirm-input').value || '').trim();
  if (confirmText.toLowerCase() !== 'hapus') return showToast('Ketik kata "hapus" terlebih dahulu.', 'warning');

  closeModal('modal-delete-master');
  var reqId = beginRequest();

  if (type === 'angkatan') {
    showLoader('Menghapus Angkatan ' + targetVal + '...', 'Membersihkan seluruh data di Spreadsheet.', { warnSec: 25, softTimeoutSec: 50 });
    google.script.run
      .withSuccessHandler(function(res) {
        if (isRequestStale(reqId)) return;
        hideLoader();
        if (res && res.authError) return handleAuthError(res.message);
        if (res && res.success) {
          APP_STATE.config.angkatanList = res.angkatanList;
          if (res.kelasList) APP_STATE.config.kelasList = res.kelasList;
          if (res.kelasByAngkatan) APP_STATE.config.kelasByAngkatan = res.kelasByAngkatan;
          renderAdminAngkatanCards();
          showToast(res.message, 'success');
        } else {
          showToast((res && res.message) ? res.message : 'Gagal menghapus angkatan.', 'error');
        }
      })
      .withFailureHandler(function(err) {
        if (isRequestStale(reqId)) return;
        hideLoader();
        showToast('Error: ' + err.message, 'error');
      })
      .deleteAngkatan(APP_STATE.sessionToken, targetVal, confirmText);
  } else {
    showLoader('Menghapus Kelas ' + targetVal + '...', 'Membersihkan seluruh data kelas di Spreadsheet.', { warnSec: 25, softTimeoutSec: 50 });
    google.script.run
      .withSuccessHandler(function(res) {
        if (isRequestStale(reqId)) return;
        hideLoader();
        if (res && res.authError) return handleAuthError(res.message);
        if (res && res.success) {
          if (res.kelasList) APP_STATE.config.kelasList = res.kelasList;
          if (res.kelasByAngkatan) APP_STATE.config.kelasByAngkatan = res.kelasByAngkatan;
          renderAdminKelasCards();
          showToast(res.message, 'success');
        } else {
          showToast((res && res.message) ? res.message : 'Gagal menghapus kelas.', 'error');
        }
      })
      .withFailureHandler(function(err) {
        if (isRequestStale(reqId)) return;
        hideLoader();
        showToast('Error: ' + err.message, 'error');
      })
      .deleteKelas(APP_STATE.sessionToken, APP_STATE.selectedAngkatan, targetVal, confirmText);
  }
}

// ----- RT/RW & HAPUS MURID -----

function openAddRtRwModal(tipe) {
  document.getElementById('rtrw-modal-type').value = tipe;
  document.getElementById('rtrw-modal-title').textContent = 'Tambah Pilihan Angka ' + tipe;
  document.getElementById('input-new-rtrw').value = '';
  openModal('modal-add-rtrw');
  setTimeout(function() { document.getElementById('input-new-rtrw').focus(); }, 100);
}

function submitAddRtRw() {
  var tipe = document.getElementById('rtrw-modal-type').value;
  var angka = document.getElementById('input-new-rtrw').value.trim();
  if (!angka || parseInt(angka, 10) <= 20) return showToast('Masukkan angka di atas 20.', 'warning');

  var reqId = beginRequest();
  showLoader('Menambahkan ' + tipe + '...', 'Memperbarui daftar pilihan.');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);
      if (res && res.success) {
        APP_STATE.config.customRT = res.customRT;
        APP_STATE.config.customRW = res.customRW;
        populateRtRwDropdowns();
        closeModal('modal-add-rtrw');
        showToast(res.message, 'success');
      } else {
        showToast((res && res.message) ? res.message : 'Gagal menambahkan.', 'error');
      }
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Error: ' + err.message, 'error');
    })
    .addCustomRtRw(APP_STATE.sessionToken, tipe, angka);
}

function openDeleteModal(idMurid, nama) {
  document.getElementById('delete-student-id').value = idMurid;
  document.getElementById('delete-student-name').textContent = nama;
  openModal('modal-confirm-delete');
}

function confirmDeleteStudent() {
  var idMurid = document.getElementById('delete-student-id').value;
  if (!idMurid) return;

  closeModal('modal-confirm-delete');
  var reqId = beginRequest();
  showLoader('Menghapus Data Murid...', 'Menghapus seluruh berkas & riwayat perbaikan.');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);
      if (res && res.success) {
        removeStudentFromMemory(idMurid);
        showToast(res.message, 'success');
      } else {
        showToast((res && res.message) ? res.message : 'Gagal menghapus data.', 'error');
      }
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Error: ' + err.message, 'error');
    })
    .deleteStudent(APP_STATE.sessionToken, idMurid);
}

// ==================== PENGATURAN UNIVERSAL PURE LOGO + AUTO FAVICON TAB BROWSER ====================

function updateBrowserFaviconAndTitle(schoolName, logoDataUrl) {
  document.title = schoolName || 'Sistem Sinkronisasi Data Murid';

  // Bersihkan tag favicon dinamis lama agar browser langsung me-refresh ikon tab
  document.querySelectorAll('link[data-dynamic-favicon="true"]').forEach(function(el) {
    if (el.parentNode) el.parentNode.removeChild(el);
  });

  if (logoDataUrl) {
    var mimeType = logoDataUrl.indexOf('image/jpeg') !== -1 ? 'image/jpeg' : 'image/png';

    // Hapus favicon statis jika sebelumnya ada agar tidak bentrok
    document.querySelectorAll("link[rel~='icon'], link[rel='shortcut icon'], link[rel='apple-touch-icon']").forEach(function(el) {
      if (el.parentNode) el.parentNode.removeChild(el);
    });

    var iconLink = document.createElement('link');
    iconLink.rel = 'icon';
    iconLink.type = mimeType;
    iconLink.href = logoDataUrl;
    iconLink.setAttribute('data-dynamic-favicon', 'true');
    document.head.appendChild(iconLink);

    var shortcutLink = document.createElement('link');
    shortcutLink.rel = 'shortcut icon';
    shortcutLink.type = mimeType;
    shortcutLink.href = logoDataUrl;
    shortcutLink.setAttribute('data-dynamic-favicon', 'true');
    document.head.appendChild(shortcutLink);

    var appleLink = document.createElement('link');
    appleLink.rel = 'apple-touch-icon';
    appleLink.href = logoDataUrl;
    appleLink.setAttribute('data-dynamic-favicon', 'true');
    document.head.appendChild(appleLink);
  }
}

function applyLogoConfigToUI(skipCacheWrite) {
  var cfg = APP_STATE.config.logoConfig || {};
  var name = cfg.schoolName || 'Sistem Sinkronisasi Data Murid';
  var sizeClass = 'logo-' + (cfg.size || 'medium');
  var posClass = cfg.position === 'center' ? 'brand-center' : 'brand-left';

  var targets = [
    { area: 'login-brand-area', img: 'login-logo-img', title: 'login-school-name', forceCenter: true },
    { area: 'admin-brand-area', img: 'admin-logo-img', title: 'admin-school-name', forceCenter: false },
    { area: 'parent-brand-area', img: 'parent-logo-img', title: 'parent-school-name', forceCenter: false }
  ];

  targets.forEach(function(t) {
    var areaEl = document.getElementById(t.area);
    var imgEl = document.getElementById(t.img);
    var titleEl = document.getElementById(t.title);

    if (titleEl) titleEl.textContent = name;
    if (areaEl && !t.forceCenter) areaEl.className = 'brand-header ' + posClass;

    if (cfg.dataUrl && imgEl) {
      imgEl.src = cfg.dataUrl;
      imgEl.className = 'app-logo ' + sizeClass;
      imgEl.classList.remove('hidden');
    } else if (imgEl) {
      imgEl.src = '';
      imgEl.classList.add('hidden');
    }
  });

  updateBrowserFaviconAndTitle(name, cfg.dataUrl || '');
  if (!skipCacheWrite) {
    saveCachedLogoConfig(cfg);
  }
}

function openLogoSettingsModal() {
  var cfg = APP_STATE.config.logoConfig || {};
  APP_STATE.tempLogoDataUrl = cfg.dataUrl || '';
  document.getElementById('logo-school-name').value = cfg.schoolName || 'Sistem Sinkronisasi Data Murid';
  document.getElementById('logo-size').value = cfg.size || 'medium';
  document.getElementById('logo-position').value = cfg.position || 'left';
  document.getElementById('logo-file-input').value = '';
  updateLogoPreviewBox();
  openModal('modal-logo-settings');
}

function handleLogoUpload(event) {
  var file = event.target.files && event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) return showToast('Mohon pilih file gambar (PNG / JPG).', 'warning');

  var reader = new FileReader();
  reader.onload = function(e) {
    var img = new Image();
    img.onload = function() {
      var maxDim = 220, w = img.width, h = img.height;
      if (w > h && w > maxDim) { h = Math.round(h * maxDim / w); w = maxDim; }
      else if (h >= w && h > maxDim) { w = Math.round(w * maxDim / h); h = maxDim; }

      var canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      var dataUrl = canvas.toDataURL('image/png');
      if (dataUrl.length > 45000) {
        canvas.width = Math.max(80, Math.round(w * 0.72));
        canvas.height = Math.max(80, Math.round(h * 0.72));
        ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        dataUrl = canvas.toDataURL('image/png');
      }
      if (dataUrl.length > 46000) dataUrl = canvas.toDataURL('image/jpeg', 0.82);

      APP_STATE.tempLogoDataUrl = dataUrl;
      updateLogoPreviewBox();
      showToast('Logo berhasil dimuat (otomatis menjadi ikon tab browser saat disimpan).', 'info');
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function updateLogoPreviewBox() {
  var name = document.getElementById('logo-school-name').value.trim() || 'Sistem Sinkronisasi Data Murid';
  var size = document.getElementById('logo-size').value;
  var pos = document.getElementById('logo-position').value;

  var cont = document.getElementById('logo-preview-container');
  var img = document.getElementById('logo-preview-img');
  var title = document.getElementById('logo-preview-title');
  var emptyNote = document.getElementById('logo-preview-empty');

  cont.className = 'brand-header ' + (pos === 'center' ? 'brand-center' : 'brand-left');
  title.textContent = name;

  if (APP_STATE.tempLogoDataUrl) {
    img.src = APP_STATE.tempLogoDataUrl;
    img.className = 'app-logo logo-' + size;
    img.classList.remove('hidden');
    if (emptyNote) emptyNote.classList.add('hidden');
  } else {
    img.src = '';
    img.classList.add('hidden');
    if (emptyNote) emptyNote.classList.remove('hidden');
  }
}

function clearUploadedLogo() {
  APP_STATE.tempLogoDataUrl = '';
  document.getElementById('logo-file-input').value = '';
  updateLogoPreviewBox();
}

function saveLogoSettings() {
  var payload = {
    dataUrl: APP_STATE.tempLogoDataUrl || '',
    schoolName: document.getElementById('logo-school-name').value.trim() || 'Sistem Sinkronisasi Data Murid',
    size: document.getElementById('logo-size').value,
    position: document.getElementById('logo-position').value
  };

  var reqId = beginRequest();
  showLoader('Menyimpan Tampilan...', 'Memperbarui logo, identitas sekolah & ikon tab browser.');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);
      if (res && res.success) {
        APP_STATE.config.logoConfig = res.logoConfig;
        applyLogoConfigToUI();
        closeModal('modal-logo-settings');
        showToast(res.message + ' Ikon & judul tab browser otomatis diperbarui.', 'success');
      } else {
        showToast((res && res.message) ? res.message : 'Gagal menyimpan logo.', 'error');
      }
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Error: ' + err.message, 'error');
    })
    .saveLogoConfig(APP_STATE.sessionToken, payload);
}

// ==================== LINK ORANG TUA (DOMAIN GITHUB), SPREADSHEET DB & CETAK ====================

function copyParentLink() {
  var baseUrl = getPublicSiteBaseUrl() || APP_STATE.webAppUrl;
  if (!baseUrl) return showToast('Buka halaman melalui domain GitHub Pages terlebih dahulu agar link aktif.', 'warning');
  var sep = baseUrl.indexOf('?') === -1 ? '?' : '&';
  var parentUrl = baseUrl + sep + 'mode=ortu';

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(parentUrl).then(function() {
      showToast('Link Laman Orang Tua (domain GitHub) berhasil disalin!', 'success');
    }).catch(function() {
      prompt('Salin tautan Laman Orang Tua berikut:', parentUrl);
    });
  } else {
    prompt('Salin tautan Laman Orang Tua berikut:', parentUrl);
  }
}

function openSpreadsheetDb() {
  if (!APP_STATE.spreadsheetUrl) return showToast('URL Spreadsheet database belum tersedia.', 'warning');
  window.open(APP_STATE.spreadsheetUrl, '_blank');
}

function printClassReport() {
  var rows = getFilteredRecapList();
  var visibleCats = getVisibleCategoriesForTable();
  var schoolName = (APP_STATE.config.logoConfig && APP_STATE.config.logoConfig.schoolName) || 'Sistem Sinkronisasi Data Murid';
  var logoUrl = (APP_STATE.config.logoConfig && APP_STATE.config.logoConfig.dataUrl) || '';

  var statusLabelMap = {
    VALID: 'Valid (Hijau)',
    VALID_CATATAN: 'Valid Catatan (Kuning)',
    TIDAK_SESUAI: 'Belum Sesuai (Merah)',
    VALID_DIPERBAIKI: 'Valid Diperbaiki (Biru)',
    BELUM_LENGKAP: 'Belum Lengkap'
  };

  var thHtml = '<th style="width:28px;">No</th><th>Nama Lengkap Murid</th>';
  visibleCats.forEach(function(cat) {
    thHtml += '<th>' + escapeHtml(cat.name) + '</th>';
  });

  var bodyHtml = '';
  rows.forEach(function(s, idx) {
    var cells = '';
    visibleCats.forEach(function(cat) {
      var stObj = getStudentCatStatusObj(s, cat);
      var lbl = statusLabelMap[stObj.status] || stObj.status;
      cells += '<td><strong>' + escapeHtml(lbl) + '</strong>' +
        (stObj.keterangan ? '<br><small>' + escapeHtml(stObj.keterangan) + '</small>' : '') + '</td>';
    });
    bodyHtml += '<tr>' +
      '<td style="text-align:center;">' + (idx + 1) + '</td>' +
      '<td><strong>' + escapeHtml(s.Nama_Tampil) + '</strong>' +
        (isStudentLocked(s) ? '<br><small>[Terkunci]</small>' : '') + '</td>' +
      cells +
    '</tr>';
  });

  if (!bodyHtml) {
    bodyHtml = '<tr><td colspan="' + (2 + visibleCats.length) + '" style="text-align:center;">Tidak ada data.</td></tr>';
  }

  document.getElementById('print-area').innerHTML =
    '<div class="print-header">' +
      (logoUrl ? '<img src="' + logoUrl + '" class="print-logo" alt="Logo">' : '') +
      '<h2>' + escapeHtml(schoolName) + '</h2>' +
      '<div>LAPORAN REKAP SINKRONISASI DATA MURID</div>' +
      '<div>Angkatan: <strong>' + escapeHtml(APP_STATE.selectedAngkatan) + '</strong> | Kelas: <strong>' + escapeHtml(APP_STATE.selectedKelas) + '</strong> | Dicetak: ' + new Date().toLocaleDateString('id-ID') + '</div>' +
    '</div>' +
    '<table class="print-table">' +
      '<thead><tr>' + thHtml + '</tr></thead>' +
      '<tbody>' + bodyHtml + '</tbody>' +
    '</table>';

  window.print();
}

// ==================== LAMAN KHUSUS ORANG TUA (KATEGORI DINAMIS) ====================

function switchToParentView() {
  initParentPortal(true);
}

function switchToAdminLogin() {
  showScreen('view-login');
}

function initParentPortal(showBackToAdminBtn) {
  showScreen('view-parent');
  document.getElementById('btn-parent-to-admin').classList.toggle('hidden', !showBackToAdminBtn);

  var reqId = beginRequest();
  showLoader('Memuat Portal Orang Tua...', 'Mengambil daftar angkatan dan kelas.');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (!res || !res.success) return showToast((res && res.message) ? res.message : 'Gagal memuat data.', 'error');

      APP_STATE.config.angkatanList = res.angkatanList || [];
      APP_STATE.config.kelasList = res.kelasList || [];
      if (res.kelasByAngkatan) APP_STATE.config.kelasByAngkatan = res.kelasByAngkatan;
      if (res.logoConfig) {
        APP_STATE.config.logoConfig = res.logoConfig;
        applyLogoConfigToUI();
      }
      parentBackToAngkatan();
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Gagal memuat portal: ' + err.message, 'error');
    })
    .getParentInitData();
}

function setParentStep(step) {
  ['angkatan', 'kelas', 'category', 'recap'].forEach(function(s) {
    var el = document.getElementById('parent-step-' + s);
    if (el) el.classList.toggle('hidden', s !== step);
  });
}

function parentBackToAngkatan() {
  APP_STATE.parentAngkatan = '';
  APP_STATE.parentKelas = '';
  APP_STATE.parentCategories = [];
  APP_STATE.parentStudents = [];
  APP_STATE.parentStudentsLoadedFor = '';
  setParentStep('angkatan');

  var grid = document.getElementById('parent-angkatan-grid');
  var list = APP_STATE.config.angkatanList || [];
  if (list.length === 0) {
    grid.innerHTML = '<div class="card" style="grid-column:1/-1;text-align:center;">Data Angkatan belum tersedia.</div>';
    return;
  }

  var html = '';
  list.forEach(function(angk) {
    html += '<div class="select-card"><div class="select-card-clickable" onclick="selectParentAngkatan(\'' + escapeJsStr(angk) + '\')">' +
      '<div class="select-card-icon">🎓</div>' +
      '<div class="select-card-title">Angkatan ' + escapeHtml(angk) + '</div>' +
      '<div class="select-card-sub">Klik untuk memilih kelas</div>' +
    '</div></div>';
  });
  grid.innerHTML = html;
}

function selectParentAngkatan(angkatan) {
  APP_STATE.parentAngkatan = angkatan;
  document.getElementById('parent-selected-angkatan-label').textContent = angkatan;
  document.getElementById('parent-selected-angkatan-title').textContent = angkatan;
  parentBackToKelas();
}

function parentBackToKelas() {
  if (!APP_STATE.parentAngkatan) return parentBackToAngkatan();
  APP_STATE.parentKelas = '';
  APP_STATE.parentCategories = [];
  APP_STATE.parentStudents = [];
  APP_STATE.parentStudentsLoadedFor = '';
  setParentStep('kelas');

  var grid = document.getElementById('parent-kelas-grid');
  var list = getKelasListForAngkatan(APP_STATE.parentAngkatan);
  if (list.length === 0) {
    grid.innerHTML = '<div class="card" style="grid-column:1/-1;text-align:center;">Belum ada kelas di Angkatan ini.</div>';
    return;
  }

  var html = '';
  list.forEach(function(kls) {
    html += '<div class="select-card"><div class="select-card-clickable" onclick="selectParentKelas(\'' + escapeJsStr(kls) + '\')">' +
      '<div class="select-card-icon">🏫</div>' +
      '<div class="select-card-title">Kelas ' + escapeHtml(kls) + '</div>' +
      '<div class="select-card-sub">Angkatan ' + escapeHtml(APP_STATE.parentAngkatan) + '</div>' +
    '</div></div>';
  });
  grid.innerHTML = html;
}

function selectParentKelas(kelas) {
  APP_STATE.parentKelas = kelas;
  document.getElementById('parent-cat-kelas-label').textContent = kelas;
  document.getElementById('parent-cat-angkatan-label').textContent = APP_STATE.parentAngkatan;
  loadParentRecap(false);
}

function parentBackToCategory() {
  if (!APP_STATE.parentKelas) return parentBackToKelas();
  renderParentCategoryCards();
  setParentStep('category');
}

function loadParentRecap(stayOnRecap) {
  var reqId = beginRequest();
  showLoader('Memuat Kategori & Status Kelas ' + APP_STATE.parentKelas + '...', 'Mengambil data terbaru dari sekolah.');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (!res || !res.success) return showToast((res && res.message) ? res.message : 'Gagal memuat data.', 'error');

      APP_STATE.parentCategories = res.categories || [];
      APP_STATE.parentStudents = res.students || [];
      APP_STATE.parentStudentsLoadedFor = APP_STATE.parentAngkatan + '||' + APP_STATE.parentKelas;
      document.getElementById('parent-recap-time').textContent = res.updatedAt || '-';

      renderParentCategoryCards();
      if (stayOnRecap && APP_STATE.parentCategory) {
        var stillExists = APP_STATE.parentCategories.some(function(c) { return c.id === APP_STATE.parentCategory; });
        if (stillExists) {
          selectParentCategory(APP_STATE.parentCategory, true);
          return;
        }
      }
      setParentStep('category');
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Gagal memuat data: ' + err.message, 'error');
    })
    .getParentRecap(APP_STATE.parentAngkatan, APP_STATE.parentKelas);
}

function renderParentCategoryCards() {
  var grid = document.getElementById('parent-category-grid');
  var switcher = document.getElementById('parent-category-switcher');
  var cats = APP_STATE.parentCategories || [];

  if (cats.length === 0) {
    grid.innerHTML = '<div class="card" style="grid-column:1/-1;text-align:center;">Belum ada kategori perbandingan yang diaktifkan oleh wali kelas.</div>';
    if (switcher) switcher.innerHTML = '';
    return;
  }

  var cardHtml = '';
  var optHtml = '';
  cats.forEach(function(cat) {
    var safeId = escapeJsStr(cat.id);
    cardHtml += '<button type="button" class="parent-cat-card cat-' + escapeHtml(cat.color || 'teal') + '" onclick="selectParentCategory(\'' + safeId + '\', false)">' +
      '<div>' +
        '<div class="parent-cat-icon">' + escapeHtml(cat.icon || '📑') + '</div>' +
        '<div class="parent-cat-title">' + escapeHtml(cat.name) + '</div>' +
        '<div class="parent-cat-desc">' + escapeHtml(cat.desc || 'Cek kesesuaian dokumen murid') + '</div>' +
      '</div>' +
      '<div class="parent-cat-cta">Lihat Status Data →</div>' +
    '</button>';

    optHtml += '<option value="' + escapeHtml(cat.id) + '">' + escapeHtml(cat.icon || '📑') + ' ' + escapeHtml(cat.name) + '</option>';
  });

  grid.innerHTML = cardHtml;
  if (switcher) switcher.innerHTML = optHtml;
}

function selectParentCategory(catId, isQuickSwitch) {
  var cats = APP_STATE.parentCategories || [];
  var chosen = null;
  for (var i = 0; i < cats.length; i++) {
    if (cats[i].id === catId) { chosen = cats[i]; break; }
  }
  if (!chosen && cats.length > 0) chosen = cats[0];
  if (!chosen) return;

  APP_STATE.parentCategory = chosen.id;
  document.getElementById('parent-recap-category-title').textContent = chosen.name;
  document.getElementById('parent-status-col-header').textContent = 'Status ' + chosen.name;
  document.getElementById('parent-recap-kelas-label').textContent = APP_STATE.parentKelas;
  document.getElementById('parent-recap-angkatan-label').textContent = APP_STATE.parentAngkatan;

  var switcher = document.getElementById('parent-category-switcher');
  if (switcher) switcher.value = chosen.id;

  if (!isQuickSwitch) {
    document.getElementById('parent-search-input').value = '';
    setParentStep('recap');
  }
  renderParentTable();
}

function renderParentTable() {
  var tbody = document.getElementById('parent-recap-tbody');
  var catId = APP_STATE.parentCategory;
  var q = (document.getElementById('parent-search-input').value || '').trim().toLowerCase();

  var rows = (APP_STATE.parentStudents || []).filter(function(s) {
    return !q || String(s.nama).toLowerCase().indexOf(q) !== -1;
  });

  if (rows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-cell">Data murid belum tersedia atau nama tidak ditemukan.</td></tr>';
    return;
  }

  var html = '';
  rows.forEach(function(s, idx) {
    var stObj = (s.statuses && s.statuses[catId]) || { status: 'BELUM_LENGKAP', keterangan: 'Berkas belum lengkap' };
    html += '<tr>' +
      '<td>' + (idx + 1) + '</td>' +
      '<td><strong>' + escapeHtml(s.nama) + '</strong></td>' +
      '<td>' + renderStatusBadge(stObj.status, true) + '</td>' +
      '<td>' + escapeHtml(stObj.keterangan || '-') + '</td>' +
    '</tr>';
  });
  tbody.innerHTML = html;
}
