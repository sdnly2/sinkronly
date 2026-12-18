/**
 * ============================================================================
 * FILE: app-forms.js (Versi 8 — Edisi GitHub Pages Frontend)
 * - Edit & Detail Murid Instan via Cache Kelas (Edit Bergiliran A -> B -> C Cepat)
 * - Update In-Memory Setelah Simpan/Perbaikan Tanpa Muat Ulang Seluruh Kelas
 * - Formulir 5 Berkas Bawaan + Tab Dinamis Jenis Berkas Kustom Per Kelas
 * - Visual Diff Dinamis + Pengaturan Mode Wali, Toleransi Alamat & Kunci Data
 * - Antrean Perbaikan Sekaligus (Termasuk Berkas Kustom) & Import Template Per Kelas
 * ============================================================================
 */

var CLIENT_UPPERCASE_FIELDS = [
  'Nama_Lengkap', 'Tempat_Lahir', 'Kecamatan', 'Kelurahan',
  'Nama_Ayah', 'Nama_Ibu', 'Nama_Wali'
];

var CLIENT_NUMERIC_FIELDS = ['NIPD', 'NISN', 'NIK', 'NIK_Ayah', 'NIK_Ibu', 'NIK_Wali'];

// ==================== 1. RENDER TAB DINAMIS BERKAS KUSTOM DI FORMULIR ====================

function renderCustomDocFormTabsAndPanes() {
  var tabsWrap = document.getElementById('student-form-custom-tabs');
  var panesWrap = document.getElementById('custom-doc-form-panes');
  if (!tabsWrap || !panesWrap) return;

  var customDocs = (APP_STATE.classConfig && APP_STATE.classConfig.customDocs) || [];
  if (customDocs.length === 0) {
    tabsWrap.innerHTML = '';
    panesWrap.innerHTML = '';
    return;
  }

  var tabsHtml = '';
  var panesHtml = '';

  customDocs.forEach(function(cd, idx) {
    var tabKey = 'cdoc_' + cd.id;
    var safeTab = escapeJsStr(tabKey);
    var safeDocId = escapeJsStr(cd.id);

    tabsHtml += '<button type="button" class="doc-tab" data-tab="' + escapeHtml(tabKey) + '" onclick="switchFormTab(\'' + safeTab + '\')">' +
      '<span class="tab-num">' + (6 + idx) + '</span> ' +
      '<span>' + escapeHtml(cd.name) + '</span> ' +
      '<span id="tab-badge-' + escapeHtml(tabKey) + '" class="tab-dot"></span>' +
    '</button>';

    var fieldsHtml = '';
    (cd.fields || []).forEach(function(fk) {
      fieldsHtml += buildCustomDocFieldInputHtml(cd.id, fk);
    });

    var prevTab = (idx === 0) ? 'bio' : ('cdoc_' + customDocs[idx - 1].id);
    var nextTab = (idx < customDocs.length - 1) ? ('cdoc_' + customDocs[idx + 1].id) : '';

    panesHtml += '<div id="form-tab-' + escapeHtml(tabKey) + '" class="form-tab-pane hidden">' +
      '<div class="info-banner info-teal flex-between">' +
        '<div><strong>Berkas Tambahan — ' + escapeHtml(cd.name) + ':</strong> Berkas kustom khusus Kelas ' + escapeHtml(APP_STATE.selectedKelas) + '.</div>' +
        '<button type="button" class="btn btn-outline btn-sm" onclick="copyToCustomDoc(\'' + safeDocId + '\')">📋 Salin Data Cocok dari Dapodik / KK</button>' +
      '</div>' +

      '<div class="skip-doc-box">' +
        '<label class="checkbox-label">' +
          '<input type="checkbox" id="' + escapeHtml(tabKey) + '_skip_cb" onchange="toggleSkipDoc(\'' + safeTab + '\')">' +
          '<span><strong>Lewati ' + escapeHtml(cd.name) + ' untuk sementara</strong></span>' +
        '</label>' +
        '<div id="' + escapeHtml(tabKey) + '_skip_reasons" class="skip-reason-group hidden">' +
          '<div class="skip-reason-title">Pilih alasan ' + escapeHtml(cd.name) + ' dilewati *:</div>' +
          '<div class="radio-inline-group">' +
            '<label class="radio-pill"><input type="radio" name="' + escapeHtml(tabKey) + '_skip_reason" value="Belum ada ' + escapeHtml(cd.name) + '"> Belum ada berkas ini</label>' +
            '<label class="radio-pill"><input type="radio" name="' + escapeHtml(tabKey) + '_skip_reason" value="Belum mengumpulkan ' + escapeHtml(cd.name) + '"> Belum mengumpulkan berkas ini</label>' +
            '<label class="radio-pill"><input type="radio" name="' + escapeHtml(tabKey) + '_skip_reason" value="Belum diinput manual"> Belum diinput manual</label>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div id="' + escapeHtml(tabKey) + '_fields_wrap">' +
        '<div class="form-grid-2">' + fieldsHtml + '</div>' +
      '</div>' +

      '<div class="tab-nav-footer">' +
        '<button type="button" class="btn btn-outline" onclick="switchFormTab(\'' + escapeJsStr(prevTab) + '\')">← Sebelumnya</button>' +
        (nextTab
          ? '<button type="button" class="btn btn-outline" onclick="switchFormTab(\'' + escapeJsStr(nextTab) + '\')">Lanjut Berkas Berikutnya →</button>'
          : '<span></span>') +
      '</div>' +
    '</div>';
  });

  tabsWrap.innerHTML = tabsHtml;
  panesWrap.innerHTML = panesHtml;

  populateMasterDropdowns();
  customDocs.forEach(function(cd) {
    if ((cd.fields || []).indexOf('Tanggal_Lahir') !== -1) {
      initTripleDateDropdowns('cdoc_' + cd.id);
    }
  });
}

function buildCustomDocFieldInputHtml(docId, fk) {
  var prefix = 'cdoc_' + docId;
  var inputId = prefix + '_' + fk;
  var label = getFieldLabelClient(fk);

  if (fk === 'Nama_Lengkap') {
    return '<div class="form-group span-2">' +
      '<label for="' + inputId + '">Nama Lengkap Anak (Otomatis HURUF KAPITAL) *</label>' +
      '<input type="text" id="' + inputId + '" class="input-uppercase" placeholder="Sesuai berkas" oninput="forceUppercase(this); updateFormTabDots();">' +
    '</div>';
  }
  if (fk === 'Tanggal_Lahir') {
    return '<div class="form-group">' +
      '<label>Tanggal Lahir (Wajib DD/MM/YYYY) <span id="' + prefix + '_Tanggal_Lahir_badge" class="date-format-badge">Belum dipilih</span></label>' +
      '<input type="hidden" id="' + prefix + '_Tanggal_Lahir">' +
      '<div class="date-triple-grid">' +
        '<select id="' + prefix + '_tgl_day" onchange="syncTripleDate(\'' + escapeJsStr(prefix) + '\')"></select>' +
        '<select id="' + prefix + '_tgl_month" onchange="syncTripleDate(\'' + escapeJsStr(prefix) + '\')"></select>' +
        '<select id="' + prefix + '_tgl_year" onchange="syncTripleDate(\'' + escapeJsStr(prefix) + '\')"></select>' +
      '</div>' +
    '</div>';
  }
  if (fk === 'Jenis_Kelamin') {
    return '<div class="form-group">' +
      '<label for="' + inputId + '">Jenis Kelamin</label>' +
      '<select id="' + inputId + '"><option value="">-- Pilih Jenis Kelamin --</option><option value="Laki-laki">Laki-laki</option><option value="Perempuan">Perempuan</option></select>' +
    '</div>';
  }
  if (fk === 'Agama') {
    return '<div class="form-group">' +
      '<label for="' + inputId + '">Agama</label>' +
      '<select id="' + inputId + '" class="select-agama"></select>' +
    '</div>';
  }
  if (fk === 'RT') {
    return '<div class="form-group">' +
      '<label for="' + inputId + '">RT</label>' +
      '<select id="' + inputId + '" class="select-rt"></select>' +
    '</div>';
  }
  if (fk === 'RW') {
    return '<div class="form-group">' +
      '<label for="' + inputId + '">RW</label>' +
      '<select id="' + inputId + '" class="select-rw"></select>' +
    '</div>';
  }
  if (fk === 'Pekerjaan_Ayah' || fk === 'Pekerjaan_Ibu' || fk === 'Pekerjaan_Wali') {
    var cls = fk === 'Pekerjaan_Ayah' ? 'select-pekerjaan-ayah' : (fk === 'Pekerjaan_Ibu' ? 'select-pekerjaan-ibu' : 'select-pekerjaan-wali');
    return '<div class="form-group">' +
      '<label for="' + inputId + '_select">' + escapeHtml(label) + '</label>' +
      '<select id="' + inputId + '_select" class="' + cls + '" onchange="toggleManualJob(\'' + escapeJsStr(inputId) + '\')"></select>' +
      '<input type="text" id="' + inputId + '_manual" class="mt-6 hidden" placeholder="Ketik pekerjaan manual..." oninput="forceTitleCase(this)">' +
    '</div>';
  }
  if (CLIENT_NUMERIC_FIELDS.indexOf(fk) !== -1) {
    var expLen = fk === 'NISN' ? 10 : (fk === 'NIPD' ? 0 : 16);
    return '<div class="form-group">' +
      '<label for="' + inputId + '">' + escapeHtml(label) + ' (Angka Saja)</label>' +
      '<input type="text" id="' + inputId + '" inputmode="numeric" maxlength="20" oninput="enforceNumericOnly(this, \'warn_' + inputId + '\', ' + expLen + ', \'' + escapeJsStr(label) + '\'); updateFormTabDots();">' +
      '<div id="warn_' + inputId + '" class="soft-warning hidden"></div>' +
    '</div>';
  }
  if (CLIENT_UPPERCASE_FIELDS.indexOf(fk) !== -1) {
    return '<div class="form-group">' +
      '<label for="' + inputId + '">' + escapeHtml(label) + ' (HURUF KAPITAL)</label>' +
      '<input type="text" id="' + inputId + '" class="input-uppercase" oninput="forceUppercase(this)">' +
    '</div>';
  }
  var spanCls = (fk === 'Alamat' || fk === 'Catatan') ? ' span-2' : '';
  return '<div class="form-group' + spanCls + '">' +
    '<label for="' + inputId + '">' + escapeHtml(label) + '</label>' +
    '<input type="text" id="' + inputId + '" placeholder="Masukkan ' + escapeHtml(label.toLowerCase()) + ' sesuai berkas">' +
  '</div>';
}

function copyToCustomDoc(docId) {
  var docMeta = getDocMetaClient(docId, APP_STATE.classConfig);
  if (!docMeta) return;

  var hasDap = !document.getElementById('dap_skip_cb').checked && !!getVal('dap_Nama_Lengkap');
  var hasKK = !document.getElementById('kk_skip_cb').checked && !!getVal('kk_Nama_Lengkap');
  if (!hasDap && !hasKK) {
    return showToast('Data Dapodik maupun KK belum diisi untuk disalin.', 'warning');
  }

  var tabKey = 'cdoc_' + docId;
  var skipCb = document.getElementById(tabKey + '_skip_cb');
  if (skipCb && skipCb.checked) {
    skipCb.checked = false;
    toggleSkipDoc(tabKey);
  }

  var srcDap = hasDap ? collectExtendedDocForm('dap') : null;
  var srcKK = hasKK ? collectExtendedDocForm('kk') : null;
  var merged = Object.assign({}, srcKK || {}, srcDap || {});
  fillSingleCustomDocForm(docMeta, merged);
  updateFormTabDots();
  showToast('Data yang cocok disalin ke ' + docMeta.name + '. Cocokkan kembali dengan berkas fisik!', 'info');
}

function fillSingleCustomDocForm(cd, dataObj) {
  var prefix = 'cdoc_' + cd.id;
  var d = dataObj || {};
  (cd.fields || []).forEach(function(fk) {
    var inputId = prefix + '_' + fk;
    var val = d[fk] || '';
    if (fk === 'Tanggal_Lahir') {
      setTripleDateValue(prefix, val);
    } else if (fk === 'Jenis_Kelamin') {
      setVal(inputId, normalizeGenderClient(val));
    } else if (fk === 'Agama') {
      setAgamaSelectValue(inputId, val);
    } else if (fk === 'RT') {
      setRtRwSelectValue(inputId, val, 'RT');
    } else if (fk === 'RW') {
      setRtRwSelectValue(inputId, val, 'RW');
    } else if (fk === 'Pekerjaan_Ayah' || fk === 'Pekerjaan_Ibu' || fk === 'Pekerjaan_Wali') {
      setJobValue(inputId, val);
    } else if (CLIENT_UPPERCASE_FIELDS.indexOf(fk) !== -1) {
      setVal(inputId, String(val).toUpperCase());
    } else {
      setVal(inputId, val);
    }
  });
}

function collectSingleCustomDocForm(cd) {
  var prefix = 'cdoc_' + cd.id;
  var skipCb = document.getElementById(prefix + '_skip_cb');
  if (skipCb && skipCb.checked) return null;

  var obj = {};
  var hasAnyVal = false;

  (cd.fields || []).forEach(function(fk) {
    var inputId = prefix + '_' + fk;
    var val = '';
    if (fk === 'Tanggal_Lahir') {
      val = getVal(prefix + '_Tanggal_Lahir');
    } else if (fk === 'Pekerjaan_Ayah' || fk === 'Pekerjaan_Ibu' || fk === 'Pekerjaan_Wali') {
      val = getJobValue(inputId);
    } else {
      val = getVal(inputId);
      if (CLIENT_UPPERCASE_FIELDS.indexOf(fk) !== -1) val = val.toUpperCase();
      if (fk === 'Agama') val = normalizeAgamaClient(val);
    }
    obj[fk] = val;
    if (val) hasAnyVal = true;
  });

  return hasAnyVal ? obj : null;
}

// ==================== 2. FORMULIR INPUT / EDIT (INSTAN VIA CACHE KELAS) ====================

function openStudentFormModal(idMurid) {
  if (idMurid) {
    var cachedRec = APP_STATE.detailsCache[idMurid];
    var listRec = (APP_STATE.recapStudents || []).filter(function(s) { return s.ID_Murid === idMurid; })[0];
    var targetRekap = (cachedRec && cachedRec.rekap) || listRec;
    if (targetRekap && isStudentLocked(targetRekap)) {
      showToast('Data "' + targetRekap.Nama_Tampil + '" sedang terkunci (🔒). Klik tombol "🔓 Buka Kunci" terlebih dahulu.', 'warning');
      return;
    }
  }

  renderCustomDocFormTabsAndPanes();
  resetStudentForm();
  document.getElementById('form-meta-angkatan').textContent = APP_STATE.selectedAngkatan;
  document.getElementById('form-meta-kelas').textContent = APP_STATE.selectedKelas;

  if (!idMurid) {
    document.getElementById('student-form-title').textContent = 'Input Data Murid Baru';
    document.getElementById('edit-student-id').value = '';
    switchFormTab('akte');
    updateFormTabDots();
    openModal('modal-student-form');
    return;
  }

  var cached = APP_STATE.detailsCache[idMurid];
  if (cached && cached.rekap) {
    document.getElementById('student-form-title').textContent = 'Edit Data Murid — ' + (cached.rekap.Nama_Tampil || '');
    document.getElementById('edit-student-id').value = idMurid;
    fillStudentFormFromServer(cached);
    switchFormTab('akte');
    updateFormTabDots();
    openModal('modal-student-form');
    return;
  }

  var reqId = beginRequest();
  showLoader('Memuat Data Murid...', 'Mengambil data berkas murid dari Spreadsheet.');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);
      if (!res || !res.success) return showToast((res && res.message) ? res.message : 'Gagal memuat data murid.', 'error');

      APP_STATE.detailsCache[idMurid] = res;
      document.getElementById('student-form-title').textContent = 'Edit Data Murid — ' + (res.rekap.Nama_Tampil || '');
      document.getElementById('edit-student-id').value = idMurid;
      fillStudentFormFromServer(res);
      switchFormTab('akte');
      updateFormTabDots();
      openModal('modal-student-form');
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Gagal memuat data: ' + err.message, 'error');
    })
    .getStudentDetail(APP_STATE.sessionToken, idMurid);
}

function resetStudentForm() {
  populateMasterDropdowns();

  ['akte', 'kk', 'dap', 'nisn', 'bio'].forEach(function(p) {
    var cb = document.getElementById(p + '_skip_cb');
    if (cb) cb.checked = false;
    clearRadioGroup(p + '_skip_reason');
    toggleSkipDoc(p);
  });

  ((APP_STATE.classConfig && APP_STATE.classConfig.customDocs) || []).forEach(function(cd) {
    var tabKey = 'cdoc_' + cd.id;
    var cb = document.getElementById(tabKey + '_skip_cb');
    if (cb) cb.checked = false;
    clearRadioGroup(tabKey + '_skip_reason');
    toggleSkipDoc(tabKey);
    fillSingleCustomDocForm(cd, {});
  });

  setVal('akte_Nama_Lengkap', '');
  setVal('akte_Jenis_Kelamin', '');
  setTripleDateValue('akte', '');
  setVal('akte_Tempat_Lahir', '');
  setVal('akte_Nama_Ayah', '');
  setVal('akte_Nama_Ibu', '');
  setVal('akte_Catatan_Akte', '');

  setVal('nisn_NISN', '');
  hideEl('warn_nisn_NISN');
  setVal('nisn_Jenis_Kelamin', '');
  setVal('nisn_Nama_Lengkap', '');
  setVal('nisn_Tempat_Lahir', '');
  setTripleDateValue('nisn', '');

  setVal('bio_NISN', '');
  hideEl('warn_bio_NISN');
  setVal('bio_Jenis_Kelamin', '');
  setVal('bio_Nama_Lengkap', '');
  setVal('bio_Tempat_Lahir', '');
  setTripleDateValue('bio', '');
  setVal('bio_Alamat', '');

  syncWaliModeRadios('NORMAL');

  ['kk', 'dap'].forEach(function(p) {
    setVal(p + '_Nama_Lengkap', '');
    if (p === 'dap') {
      setVal('dap_NIPD', '');
      setVal('dap_NISN', '');
      hideEl('warn_dap_NISN');
    }
    setVal(p + '_NIK', '');
    hideEl('warn_' + p + '_NIK');
    setVal(p + '_Jenis_Kelamin', '');
    setVal(p + '_Tempat_Lahir', '');
    setTripleDateValue(p, '');
    setVal(p + '_Agama', '');
    setVal(p + '_Alamat', '');
    setVal(p + '_RT', '');
    setVal(p + '_RW', '');

    setRadioVal(p + '_Wilayah_Bogor', 'Bogor');
    toggleRegionMode(p);
    setVal(p + '_Kecamatan_select', '');
    populateKelurahanBogor(p, '');
    setVal(p + '_Kecamatan_manual', '');
    setVal(p + '_Kelurahan_manual', '');

    setVal(p + '_Nama_Ayah', '');
    setJobValue(p + '_Pekerjaan_Ayah', '');
    setVal(p + '_NIK_Ayah', '');
    hideEl('warn_' + p + '_NIK_Ayah');

    setVal(p + '_Nama_Ibu', '');
    setJobValue(p + '_Pekerjaan_Ibu', '');
    setVal(p + '_NIK_Ibu', '');
    hideEl('warn_' + p + '_NIK_Ibu');

    var hasWali = document.getElementById(p + '_has_wali');
    if (hasWali) hasWali.checked = false;
    toggleWaliSection(p);
    setVal(p + '_Nama_Wali', '');
    setJobValue(p + '_Pekerjaan_Wali', '');
    setVal(p + '_NIK_Wali', '');
    hideEl('warn_' + p + '_NIK_Wali');
  });
}

function setRtRwSelectValue(selectId, rawVal, prefixLabel) {
  var sel = document.getElementById(selectId);
  if (!sel) return;
  var cleanNum = normalizeRtRwClient(rawVal);
  if (!cleanNum) { sel.value = ''; return; }
  if (!sel.querySelector('option[value="' + cleanNum + '"]')) {
    var n = parseInt(cleanNum, 10);
    var label = (!isNaN(n) && n < 10) ? ('0' + n) : cleanNum;
    var opt = document.createElement('option');
    opt.value = cleanNum;
    opt.textContent = prefixLabel + ' ' + label;
    sel.appendChild(opt);
  }
  sel.value = cleanNum;
}

function setAgamaSelectValue(selectId, rawVal) {
  var sel = document.getElementById(selectId);
  if (!sel) return;
  var normalized = normalizeAgamaClient(rawVal);
  if (!normalized || normalized === '-') { sel.value = ''; return; }
  if (!sel.querySelector('option[value="' + normalized.replace(/"/g, '\\"') + '"]')) {
    var opt = document.createElement('option');
    opt.value = normalized;
    opt.textContent = normalized;
    sel.appendChild(opt);
  }
  sel.value = normalized;
}

function fillStudentFormFromServer(res) {
  var r = res.rekap || {};

  if (res.akte) {
    var a = res.akte;
    setVal('akte_Nama_Lengkap', String(a.Nama_Lengkap || '').toUpperCase());
    setVal('akte_Jenis_Kelamin', normalizeGenderClient(a.Jenis_Kelamin));
    setTripleDateValue('akte', a.Tanggal_Lahir);
    setVal('akte_Tempat_Lahir', String(a.Tempat_Lahir || '').toUpperCase());
    setVal('akte_Nama_Ayah', String(a.Nama_Ayah || '').toUpperCase());
    setVal('akte_Nama_Ibu', String(a.Nama_Ibu || '').toUpperCase());
    setVal('akte_Catatan_Akte', a.Catatan_Akte);
  } else if (r.Alasan_Skip_Akte) {
    document.getElementById('akte_skip_cb').checked = true;
    toggleSkipDoc('akte');
    setRadioVal('akte_skip_reason', r.Alasan_Skip_Akte);
  }

  if (res.kk) {
    fillExtendedDocForm('kk', res.kk);
  } else if (r.Alasan_Skip_KK) {
    document.getElementById('kk_skip_cb').checked = true;
    toggleSkipDoc('kk');
    setRadioVal('kk_skip_reason', r.Alasan_Skip_KK);
  }

  if (res.dapodik) {
    fillExtendedDocForm('dap', res.dapodik);
  } else if (r.Alasan_Skip_Dapodik) {
    document.getElementById('dap_skip_cb').checked = true;
    toggleSkipDoc('dap');
    setRadioVal('dap_skip_reason', r.Alasan_Skip_Dapodik);
  }

  if (res.nisn) {
    var n = res.nisn;
    setVal('nisn_NISN', n.NISN);
    enforceNumericOnly(document.getElementById('nisn_NISN'), 'warn_nisn_NISN', 10, 'NISN');
    setVal('nisn_Nama_Lengkap', String(n.Nama_Lengkap || '').toUpperCase());
    setVal('nisn_Tempat_Lahir', String(n.Tempat_Lahir || '').toUpperCase());
    setTripleDateValue('nisn', n.Tanggal_Lahir);
    setVal('nisn_Jenis_Kelamin', normalizeGenderClient(n.Jenis_Kelamin));
  } else if (r.Alasan_Skip_NISN) {
    document.getElementById('nisn_skip_cb').checked = true;
    toggleSkipDoc('nisn');
    setRadioVal('nisn_skip_reason', r.Alasan_Skip_NISN);
  }

  if (res.bioRapor) {
    var b = res.bioRapor;
    setVal('bio_NISN', b.NISN);
    enforceNumericOnly(document.getElementById('bio_NISN'), 'warn_bio_NISN', 10, 'NISN');
    setVal('bio_Nama_Lengkap', String(b.Nama_Lengkap || '').toUpperCase());
    setVal('bio_Tempat_Lahir', String(b.Tempat_Lahir || '').toUpperCase());
    setTripleDateValue('bio', b.Tanggal_Lahir);
    setVal('bio_Jenis_Kelamin', normalizeGenderClient(b.Jenis_Kelamin));
    setVal('bio_Alamat', b.Alamat);
  } else if (r.Alasan_Skip_Bio_Rapor) {
    document.getElementById('bio_skip_cb').checked = true;
    toggleSkipDoc('bio');
    setRadioVal('bio_skip_reason', r.Alasan_Skip_Bio_Rapor);
  }

  var customDocsData = res.customDocs || {};
  var punyaCustomMap = parseJsonSafe(r.Punya_Kustom_JSON, {});
  ((APP_STATE.classConfig && APP_STATE.classConfig.customDocs) || []).forEach(function(cd) {
    var tabKey = 'cdoc_' + cd.id;
    var cData = customDocsData[cd.id];
    if (cData) {
      fillSingleCustomDocForm(cd, cData);
    } else if (punyaCustomMap[cd.id] && punyaCustomMap[cd.id].alasanSkip) {
      var cb = document.getElementById(tabKey + '_skip_cb');
      if (cb) {
        cb.checked = true;
        toggleSkipDoc(tabKey);
        setRadioVal(tabKey + '_skip_reason', punyaCustomMap[cd.id].alasanSkip);
      }
    }
  });

  syncWaliModeRadios(r.Mode_Banding_Wali === 'WALI' ? 'WALI' : 'NORMAL');
}

function fillExtendedDocForm(p, d) {
  setVal(p + '_Nama_Lengkap', String(d.Nama_Lengkap || '').toUpperCase());
  if (p === 'dap') {
    setVal('dap_NIPD', d.NIPD);
    setVal('dap_NISN', d.NISN);
    enforceNumericOnly(document.getElementById('dap_NISN'), 'warn_dap_NISN', 10, 'NISN');
  }
  setVal(p + '_NIK', d.NIK);
  enforceNumericOnly(document.getElementById(p + '_NIK'), 'warn_' + p + '_NIK', 16, 'NIK');
  setVal(p + '_Jenis_Kelamin', normalizeGenderClient(d.Jenis_Kelamin));
  setVal(p + '_Tempat_Lahir', String(d.Tempat_Lahir || '').toUpperCase());
  setTripleDateValue(p, d.Tanggal_Lahir);

  setAgamaSelectValue(p + '_Agama', d.Agama);
  setVal(p + '_Alamat', d.Alamat);
  setRtRwSelectValue(p + '_RT', d.RT, 'RT');
  setRtRwSelectValue(p + '_RW', d.RW, 'RW');

  var reg = resolveBogorRegionClient(d.Kecamatan, d.Kelurahan);
  var hasRegionText = !!(reg.kecamatan || reg.kelurahan);

  setRadioVal(p + '_Wilayah_Bogor', (reg.isBogor || !hasRegionText) ? 'Bogor' : 'Luar');
  toggleRegionMode(p);

  if (reg.isBogor) {
    setVal(p + '_Kecamatan_select', reg.kecamatan);
    populateKelurahanBogor(p, reg.kelurahan);
    var kelSel = document.getElementById(p + '_Kelurahan_select');
    if (kelSel && reg.kelurahan && !kelSel.value) {
      var opt = document.createElement('option');
      opt.value = reg.kelurahan;
      opt.textContent = reg.kelurahan + ' (Periksa Ejaan)';
      kelSel.appendChild(opt);
      kelSel.value = reg.kelurahan;
    }
    setVal(p + '_Kecamatan_manual', '');
    setVal(p + '_Kelurahan_manual', '');
  } else {
    setVal(p + '_Kecamatan_select', '');
    populateKelurahanBogor(p, '');
    setVal(p + '_Kecamatan_manual', reg.kecamatan);
    setVal(p + '_Kelurahan_manual', reg.kelurahan);
  }

  setVal(p + '_Nama_Ayah', String(d.Nama_Ayah || '').toUpperCase());
  setJobValue(p + '_Pekerjaan_Ayah', d.Pekerjaan_Ayah);
  setVal(p + '_NIK_Ayah', d.NIK_Ayah);
  enforceNumericOnly(document.getElementById(p + '_NIK_Ayah'), 'warn_' + p + '_NIK_Ayah', 16, 'NIK Ayah');

  setVal(p + '_Nama_Ibu', String(d.Nama_Ibu || '').toUpperCase());
  setJobValue(p + '_Pekerjaan_Ibu', d.Pekerjaan_Ibu);
  setVal(p + '_NIK_Ibu', d.NIK_Ibu);
  enforceNumericOnly(document.getElementById(p + '_NIK_Ibu'), 'warn_' + p + '_NIK_Ibu', 16, 'NIK Ibu');

  var adaWali = !!(d.Nama_Wali || d.Pekerjaan_Wali || d.NIK_Wali);
  document.getElementById(p + '_has_wali').checked = adaWali;
  toggleWaliSection(p);
  if (adaWali) {
    setVal(p + '_Nama_Wali', String(d.Nama_Wali || '').toUpperCase());
    setJobValue(p + '_Pekerjaan_Wali', d.Pekerjaan_Wali);
    setVal(p + '_NIK_Wali', d.NIK_Wali);
    enforceNumericOnly(document.getElementById(p + '_NIK_Wali'), 'warn_' + p + '_NIK_Wali', 16, 'NIK Wali');
  }
}

function toggleSkipDoc(prefix) {
  var cb = document.getElementById(prefix + '_skip_cb');
  var reasonsBox = document.getElementById(prefix + '_skip_reasons');
  var fieldsWrap = document.getElementById(prefix + '_fields_wrap');
  if (!cb || !reasonsBox || !fieldsWrap) return;

  var isSkipped = cb.checked;
  reasonsBox.classList.toggle('hidden', !isSkipped);
  fieldsWrap.classList.toggle('hidden', isSkipped);
  if (!isSkipped) clearRadioGroup(prefix + '_skip_reason');
  updateFormTabDots();
}

function switchFormTab(tabName) {
  document.querySelectorAll('#modal-student-form .form-tab-pane').forEach(function(pane) {
    pane.classList.toggle('hidden', pane.id !== ('form-tab-' + tabName));
  });
  document.querySelectorAll('#modal-student-form .doc-tab').forEach(function(btn) {
    btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
  });
  var formBody = document.getElementById('student-form-body');
  if (formBody) formBody.scrollTop = 0;
  updateFormTabDots();
}

function setTabDotState(dotId, isSkipped, isFilled) {
  var el = document.getElementById(dotId);
  if (!el) return;
  el.classList.remove('filled', 'skipped');
  if (isSkipped) el.classList.add('skipped');
  else if (isFilled) el.classList.add('filled');
}

function updateFormTabDots() {
  setTabDotState('tab-badge-akte', document.getElementById('akte_skip_cb').checked, !!getVal('akte_Nama_Lengkap'));
  setTabDotState('tab-badge-kk', document.getElementById('kk_skip_cb').checked, !!getVal('kk_Nama_Lengkap'));
  setTabDotState('tab-badge-dapodik', document.getElementById('dap_skip_cb').checked, !!getVal('dap_Nama_Lengkap'));
  setTabDotState('tab-badge-nisn', document.getElementById('nisn_skip_cb').checked, !!(getVal('nisn_NISN') || getVal('nisn_Nama_Lengkap')));
  setTabDotState('tab-badge-bio', document.getElementById('bio_skip_cb').checked, !!(getVal('bio_NISN') || getVal('bio_Nama_Lengkap')));

  ((APP_STATE.classConfig && APP_STATE.classConfig.customDocs) || []).forEach(function(cd) {
    var tabKey = 'cdoc_' + cd.id;
    var cb = document.getElementById(tabKey + '_skip_cb');
    var filled = !!(getVal(tabKey + '_Nama_Lengkap') || getVal(tabKey + '_NISN') || getVal(tabKey + '_NIK'));
    setTabDotState('tab-badge-' + tabKey, !!(cb && cb.checked), filled);
  });
}

function toggleRegionMode(prefix) {
  var mode = getRadioVal(prefix + '_Wilayah_Bogor') || 'Bogor';
  var isBogor = (mode === 'Bogor');
  document.getElementById(prefix + '_bogor_kec_wrap').classList.toggle('hidden', !isBogor);
  document.getElementById(prefix + '_bogor_kel_wrap').classList.toggle('hidden', !isBogor);
  document.getElementById(prefix + '_luar_kec_wrap').classList.toggle('hidden', isBogor);
  document.getElementById(prefix + '_luar_kel_wrap').classList.toggle('hidden', isBogor);
}

function getJobRoleByBaseId(baseId) {
  if (baseId.indexOf('Ayah') !== -1) return 'AYAH';
  if (baseId.indexOf('Ibu') !== -1) return 'IBU';
  return 'WALI';
}

function getJobListByBaseId(baseId) {
  var role = getJobRoleByBaseId(baseId);
  if (role === 'AYAH') return PEKERJAAN_AYAH_LIST;
  if (role === 'IBU') return PEKERJAAN_IBU_LIST;
  return PEKERJAAN_WALI_LIST;
}

function toggleManualJob(baseId) {
  var sel = document.getElementById(baseId + '_select');
  var man = document.getElementById(baseId + '_manual');
  if (!sel || !man) return;
  var isManual = (sel.value === 'Lainnya (Ketik Manual)');
  man.classList.toggle('hidden', !isManual);
  if (isManual) man.focus();
}

function getJobValue(baseId) {
  var sel = document.getElementById(baseId + '_select');
  var man = document.getElementById(baseId + '_manual');
  if (!sel) return '';
  if (sel.value === 'Lainnya (Ketik Manual)') {
    var manualTxt = man ? man.value.trim() : '';
    return manualTxt ? normalizeJobClient(manualTxt, getJobRoleByBaseId(baseId)) : '';
  }
  return sel.value;
}

function setJobValue(baseId, val) {
  var sel = document.getElementById(baseId + '_select');
  var man = document.getElementById(baseId + '_manual');
  if (!sel || !man) return;

  var raw = String(val || '').trim();
  if (!raw || raw === '-') {
    sel.value = '';
    man.value = '';
    man.classList.add('hidden');
    return;
  }

  var role = getJobRoleByBaseId(baseId);
  var normalized = normalizeJobClient(raw, role);
  var refList = getJobListByBaseId(baseId);

  if (refList.indexOf(normalized) !== -1 && normalized !== 'Lainnya (Ketik Manual)') {
    sel.value = normalized;
    man.value = '';
    man.classList.add('hidden');
  } else {
    sel.value = 'Lainnya (Ketik Manual)';
    man.value = toTitleCase(raw);
    man.classList.remove('hidden');
  }
}

function toggleWaliSection(prefix) {
  var cb = document.getElementById(prefix + '_has_wali');
  var box = document.getElementById(prefix + '_wali_fields');
  var checked = !!(cb && cb.checked);
  if (box) box.classList.toggle('hidden', !checked);

  var noteA = document.getElementById(prefix + '_ortu_opt_note_a');
  var noteI = document.getElementById(prefix + '_ortu_opt_note_i');
  if (noteA) noteA.classList.toggle('hidden', !checked);
  if (noteI) noteI.classList.toggle('hidden', !checked);

  document.querySelectorAll('.' + prefix + '-ortu-req').forEach(function(el) {
    el.classList.toggle('hidden', checked);
  });
}

function syncWaliModeRadios(val) {
  var clean = (val === 'WALI') ? 'WALI' : 'NORMAL';
  setRadioVal('form_mode_wali', clean);
  setRadioVal('form_mode_wali_dap', clean);
}

// ----- TOMBOL SALIN CEPAT ANTAR BERKAS -----

function copyAkteToKK() {
  if (document.getElementById('akte_skip_cb').checked || !getVal('akte_Nama_Lengkap')) {
    return showToast('Data Akte Kelahiran belum diisi atau sedang dilewati.', 'warning');
  }
  if (document.getElementById('kk_skip_cb').checked) {
    document.getElementById('kk_skip_cb').checked = false;
    toggleSkipDoc('kk');
  }
  setVal('kk_Nama_Lengkap', getVal('akte_Nama_Lengkap').toUpperCase());
  setVal('kk_Jenis_Kelamin', getVal('akte_Jenis_Kelamin'));
  setVal('kk_Tempat_Lahir', getVal('akte_Tempat_Lahir').toUpperCase());
  setTripleDateValue('kk', getVal('akte_Tanggal_Lahir'));
  setVal('kk_Nama_Ayah', getVal('akte_Nama_Ayah') === '-' ? '' : getVal('akte_Nama_Ayah').toUpperCase());
  setVal('kk_Nama_Ibu', getVal('akte_Nama_Ibu') === '-' ? '' : getVal('akte_Nama_Ibu').toUpperCase());
  updateFormTabDots();
  showToast('Data inti dari Akte disalin ke KK. Cek kembali dengan berkas fisik KK!', 'info');
}

function copyKKToDapodik() {
  if (document.getElementById('kk_skip_cb').checked || !getVal('kk_Nama_Lengkap')) {
    return showToast('Data Kartu Keluarga belum diisi atau sedang dilewati.', 'warning');
  }
  if (document.getElementById('dap_skip_cb').checked) {
    document.getElementById('dap_skip_cb').checked = false;
    toggleSkipDoc('dap');
  }
  fillExtendedDocForm('dap', collectExtendedDocForm('kk'));
  updateFormTabDots();
  showToast('Data KK disalin ke Dapodik. Lengkapi NIPD/NISN dan cek dengan Dapodik asli!', 'info');
}

function copyDapodikToNISN() {
  var hasDap = !document.getElementById('dap_skip_cb').checked && !!getVal('dap_Nama_Lengkap');
  var hasKK = !document.getElementById('kk_skip_cb').checked && !!getVal('kk_Nama_Lengkap');
  if (!hasDap && !hasKK) return showToast('Data Dapodik maupun KK belum diisi untuk disalin.', 'warning');

  if (document.getElementById('nisn_skip_cb').checked) {
    document.getElementById('nisn_skip_cb').checked = false;
    toggleSkipDoc('nisn');
  }

  var srcPrefix = hasDap ? 'dap' : 'kk';
  setVal('nisn_NISN', hasDap ? getVal('dap_NISN') : '');
  enforceNumericOnly(document.getElementById('nisn_NISN'), 'warn_nisn_NISN', 10, 'NISN');
  setVal('nisn_Nama_Lengkap', getVal(srcPrefix + '_Nama_Lengkap').toUpperCase());
  setVal('nisn_Tempat_Lahir', getVal(srcPrefix + '_Tempat_Lahir').toUpperCase());
  setTripleDateValue('nisn', getVal(srcPrefix + '_Tanggal_Lahir'));
  setVal('nisn_Jenis_Kelamin', getVal(srcPrefix + '_Jenis_Kelamin'));
  updateFormTabDots();
  showToast('Data disalin ke Data NISN. Cocokkan kembali dengan dokumen NISN asli!', 'info');
}

function copyDapodikToBio() {
  var hasDap = !document.getElementById('dap_skip_cb').checked && !!getVal('dap_Nama_Lengkap');
  var hasKK = !document.getElementById('kk_skip_cb').checked && !!getVal('kk_Nama_Lengkap');
  if (!hasDap && !hasKK) return showToast('Data Dapodik maupun KK belum diisi untuk disalin.', 'warning');

  if (document.getElementById('bio_skip_cb').checked) {
    document.getElementById('bio_skip_cb').checked = false;
    toggleSkipDoc('bio');
  }

  var srcPrefix = hasDap ? 'dap' : 'kk';
  setVal('bio_NISN', hasDap ? getVal('dap_NISN') : getVal('nisn_NISN'));
  enforceNumericOnly(document.getElementById('bio_NISN'), 'warn_bio_NISN', 10, 'NISN');
  setVal('bio_Nama_Lengkap', getVal(srcPrefix + '_Nama_Lengkap').toUpperCase());
  setVal('bio_Tempat_Lahir', getVal(srcPrefix + '_Tempat_Lahir').toUpperCase());
  setTripleDateValue('bio', getVal(srcPrefix + '_Tanggal_Lahir'));
  setVal('bio_Jenis_Kelamin', getVal(srcPrefix + '_Jenis_Kelamin'));
  setVal('bio_Alamat', getVal(srcPrefix + '_Alamat'));
  updateFormTabDots();
  showToast('Data disalin ke Bio Rapor. Cocokkan kembali dengan buku rapor asli!', 'info');
}

// ----- COLLECT DATA FORM -----

function collectAkteForm() {
  if (document.getElementById('akte_skip_cb').checked) return null;
  var nama = getVal('akte_Nama_Lengkap').toUpperCase();
  if (!nama) return null;
  return {
    Nama_Lengkap: nama,
    Jenis_Kelamin: getVal('akte_Jenis_Kelamin'),
    Tempat_Lahir: getVal('akte_Tempat_Lahir').toUpperCase(),
    Tanggal_Lahir: getVal('akte_Tanggal_Lahir'),
    Nama_Ayah: getVal('akte_Nama_Ayah').toUpperCase(),
    Nama_Ibu: getVal('akte_Nama_Ibu').toUpperCase(),
    Catatan_Akte: getVal('akte_Catatan_Akte')
  };
}

function collectExtendedDocForm(p) {
  if (document.getElementById(p + '_skip_cb').checked) return null;
  var nama = getVal(p + '_Nama_Lengkap').toUpperCase();
  if (!nama) return null;

  var wilayahMode = getRadioVal(p + '_Wilayah_Bogor') || 'Bogor';
  var kecRaw = (wilayahMode === 'Bogor' ? getVal(p + '_Kecamatan_select') : getVal(p + '_Kecamatan_manual')).toUpperCase();
  var kelRaw = (wilayahMode === 'Bogor' ? getVal(p + '_Kelurahan_select') : getVal(p + '_Kelurahan_manual')).toUpperCase();
  var reg = resolveBogorRegionClient(kecRaw, kelRaw);
  var hasWali = document.getElementById(p + '_has_wali').checked;

  var obj = {
    Nama_Lengkap: nama,
    Jenis_Kelamin: getVal(p + '_Jenis_Kelamin'),
    Tempat_Lahir: getVal(p + '_Tempat_Lahir').toUpperCase(),
    Tanggal_Lahir: getVal(p + '_Tanggal_Lahir'),
    NIK: getVal(p + '_NIK'),
    Agama: normalizeAgamaClient(getVal(p + '_Agama')),
    Alamat: getVal(p + '_Alamat'),
    RT: getVal(p + '_RT'),
    RW: getVal(p + '_RW'),
    Wilayah_Bogor: reg.isBogor ? 'Bogor' : 'Luar',
    Kecamatan: reg.kecamatan,
    Kelurahan: reg.kelurahan,
    Nama_Ayah: getVal(p + '_Nama_Ayah').toUpperCase(),
    Pekerjaan_Ayah: getJobValue(p + '_Pekerjaan_Ayah'),
    NIK_Ayah: getVal(p + '_NIK_Ayah'),
    Nama_Ibu: getVal(p + '_Nama_Ibu').toUpperCase(),
    Pekerjaan_Ibu: getJobValue(p + '_Pekerjaan_Ibu'),
    NIK_Ibu: getVal(p + '_NIK_Ibu'),
    Nama_Wali: hasWali ? getVal(p + '_Nama_Wali').toUpperCase() : '',
    Pekerjaan_Wali: hasWali ? getJobValue(p + '_Pekerjaan_Wali') : '',
    NIK_Wali: hasWali ? getVal(p + '_NIK_Wali') : '',
    _hasWali: hasWali
  };

  if (p === 'dap') {
    obj.NIPD = getVal('dap_NIPD');
    obj.NISN = getVal('dap_NISN');
  }
  return obj;
}

function collectNisnForm() {
  if (document.getElementById('nisn_skip_cb').checked) return null;
  var nisnVal = getVal('nisn_NISN');
  var nama = getVal('nisn_Nama_Lengkap').toUpperCase();
  var tmp = getVal('nisn_Tempat_Lahir').toUpperCase();
  var tgl = getVal('nisn_Tanggal_Lahir');
  var jk = getVal('nisn_Jenis_Kelamin');
  if (!nisnVal && !nama && !tmp && !tgl && !jk) return null;
  return { NISN: nisnVal, Nama_Lengkap: nama, Tempat_Lahir: tmp, Tanggal_Lahir: tgl, Jenis_Kelamin: jk };
}

function collectBioRaporForm() {
  if (document.getElementById('bio_skip_cb').checked) return null;
  var nisnVal = getVal('bio_NISN');
  var nama = getVal('bio_Nama_Lengkap').toUpperCase();
  var tmp = getVal('bio_Tempat_Lahir').toUpperCase();
  var tgl = getVal('bio_Tanggal_Lahir');
  var jk = getVal('bio_Jenis_Kelamin');
  var alamat = getVal('bio_Alamat');
  if (!nisnVal && !nama && !tmp && !tgl && !jk && !alamat) return null;
  return { NISN: nisnVal, Nama_Lengkap: nama, Tempat_Lahir: tmp, Tanggal_Lahir: tgl, Jenis_Kelamin: jk, Alamat: alamat };
}

// ==================== 3. MODAL KONFIRMASI PRATINJAU & SIMPAN CEPAT ====================

function openConfirmPreviewModal() {
  var skipAkte = document.getElementById('akte_skip_cb').checked;
  var skipKK = document.getElementById('kk_skip_cb').checked;
  var skipDap = document.getElementById('dap_skip_cb').checked;
  var skipNisn = document.getElementById('nisn_skip_cb').checked;
  var skipBio = document.getElementById('bio_skip_cb').checked;

  var alasanSkipAkte = skipAkte ? getRadioVal('akte_skip_reason') : '';
  var alasanSkipKK = skipKK ? getRadioVal('kk_skip_reason') : '';
  var alasanSkipDap = skipDap ? getRadioVal('dap_skip_reason') : '';
  var alasanSkipNisn = skipNisn ? getRadioVal('nisn_skip_reason') : '';
  var alasanSkipBio = skipBio ? getRadioVal('bio_skip_reason') : '';

  var akte = collectAkteForm();
  var kk = collectExtendedDocForm('kk');
  var dapodik = collectExtendedDocForm('dap');
  var nisn = collectNisnForm();
  var bioRapor = collectBioRaporForm();

  if (skipAkte && !alasanSkipAkte) { switchFormTab('akte'); return showToast('Pilih alasan mengapa Akte Kelahiran dilewati.', 'warning'); }
  if (!skipAkte && !akte) { switchFormTab('akte'); return showToast('Tab Akte masih kosong. Isi datanya atau centang Lewati Sementara.', 'warning'); }

  if (skipKK && !alasanSkipKK) { switchFormTab('kk'); return showToast('Pilih alasan mengapa Kartu Keluarga dilewati.', 'warning'); }
  if (!skipKK && !kk) { switchFormTab('kk'); return showToast('Tab KK masih kosong. Isi datanya atau centang Lewati Sementara.', 'warning'); }

  if (skipDap && !alasanSkipDap) { switchFormTab('dapodik'); return showToast('Pilih alasan mengapa Dapodik dilewati.', 'warning'); }
  if (!skipDap && !dapodik) { switchFormTab('dapodik'); return showToast('Tab Dapodik masih kosong. Isi datanya atau centang Lewati Sementara.', 'warning'); }

  if (skipNisn && !alasanSkipNisn) { switchFormTab('nisn'); return showToast('Pilih alasan mengapa Data NISN dilewati.', 'warning'); }
  if (!skipNisn && !nisn) { skipNisn = true; alasanSkipNisn = 'Belum diinput manual'; }

  if (skipBio && !alasanSkipBio) { switchFormTab('bio'); return showToast('Pilih alasan mengapa Bio Rapor dilewati.', 'warning'); }
  if (!skipBio && !bioRapor) { skipBio = true; alasanSkipBio = 'Belum diinput manual'; }

  var customDocsPayload = {};
  var skipCustomPayload = {};
  var hasAnyCustomDoc = false;
  var customList = (APP_STATE.classConfig && APP_STATE.classConfig.customDocs) || [];

  for (var ci = 0; ci < customList.length; ci++) {
    var cd = customList[ci];
    var tabKey = 'cdoc_' + cd.id;
    var cbEl = document.getElementById(tabKey + '_skip_cb');
    var isSkipC = !!(cbEl && cbEl.checked);
    var reasonC = isSkipC ? getRadioVal(tabKey + '_skip_reason') : '';
    var dataC = collectSingleCustomDocForm(cd);

    if (isSkipC && !reasonC) {
      switchFormTab(tabKey);
      return showToast('Pilih alasan mengapa ' + cd.name + ' dilewati.', 'warning');
    }
    if (!isSkipC && !dataC) {
      skipCustomPayload[cd.id] = { skip: true, reason: 'Belum diinput manual' };
    } else if (isSkipC) {
      skipCustomPayload[cd.id] = { skip: true, reason: reasonC };
    } else {
      if (!dataC.Nama_Lengkap) {
        switchFormTab(tabKey);
        return showToast(cd.name + ': Nama Lengkap wajib diisi.', 'error');
      }
      customDocsPayload[cd.id] = dataC;
      skipCustomPayload[cd.id] = { skip: false, reason: '' };
      hasAnyCustomDoc = true;
    }
  }

  if (!akte && !kk && !dapodik && !nisn && !bioRapor && !hasAnyCustomDoc) {
    return showToast('Minimal satu berkas harus diisi agar nama murid tercatat.', 'error');
  }

  var errs = [];
  if (akte) {
    if (!akte.Jenis_Kelamin) errs.push({ tab: 'akte', msg: 'Akte: Jenis Kelamin wajib dipilih.' });
    if (!akte.Tempat_Lahir) errs.push({ tab: 'akte', msg: 'Akte: Tempat Lahir wajib diisi.' });
    if (!akte.Tanggal_Lahir) errs.push({ tab: 'akte', msg: 'Akte: Tanggal Lahir wajib dipilih lengkap.' });
    if (!akte.Nama_Ayah) errs.push({ tab: 'akte', msg: 'Akte: Nama Ayah wajib diisi (ketik "-" jika tidak ada di Akte).' });
    if (!akte.Nama_Ibu) errs.push({ tab: 'akte', msg: 'Akte: Nama Ibu wajib diisi (ketik "-" jika tidak ada di Akte).' });
  }
  if (kk) {
    if (!kk.NIK) errs.push({ tab: 'kk', msg: 'KK: NIK Anak wajib diisi.' });
    if (!kk.Jenis_Kelamin) errs.push({ tab: 'kk', msg: 'KK: Jenis Kelamin wajib dipilih.' });
    if (!kk.Tempat_Lahir) errs.push({ tab: 'kk', msg: 'KK: Tempat Lahir wajib diisi.' });
    if (!kk.Tanggal_Lahir) errs.push({ tab: 'kk', msg: 'KK: Tanggal Lahir wajib dipilih lengkap.' });
    if (!kk.Agama) errs.push({ tab: 'kk', msg: 'KK: Agama wajib dipilih.' });
    if (!kk.Alamat) errs.push({ tab: 'kk', msg: 'KK: Alamat wajib diisi.' });
    if (!kk.RT || !kk.RW) errs.push({ tab: 'kk', msg: 'KK: RT dan RW wajib dipilih.' });
    if (!kk.Kecamatan || !kk.Kelurahan) errs.push({ tab: 'kk', msg: 'KK: Kecamatan dan Kelurahan wajib diisi.' });
    if (kk._hasWali) {
      if (!kk.Nama_Wali || !kk.NIK_Wali) errs.push({ tab: 'kk', msg: 'KK (Wali): Nama Wali dan NIK Wali wajib diisi.' });
    } else {
      if (!kk.Nama_Ayah || !kk.Nama_Ibu) errs.push({ tab: 'kk', msg: 'KK: Nama Ayah & Ibu wajib diisi (atau centang Diasuh Wali).' });
    }
  }
  if (dapodik) {
    if (!dapodik.NIK) errs.push({ tab: 'dapodik', msg: 'Dapodik: NIK Anak wajib diisi.' });
    if (!dapodik.Jenis_Kelamin) errs.push({ tab: 'dapodik', msg: 'Dapodik: Jenis Kelamin wajib dipilih.' });
    if (!dapodik.Tempat_Lahir) errs.push({ tab: 'dapodik', msg: 'Dapodik: Tempat Lahir wajib diisi.' });
    if (!dapodik.Tanggal_Lahir) errs.push({ tab: 'dapodik', msg: 'Dapodik: Tanggal Lahir wajib dipilih lengkap.' });
    if (!dapodik.Agama) errs.push({ tab: 'dapodik', msg: 'Dapodik: Agama wajib dipilih.' });
    if (!dapodik.Alamat) errs.push({ tab: 'dapodik', msg: 'Dapodik: Alamat wajib diisi.' });
    if (!dapodik.RT || !dapodik.RW) errs.push({ tab: 'dapodik', msg: 'Dapodik: RT dan RW wajib dipilih.' });
    if (!dapodik.Kecamatan || !dapodik.Kelurahan) errs.push({ tab: 'dapodik', msg: 'Dapodik: Kecamatan dan Kelurahan wajib diisi.' });
    if (dapodik._hasWali) {
      if (!dapodik.Nama_Wali || !dapodik.NIK_Wali) errs.push({ tab: 'dapodik', msg: 'Dapodik (Wali): Nama Wali dan NIK Wali wajib diisi.' });
    } else {
      if (!dapodik.Nama_Ayah || !dapodik.Nama_Ibu) errs.push({ tab: 'dapodik', msg: 'Dapodik: Nama Ayah & Ibu wajib diisi (atau centang Diasuh Wali).' });
    }
  }
  if (nisn) {
    if (!nisn.NISN) errs.push({ tab: 'nisn', msg: 'Data NISN: Nomor NISN wajib diisi.' });
    if (!nisn.Nama_Lengkap) errs.push({ tab: 'nisn', msg: 'Data NISN: Nama Lengkap wajib diisi.' });
    if (!nisn.Tempat_Lahir) errs.push({ tab: 'nisn', msg: 'Data NISN: Tempat Lahir wajib diisi.' });
    if (!nisn.Tanggal_Lahir) errs.push({ tab: 'nisn', msg: 'Data NISN: Tanggal Lahir wajib dipilih lengkap.' });
    if (!nisn.Jenis_Kelamin) errs.push({ tab: 'nisn', msg: 'Data NISN: Jenis Kelamin wajib dipilih.' });
  }
  if (bioRapor) {
    if (!bioRapor.NISN) errs.push({ tab: 'bio', msg: 'Bio Rapor: Nomor NISN wajib diisi.' });
    if (!bioRapor.Nama_Lengkap) errs.push({ tab: 'bio', msg: 'Bio Rapor: Nama Lengkap wajib diisi.' });
    if (!bioRapor.Tempat_Lahir) errs.push({ tab: 'bio', msg: 'Bio Rapor: Tempat Lahir wajib diisi.' });
    if (!bioRapor.Tanggal_Lahir) errs.push({ tab: 'bio', msg: 'Bio Rapor: Tanggal Lahir wajib dipilih lengkap.' });
    if (!bioRapor.Jenis_Kelamin) errs.push({ tab: 'bio', msg: 'Bio Rapor: Jenis Kelamin wajib dipilih.' });
    if (!bioRapor.Alamat) errs.push({ tab: 'bio', msg: 'Bio Rapor: Alamat Lengkap wajib diisi.' });
  }

  if (errs.length > 0) {
    switchFormTab(errs[0].tab);
    return showToast(errs[0].msg, 'error');
  }

  var anyWali = !!((kk && kk._hasWali) || (dapodik && dapodik._hasWali));
  var modeBandingWali = anyWali ? (getRadioVal('form_mode_wali') || 'NORMAL') : 'NORMAL';
  if (kk) delete kk._hasWali;
  if (dapodik) delete dapodik._hasWali;

  APP_STATE.pendingSavePayload = {
    idMurid: getVal('edit-student-id') || null,
    angkatan: APP_STATE.selectedAngkatan,
    kelas: APP_STATE.selectedKelas,
    akte: akte,
    kk: kk,
    dapodik: dapodik,
    nisn: nisn,
    bioRapor: bioRapor,
    customDocs: customDocsPayload,
    skipAkte: skipAkte,
    alasanSkipAkte: alasanSkipAkte,
    skipKK: skipKK,
    alasanSkipKK: alasanSkipKK,
    skipDapodik: skipDap,
    alasanSkipDapodik: alasanSkipDap,
    skipNISN: skipNisn,
    alasanSkipNISN: alasanSkipNisn,
    skipBioRapor: skipBio,
    alasanSkipBioRapor: alasanSkipBio,
    skipCustom: skipCustomPayload,
    modeBandingWali: modeBandingWali
  };

  var html = '';
  if (anyWali) {
    html += '<div class="alert alert-info"><strong>⚖️ Aturan Perbandingan Wali:</strong> ' +
      (modeBandingWali === 'WALI' ? '<strong>Mode Perbandingan Wali</strong>' : '<strong>Aturan Biasa</strong>') + '</div>';
  }

  html += buildPreviewDocCard('1. Akte Kelahiran', akte, alasanSkipAkte, [
    ['Nama Lengkap', 'Nama_Lengkap'], ['Jenis Kelamin', 'Jenis_Kelamin'],
    ['Tempat Lahir', 'Tempat_Lahir'], ['Tanggal Lahir', 'Tanggal_Lahir'],
    ['Nama Ayah', 'Nama_Ayah'], ['Nama Ibu', 'Nama_Ibu'], ['Catatan Khusus', 'Catatan_Akte']
  ]);
  html += buildPreviewDocCard('2. Kartu Keluarga (KK)', kk, alasanSkipKK, [
    ['Nama Lengkap', 'Nama_Lengkap'], ['NIK Anak', 'NIK'], ['Jenis Kelamin', 'Jenis_Kelamin'],
    ['Tempat Lahir', 'Tempat_Lahir'], ['Tanggal Lahir', 'Tanggal_Lahir'], ['Agama', 'Agama'],
    ['Alamat', 'Alamat'], ['RT', 'RT'], ['RW', 'RW'], ['Kecamatan', 'Kecamatan'], ['Kelurahan', 'Kelurahan'],
    ['Nama Ayah', 'Nama_Ayah'], ['Pekerjaan Ayah', 'Pekerjaan_Ayah'], ['NIK Ayah', 'NIK_Ayah'],
    ['Nama Ibu', 'Nama_Ibu'], ['Pekerjaan Ibu', 'Pekerjaan_Ibu'], ['NIK Ibu', 'NIK_Ibu'],
    ['Nama Wali', 'Nama_Wali'], ['Pekerjaan Wali', 'Pekerjaan_Wali'], ['NIK Wali', 'NIK_Wali']
  ]);
  html += buildPreviewDocCard('3. Dapodik', dapodik, alasanSkipDap, [
    ['Nama Lengkap', 'Nama_Lengkap'], ['NIPD', 'NIPD'], ['NISN', 'NISN'], ['NIK Anak', 'NIK'],
    ['Jenis Kelamin', 'Jenis_Kelamin'], ['Tempat Lahir', 'Tempat_Lahir'], ['Tanggal Lahir', 'Tanggal_Lahir'], ['Agama', 'Agama'],
    ['Alamat', 'Alamat'], ['RT', 'RT'], ['RW', 'RW'], ['Kecamatan', 'Kecamatan'], ['Kelurahan', 'Kelurahan'],
    ['Nama Ayah', 'Nama_Ayah'], ['Pekerjaan Ayah', 'Pekerjaan_Ayah'], ['NIK Ayah', 'NIK_Ayah'],
    ['Nama Ibu', 'Nama_Ibu'], ['Pekerjaan Ibu', 'Pekerjaan_Ibu'], ['NIK Ibu', 'NIK_Ibu'],
    ['Nama Wali', 'Nama_Wali'], ['Pekerjaan Wali', 'Pekerjaan_Wali'], ['NIK Wali', 'NIK_Wali']
  ]);
  html += buildPreviewDocCard('4. Data NISN', nisn, alasanSkipNisn, [
    ['NISN', 'NISN'], ['Nama Lengkap', 'Nama_Lengkap'],
    ['Tempat Lahir', 'Tempat_Lahir'], ['Tanggal Lahir', 'Tanggal_Lahir'], ['Jenis Kelamin', 'Jenis_Kelamin']
  ]);
  html += buildPreviewDocCard('5. Bio Rapor', bioRapor, alasanSkipBio, [
    ['NISN', 'NISN'], ['Nama Lengkap', 'Nama_Lengkap'],
    ['Tempat Lahir', 'Tempat_Lahir'], ['Tanggal Lahir', 'Tanggal_Lahir'],
    ['Jenis Kelamin', 'Jenis_Kelamin'], ['Alamat Lengkap', 'Alamat']
  ]);

  customList.forEach(function(cd, idx) {
    var pairs = (cd.fields || []).map(function(fk) { return [getFieldLabelClient(fk), fk]; });
    var cData = customDocsPayload[cd.id] || null;
    var cSkipReason = (skipCustomPayload[cd.id] && skipCustomPayload[cd.id].reason) || '';
    html += buildPreviewDocCard((6 + idx) + '. ' + cd.name, cData, cSkipReason, pairs);
  });

  document.getElementById('confirm-preview-content').innerHTML = html;
  openModal('modal-confirm-preview');
}

function buildPreviewDocCard(title, obj, skipReason, fields) {
  if (!obj) {
    return '<div class="preview-doc-card">' +
      '<div class="preview-doc-header"><span>' + escapeHtml(title) + '</span><span class="badge badge-note">Dilewati Sementara</span></div>' +
      '<div style="padding:10px 14px;color:#854D0E;background:#FEFCE8;font-size:12.5px;">' +
        '<strong>Alasan:</strong> ' + escapeHtml(skipReason || 'Belum diisi') + '</div>' +
    '</div>';
  }
  var grid = '<div class="preview-kv-grid">';
  fields.forEach(function(pair) {
    var val = obj[pair[1]];
    if ((pair[1].indexOf('Wali') !== -1 || pair[1] === 'Catatan_Akte') && !val) return;
    grid += '<div class="preview-kv-item">' +
      '<div class="preview-kv-label">' + escapeHtml(pair[0]) + '</div>' +
      '<div class="preview-kv-value">' + escapeHtml(val || '-') + '</div>' +
    '</div>';
  });
  grid += '</div>';
  return '<div class="preview-doc-card">' +
    '<div class="preview-doc-header"><span>' + escapeHtml(title) + '</span><span class="badge badge-valid">Siap Disimpan</span></div>' +
    grid +
  '</div>';
}

function submitConfirmedStudentData() {
  if (!APP_STATE.pendingSavePayload) return;

  closeModal('modal-confirm-preview');
  var reqId = beginRequest();
  showLoader('Menyimpan & Menyinkronkan...', 'Menulis perubahan ke Spreadsheet (mode simpan cepat).');

  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);
      if (!res || !res.success) return showToast((res && res.message) ? res.message : 'Gagal menyimpan data.', 'error');

      APP_STATE.pendingSavePayload = null;
      closeModal('modal-student-form');
      upsertStudentInMemory(res.rekap, res.detail, res.serverTime);
      showToast(res.message, 'success');
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Gagal menyimpan ke server: ' + err.message, 'error');
    })
    .saveStudentData(APP_STATE.sessionToken, APP_STATE.pendingSavePayload);
}

// ==================== 4. LIHAT DETAIL (INSTAN), VISUAL DIFF DINAMIS & KUNCI ====================

function openStudentDetailModal(idMurid) {
  var cached = APP_STATE.detailsCache[idMurid];
  if (cached && cached.rekap) {
    APP_STATE.currentDetail = {
      rekap: cached.rekap,
      akte: cached.akte,
      kk: cached.kk,
      dapodik: cached.dapodik,
      nisn: cached.nisn,
      bioRapor: cached.bioRapor,
      customDocs: cached.customDocs || {},
      classConfig: APP_STATE.classConfig,
      logs: null
    };
    renderStudentDetailModal(APP_STATE.currentDetail);
    switchDetailTab('diff');
    openModal('modal-student-detail');
    return;
  }

  var reqId = beginRequest();
  showLoader('Membuka Detail Murid...', 'Mengambil data berkas & riwayat perbaikan.');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);
      if (!res || !res.success) return showToast((res && res.message) ? res.message : 'Gagal memuat detail.', 'error');

      APP_STATE.detailsCache[idMurid] = res;
      APP_STATE.currentDetail = res;
      renderStudentDetailModal(res);
      switchDetailTab('diff');
      openModal('modal-student-detail');
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Error: ' + err.message, 'error');
    })
    .getStudentDetail(APP_STATE.sessionToken, idMurid);
}

function renderStudentDetailModal(res) {
  var r = res.rekap;
  var classCfg = res.classConfig || APP_STATE.classConfig;
  var cats = (classCfg && classCfg.categories) || [];
  var customDocs = (classCfg && classCfg.customDocs) || [];
  var locked = isStudentLocked(r);
  var allValid = isStudentAllValidClient(r, classCfg);
  var hasMismatch = studentHasAnyMismatch(r, classCfg);

  document.getElementById('detail-student-name').textContent = (r.Nama_Tampil || 'Detail Murid') + (locked ? ' 🔒' : '');
  document.getElementById('detail-student-meta').textContent =
    'Angkatan ' + r.Angkatan + ' • Kelas ' + r.Kelas +
    (locked ? (' • Terkunci sejak ' + (r.Terkunci_At || '-')) : '') +
    (r.Mode_Banding_Wali === 'WALI' ? ' • Mode Wali' : '') +
    ' • Pembaruan: ' + (r.Updated_At || '-');

  var lockBtn = document.getElementById('btn-detail-lock');
  if (locked) {
    lockBtn.textContent = '🔓 Buka Kunci Data';
    lockBtn.classList.remove('hidden');
  } else if (allValid) {
    lockBtn.textContent = '🔒 Kunci Data Valid';
    lockBtn.classList.remove('hidden');
  } else {
    lockBtn.classList.add('hidden');
  }
  document.getElementById('btn-detail-repair').classList.toggle('hidden', locked || !hasMismatch);
  document.getElementById('btn-detail-edit').classList.toggle('hidden', locked);

  var stripHtml = '';
  cats.forEach(function(cat) {
    var stObj = getStudentCatStatusObj(r, cat);
    stripHtml += '<div class="status-strip-card">' +
      '<div class="preview-kv-label">' + escapeHtml(cat.icon || '📑') + ' ' + escapeHtml(cat.name) + '</div>' +
      '<div class="mt-6">' + renderStatusBadge(stObj.status, false) + '</div>' +
      '<div class="status-subnote">' + escapeHtml(stObj.keterangan || '-') + '</div>' +
    '</div>';
  });
  document.getElementById('detail-status-strip').innerHTML = stripHtml;

  var cTabsEl = document.getElementById('detail-custom-tabs');
  var cPanesEl = document.getElementById('detail-custom-panes');
  var cTabsHtml = '', cPanesHtml = '';
  customDocs.forEach(function(cd) {
    var dtab = 'cdoc_' + cd.id;
    cTabsHtml += '<button type="button" class="doc-tab" data-dtab="' + escapeHtml(dtab) + '" onclick="switchDetailTab(\'' + escapeJsStr(dtab) + '\')">📁 ' + escapeHtml(cd.shortName || cd.name) + '</button>';
    cPanesHtml += '<div id="detail-tab-' + escapeHtml(dtab) + '" class="detail-pane hidden"></div>';
  });
  cTabsEl.innerHTML = cTabsHtml;
  cPanesEl.innerHTML = cPanesHtml;

  renderDetailVisualDiff(res);
  renderDetailSingleDoc('detail-tab-akte', res.akte, 'Akte Kelahiran', r.Alasan_Skip_Akte, [
    ['Nama Lengkap', 'Nama_Lengkap'], ['Jenis Kelamin', 'Jenis_Kelamin'],
    ['Tempat Lahir', 'Tempat_Lahir'], ['Tanggal Lahir', 'Tanggal_Lahir'],
    ['Nama Ayah', 'Nama_Ayah'], ['Nama Ibu', 'Nama_Ibu'], ['Catatan Khusus', 'Catatan_Akte']
  ]);
  renderDetailSingleDoc('detail-tab-kk', res.kk, 'Kartu Keluarga (KK)', r.Alasan_Skip_KK, [
    ['Nama Lengkap', 'Nama_Lengkap'], ['NIK Anak', 'NIK'], ['Jenis Kelamin', 'Jenis_Kelamin'],
    ['Tempat Lahir', 'Tempat_Lahir'], ['Tanggal Lahir', 'Tanggal_Lahir'], ['Agama', 'Agama'],
    ['Alamat', 'Alamat'], ['RT', 'RT'], ['RW', 'RW'], ['Kecamatan', 'Kecamatan'], ['Kelurahan', 'Kelurahan'],
    ['Nama Ayah', 'Nama_Ayah'], ['Pekerjaan Ayah', 'Pekerjaan_Ayah'], ['NIK Ayah', 'NIK_Ayah'],
    ['Nama Ibu', 'Nama_Ibu'], ['Pekerjaan Ibu', 'Pekerjaan_Ibu'], ['NIK Ibu', 'NIK_Ibu'],
    ['Nama Wali', 'Nama_Wali'], ['Pekerjaan Wali', 'Pekerjaan_Wali'], ['NIK Wali', 'NIK_Wali']
  ]);
  renderDetailSingleDoc('detail-tab-dapodik', res.dapodik, 'Dapodik', r.Alasan_Skip_Dapodik, [
    ['Nama Lengkap', 'Nama_Lengkap'], ['NIPD', 'NIPD'], ['NISN', 'NISN'], ['NIK Anak', 'NIK'],
    ['Jenis Kelamin', 'Jenis_Kelamin'], ['Tempat Lahir', 'Tempat_Lahir'], ['Tanggal Lahir', 'Tanggal_Lahir'], ['Agama', 'Agama'],
    ['Alamat', 'Alamat'], ['RT', 'RT'], ['RW', 'RW'], ['Kecamatan', 'Kecamatan'], ['Kelurahan', 'Kelurahan'],
    ['Nama Ayah', 'Nama_Ayah'], ['Pekerjaan Ayah', 'Pekerjaan_Ayah'], ['NIK Ayah', 'NIK_Ayah'],
    ['Nama Ibu', 'Nama_Ibu'], ['Pekerjaan Ibu', 'Pekerjaan_Ibu'], ['NIK Ibu', 'NIK_Ibu'],
    ['Nama Wali', 'Nama_Wali'], ['Pekerjaan Wali', 'Pekerjaan_Wali'], ['NIK Wali', 'NIK_Wali']
  ]);
  renderDetailSingleDoc('detail-tab-nisn', res.nisn, 'Data NISN', r.Alasan_Skip_NISN, [
    ['NISN', 'NISN'], ['Nama Lengkap', 'Nama_Lengkap'],
    ['Tempat Lahir', 'Tempat_Lahir'], ['Tanggal Lahir', 'Tanggal_Lahir'], ['Jenis Kelamin', 'Jenis_Kelamin']
  ]);
  renderDetailSingleDoc('detail-tab-bio', res.bioRapor, 'Bio Rapor', r.Alasan_Skip_Bio_Rapor, [
    ['NISN', 'NISN'], ['Nama Lengkap', 'Nama_Lengkap'],
    ['Tempat Lahir', 'Tempat_Lahir'], ['Tanggal Lahir', 'Tanggal_Lahir'],
    ['Jenis Kelamin', 'Jenis_Kelamin'], ['Alamat Lengkap', 'Alamat']
  ]);

  var customDocsData = res.customDocs || {};
  customDocs.forEach(function(cd) {
    var pairs = (cd.fields || []).map(function(fk) { return [getFieldLabelClient(fk), fk]; });
    renderDetailSingleDoc('detail-tab-cdoc_' + cd.id, customDocsData[cd.id] || null, cd.name, getStudentSkipReasonClient(r, cd.id), pairs);
  });

  if (Array.isArray(res.logs)) {
    renderDetailAuditLogs(res.logs);
  } else {
    document.getElementById('detail-tab-logs').innerHTML = '<div class="alert alert-info">Klik tab ini untuk memuat riwayat perbaikan dari server.</div>';
  }
}

function normClientForKey(fieldKey, v) {
  var s = String(v || '').replace(/[\u2018\u2019\u201A\u201B\u2032\u0060\u00B4]/g, "'").replace(/\s+/g, ' ').trim();
  if (fieldKey === 'Agama') return normalizeAgamaClient(s);
  if (fieldKey === 'Jenis_Kelamin') return normalizeGenderClient(s);
  if (CLIENT_NUMERIC_FIELDS.indexOf(fieldKey) !== -1) return s.replace(/[^0-9]/g, '');
  if (CLIENT_UPPERCASE_FIELDS.indexOf(fieldKey) !== -1) return s.toUpperCase();
  return s;
}

function getDocObjFromDetail(res, docId) {
  if (docId === 'AKTE') return res.akte;
  if (docId === 'KK') return res.kk;
  if (docId === 'DAPODIK') return res.dapodik;
  if (docId === 'NISN') return res.nisn;
  if (docId === 'BIO_RAPOR') return res.bioRapor;
  return (res.customDocs && res.customDocs[docId]) || null;
}

function renderDetailVisualDiff(res) {
  var r = res.rekap;
  var classCfg = res.classConfig || APP_STATE.classConfig;
  var cats = (classCfg && classCfg.categories) || [];
  var allDocs = getAllDocsForClassClient(classCfg);

  var locked = isStudentLocked(r);
  var tolAlamat = (r.Toleransi_Alamat === 'TRUE');
  var modeWali = (r.Mode_Banding_Wali === 'WALI');
  var k = res.kk || {}, d = res.dapodik || {};
  var hasWaliData = !!((res.kk && (k.Nama_Wali || k.NIK_Wali)) || (res.dapodik && (d.Nama_Wali || d.NIK_Wali)));
  var ortuEmpty = !!((res.kk && (!k.Nama_Ayah || !k.Nama_Ibu)) || (res.dapodik && (!d.Nama_Ayah || !d.Nama_Ibu)));

  var fieldKeySet = {};
  cats.forEach(function(cat) {
    (cat.fields || []).forEach(function(fk) { fieldKeySet[fk] = true; });
  });
  var rowFields = FIELD_CATALOG_CLIENT.filter(function(f) {
    if (f.key === 'Nama_Wali' || f.key === 'NIK_Wali') return modeWali || hasWaliData || fieldKeySet[f.key];
    return !!fieldKeySet[f.key];
  });

  var anyAlamatDiff = false;
  var safeId = escapeJsStr(r.ID_Murid);

  var html = locked
    ? '<div class="alert alert-warning">🔒 <strong>Data Murid Terkunci:</strong> Seluruh kategori sudah valid dan dikunci. Klik <strong>🔓 Buka Kunci Data</strong> di bawah jika Anda ingin mengubah pengaturan atau mengedit data.</div>'
    : '';

  html += '<div class="table-responsive"><table class="diff-table"><thead><tr><th>Kolom Data</th>';
  allDocs.forEach(function(doc) {
    html += '<th>' + escapeHtml(doc.shortName || doc.name) + '</th>';
  });
  html += '<th>Hasil Cek (Sesuai Kategori Aktif Kelas)</th></tr></thead><tbody>';

  rowFields.forEach(function(fItem) {
    var fk = fItem.key;
    var rowClass = 'diff-row-match';
    var notes = [];
    var checkedAny = false;

    cats.forEach(function(cat) {
      if ((cat.fields || []).indexOf(fk) === -1) return;
      if (cat.id === 'dapodik_kk') {
        if (modeWali && (fk === 'Nama_Ayah' || fk === 'NIK_Ayah' || fk === 'Nama_Ibu' || fk === 'NIK_Ibu')) return;
        if (!modeWali && (fk === 'Nama_Wali' || fk === 'NIK_Wali')) return;
      }

      var partDocs = (cat.docs || []).filter(function(did) {
        var m = getDocMetaClient(did, classCfg);
        return m && m.fields.indexOf(fk) !== -1 && !!getDocObjFromDetail(res, did);
      });
      if (partDocs.length < 2) return;
      checkedAny = true;

      if (cat.id === 'akte_kk' && partDocs.indexOf('AKTE') !== -1 && partDocs.indexOf('KK') !== -1) {
        var va = normClientForKey(fk, (res.akte || {})[fk]);
        var vk = normClientForKey(fk, (res.kk || {})[fk]);
        var isParent = (fk === 'Nama_Ayah' || fk === 'Nama_Ibu');
        if (modeWali && isParent && (vk === '' || vk === '-')) {
          if (va !== vk) {
            if (rowClass !== 'diff-row-mismatch') rowClass = 'diff-row-note';
            notes.push('Akte & KK: Diasuh Wali');
          }
        } else if (va === '-' && vk && vk !== '-') {
          if (rowClass !== 'diff-row-mismatch') rowClass = 'diff-row-note';
          notes.push('Akte tanda "-" (Catatan)');
        } else if (va !== vk) {
          rowClass = 'diff-row-mismatch';
          notes.push(cat.name + ': Beda');
        }
        return;
      }

      var vals = partDocs.map(function(did) {
        return normClientForKey(fk, (getDocObjFromDetail(res, did) || {})[fk]);
      });
      var first = vals[0];
      var equal = vals.every(function(v) { return v === first; });
      if (fk === 'NISN' && equal && !first) equal = false;

      if (!equal) {
        if (fk === 'Alamat') {
          anyAlamatDiff = true;
          if (tolAlamat) {
            if (rowClass !== 'diff-row-mismatch') rowClass = 'diff-row-note';
            notes.push(cat.name + ': Alamat beda (Toleransi)');
          } else {
            rowClass = 'diff-row-mismatch';
            notes.push(cat.name + ': Beda');
          }
        } else {
          rowClass = 'diff-row-mismatch';
          notes.push(cat.name + ': Beda');
        }
      }
    });

    var cekText = notes.length > 0 ? notes.join(' • ') : (checkedAny ? '✓ Cocok' : 'Menunggu berkas');
    html += '<tr class="' + rowClass + '"><td>' + escapeHtml(fItem.label) + '</td>';
    allDocs.forEach(function(doc) {
      var hasFieldInDoc = doc.fields && doc.fields.indexOf(fk) !== -1;
      var docObj = getDocObjFromDetail(res, doc.id);
      var cellVal = !hasFieldInDoc ? '—' : (!docObj ? '(Belum ada)' : (normClientForKey(fk, docObj[fk]) || '(Kosong)'));
      html += '<td>' + escapeHtml(cellVal) + '</td>';
    });
    html += '<td><strong>' + escapeHtml(cekText) + '</strong></td></tr>';
  });

  html += '</tbody></table></div>';

  if (hasWaliData || ortuEmpty || modeWali) {
    html += '<div class="wali-mode-box">' +
      '<div class="wali-mode-header">⚖️ Pengaturan Aturan Perbandingan (Kasus Diasuh Wali Murid)</div>' +
      '<div class="btn-group wrap">' +
        '<button type="button" class="btn btn-sm ' + (!modeWali ? 'btn-primary' : 'btn-outline') + '" ' + (locked ? 'disabled' : '') + ' onclick="handleToggleWaliMode(\'' + safeId + '\', \'NORMAL\')">Aturan Biasa (Ayah &amp; Ibu)</button>' +
        '<button type="button" class="btn btn-sm ' + (modeWali ? 'btn-primary' : 'btn-outline') + '" ' + (locked ? 'disabled' : '') + ' onclick="handleToggleWaliMode(\'' + safeId + '\', \'WALI\')">Mode Wali (Nama &amp; NIK Wali)</button>' +
      '</div>' +
    '</div>';
  }

  if (anyAlamatDiff || tolAlamat) {
    html += '<div class="tolerance-box">' +
      '<label class="checkbox-label">' +
        '<input type="checkbox" id="cb-address-tolerance" ' + (tolAlamat ? 'checked' : '') + ' ' + (locked ? 'disabled' : '') + ' onchange="handleToggleAddressTolerance(\'' + safeId + '\', this.checked)">' +
        '<span><strong>Tandai Perbedaan Penulisan Alamat Tidak Masalah</strong> (misal <code>JL.</code> &amp; <code>JALAN</code>). Jika dicentang dan kolom lain cocok, status menjadi <strong>Kuning (Valid dengan Catatan)</strong>.</span>' +
      '</label>' +
    '</div>';
  }

  document.getElementById('detail-tab-diff').innerHTML = html;
}

function toggleLockFromDetail() {
  if (!APP_STATE.currentDetail || !APP_STATE.currentDetail.rekap) return;
  var r = APP_STATE.currentDetail.rekap;
  handleToggleStudentLock(r.ID_Murid, !isStudentLocked(r), true);
}

function handleToggleAddressTolerance(idMurid, checked) {
  var reqId = beginRequest();
  showLoader('Memperbarui Status Alamat...', 'Menyimpan toleransi alamat & mengevaluasi ulang.');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);
      if (!res || !res.success) return showToast((res && res.message) ? res.message : 'Gagal memperbarui.', 'error');

      showToast(res.message, 'success');
      APP_STATE.currentDetail.rekap = res.rekap;
      upsertStudentInMemory(res.rekap, null, null);
      renderStudentDetailModal(APP_STATE.currentDetail);
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Error: ' + err.message, 'error');
    })
    .toggleAddressTolerance(APP_STATE.sessionToken, idMurid, checked);
}

function handleToggleWaliMode(idMurid, modeVal) {
  var reqId = beginRequest();
  showLoader('Memperbarui Aturan Perbandingan...', 'Menghitung ulang status sesuai mode yang dipilih.');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);
      if (!res || !res.success) return showToast((res && res.message) ? res.message : 'Gagal memperbarui.', 'error');

      showToast(res.message, 'success');
      APP_STATE.currentDetail.rekap = res.rekap;
      upsertStudentInMemory(res.rekap, null, null);
      renderStudentDetailModal(APP_STATE.currentDetail);
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Error: ' + err.message, 'error');
    })
    .toggleWaliComparisonMode(APP_STATE.sessionToken, idMurid, modeVal);
}

function renderDetailSingleDoc(containerId, obj, docName, skipReason, fields) {
  var el = document.getElementById(containerId);
  if (!el) return;
  if (!obj) {
    var reasonHtml = skipReason ? ('<br><strong>Alasan dilewati:</strong> ' + escapeHtml(skipReason)) : '';
    el.innerHTML = '<div class="alert alert-warning">Data <strong>' + escapeHtml(docName) + '</strong> belum diinput.' + reasonHtml + '</div>';
    return;
  }
  var html = '<div class="preview-kv-grid" style="border:1px solid #E2E8F0;border-radius:12px;">';
  fields.forEach(function(pair) {
    html += '<div class="preview-kv-item">' +
      '<div class="preview-kv-label">' + escapeHtml(pair[0]) + '</div>' +
      '<div class="preview-kv-value">' + escapeHtml(obj[pair[1]] || '-') + '</div>' +
    '</div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function renderDetailAuditLogs(logs) {
  var el = document.getElementById('detail-tab-logs');
  if (!logs || logs.length === 0) {
    el.innerHTML = '<div class="alert alert-info">Belum ada riwayat perbaikan data untuk murid ini.</div>';
    return;
  }
  var html = '<div class="audit-timeline">';
  logs.forEach(function(l) {
    html += '<div class="audit-item">' +
      '<div class="audit-meta">🕒 ' + escapeHtml(l.Tanggal_Perbaikan) + ' • Perbaikan pada ' + escapeHtml(l.Dokumen_Diperbaiki) + '</div>' +
      '<div class="audit-change"><strong>' + escapeHtml(l.Field_Diperbaiki) + ':</strong> ' +
        '<span class="old-val">' + escapeHtml(l.Nilai_Lama) + '</span> → <span class="new-val">' + escapeHtml(l.Nilai_Baru) + '</span>' +
      '</div>' +
      (l.Catatan ? '<div class="hint-text">Catatan: ' + escapeHtml(l.Catatan) + '</div>' : '') +
    '</div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function switchDetailTab(tabName) {
  document.querySelectorAll('#modal-student-detail .detail-pane').forEach(function(pane) {
    pane.classList.toggle('hidden', pane.id !== ('detail-tab-' + tabName));
  });
  document.querySelectorAll('#modal-student-detail .doc-tab').forEach(function(btn) {
    btn.classList.toggle('active', btn.getAttribute('data-dtab') === tabName);
  });
  var detailBody = document.getElementById('student-detail-body');
  if (detailBody) detailBody.scrollTop = 0;

  if (tabName === 'logs' && APP_STATE.currentDetail && APP_STATE.currentDetail.logs === null) {
    var idMurid = APP_STATE.currentDetail.rekap.ID_Murid;
    document.getElementById('detail-tab-logs').innerHTML = '<div class="alert alert-info">Memuat riwayat perbaikan...</div>';
    google.script.run
      .withSuccessHandler(function(res) {
        if (!APP_STATE.currentDetail || APP_STATE.currentDetail.rekap.ID_Murid !== idMurid) return;
        if (res && res.success) {
          APP_STATE.currentDetail.logs = res.logs || [];
          renderDetailAuditLogs(APP_STATE.currentDetail.logs);
        } else {
          document.getElementById('detail-tab-logs').innerHTML = '<div class="alert alert-danger">Gagal memuat riwayat perbaikan.</div>';
        }
      })
      .withFailureHandler(function() {
        document.getElementById('detail-tab-logs').innerHTML = '<div class="alert alert-danger">Gagal memuat riwayat perbaikan.</div>';
      })
      .getStudentAuditLogs(APP_STATE.sessionToken, idMurid);
  }
}

function openEditFromDetail() {
  if (!APP_STATE.currentDetail) return;
  var id = APP_STATE.currentDetail.rekap.ID_Murid;
  closeModal('modal-student-detail');
  openStudentFormModal(id);
}

function openRepairFromDetail() {
  if (!APP_STATE.currentDetail) return;
  closeModal('modal-student-detail');
  setupRepairModal(APP_STATE.currentDetail);
}

// ==================== 5. ALUR PERBAIKAN DATA SEKALIGUS (TERMASUK BERKAS KUSTOM) ====================

var REPAIR_FIELDS_MAP = {
  AKTE: [
    { id: 'Nama_Lengkap', label: 'Nama Lengkap Anak' },
    { id: 'Jenis_Kelamin', label: 'Jenis Kelamin' },
    { id: 'Tempat_Lahir', label: 'Tempat Lahir' },
    { id: 'Tanggal_Lahir', label: 'Tanggal Lahir' },
    { id: 'Nama_Ayah', label: 'Nama Ayah' },
    { id: 'Nama_Ibu', label: 'Nama Ibu' }
  ],
  KK: [
    { id: 'Nama_Lengkap', label: 'Nama Lengkap Anak' },
    { id: 'NIK', label: 'NIK Anak' },
    { id: 'Jenis_Kelamin', label: 'Jenis Kelamin' },
    { id: 'Tempat_Lahir', label: 'Tempat Lahir' },
    { id: 'Tanggal_Lahir', label: 'Tanggal Lahir' },
    { id: 'Agama', label: 'Agama' },
    { id: 'Alamat', label: 'Alamat' },
    { id: 'RT_RW', label: 'RT / RW' },
    { id: 'WILAYAH', label: 'Kecamatan & Kelurahan' },
    { id: 'Nama_Ayah', label: 'Nama Ayah' },
    { id: 'Pekerjaan_Ayah', label: 'Pekerjaan Ayah' },
    { id: 'NIK_Ayah', label: 'NIK Ayah' },
    { id: 'Nama_Ibu', label: 'Nama Ibu' },
    { id: 'Pekerjaan_Ibu', label: 'Pekerjaan Ibu' },
    { id: 'NIK_Ibu', label: 'NIK Ibu' },
    { id: 'Nama_Wali', label: 'Nama Wali' },
    { id: 'Pekerjaan_Wali', label: 'Pekerjaan Wali' },
    { id: 'NIK_Wali', label: 'NIK Wali' }
  ],
  DAPODIK: [
    { id: 'Nama_Lengkap', label: 'Nama Lengkap Anak' },
    { id: 'NIPD', label: 'NIPD' },
    { id: 'NISN', label: 'NISN' },
    { id: 'NIK', label: 'NIK Anak' },
    { id: 'Jenis_Kelamin', label: 'Jenis Kelamin' },
    { id: 'Tempat_Lahir', label: 'Tempat Lahir' },
    { id: 'Tanggal_Lahir', label: 'Tanggal Lahir' },
    { id: 'Agama', label: 'Agama' },
    { id: 'Alamat', label: 'Alamat' },
    { id: 'RT_RW', label: 'RT / RW' },
    { id: 'WILAYAH', label: 'Kecamatan & Kelurahan' },
    { id: 'Nama_Ayah', label: 'Nama Ayah' },
    { id: 'Pekerjaan_Ayah', label: 'Pekerjaan Ayah' },
    { id: 'NIK_Ayah', label: 'NIK Ayah' },
    { id: 'Nama_Ibu', label: 'Nama Ibu' },
    { id: 'Pekerjaan_Ibu', label: 'Pekerjaan Ibu' },
    { id: 'NIK_Ibu', label: 'NIK Ibu' },
    { id: 'Nama_Wali', label: 'Nama Wali' },
    { id: 'Pekerjaan_Wali', label: 'Pekerjaan Wali' },
    { id: 'NIK_Wali', label: 'NIK Wali' }
  ],
  NISN: [
    { id: 'NISN', label: 'NISN' },
    { id: 'Nama_Lengkap', label: 'Nama Lengkap Anak' },
    { id: 'Tempat_Lahir', label: 'Tempat Lahir' },
    { id: 'Tanggal_Lahir', label: 'Tanggal Lahir' },
    { id: 'Jenis_Kelamin', label: 'Jenis Kelamin' }
  ],
  BIO_RAPOR: [
    { id: 'NISN', label: 'NISN' },
    { id: 'Nama_Lengkap', label: 'Nama Lengkap Anak' },
    { id: 'Tempat_Lahir', label: 'Tempat Lahir' },
    { id: 'Tanggal_Lahir', label: 'Tanggal Lahir' },
    { id: 'Jenis_Kelamin', label: 'Jenis Kelamin' },
    { id: 'Alamat', label: 'Alamat Lengkap' }
  ]
};

function getRepairDocObj(detail, doc) {
  return getDocObjFromDetail(detail || {}, doc);
}

function getRepairDocLabel(doc) {
  var meta = getDocMetaClient(doc, APP_STATE.classConfig);
  return meta ? meta.name : doc;
}

function openRepairModalDirect(idMurid) {
  var cached = APP_STATE.detailsCache[idMurid];
  if (cached && cached.rekap) {
    if (isStudentLocked(cached.rekap)) {
      return showToast('Data murid ini sedang terkunci (🔒). Buka kunci terlebih dahulu.', 'warning');
    }
    APP_STATE.currentDetail = cached;
    setupRepairModal(cached);
    return;
  }

  var reqId = beginRequest();
  showLoader('Memuat Data Perbaikan...', 'Menyiapkan daftar perbedaan berkas.');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);
      if (!res || !res.success) return showToast((res && res.message) ? res.message : 'Gagal memuat data.', 'error');
      if (isStudentLocked(res.rekap)) return showToast('Data murid ini sedang terkunci (🔒).', 'warning');

      APP_STATE.detailsCache[idMurid] = res;
      APP_STATE.currentDetail = res;
      setupRepairModal(res);
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Error: ' + err.message, 'error');
    })
    .getStudentDetail(APP_STATE.sessionToken, idMurid);
}

function resetRepairBuilder() {
  document.getElementById('repair-doc-select').value = '';
  document.getElementById('repair-step-fields').classList.add('hidden');
  document.getElementById('repair-field-checkboxes').innerHTML = '';
  document.getElementById('repair-rtrw-mode-wrap').classList.add('hidden');
  document.getElementById('repair-dynamic-inputs').classList.add('hidden');
  document.getElementById('repair-dynamic-inputs').innerHTML = '';
  document.getElementById('repair-note-wrap').classList.add('hidden');
  document.getElementById('repair-note').value = '';
  document.getElementById('repair-add-btn-wrap').classList.add('hidden');
}

function setupRepairModal(detail) {
  var r = detail.rekap;
  var classCfg = detail.classConfig || APP_STATE.classConfig;
  var cats = (classCfg && classCfg.categories) || [];
  var allDocs = getAllDocsForClassClient(classCfg);

  APP_STATE.repairQueue = [];
  document.getElementById('repair-student-id').value = r.ID_Murid;
  document.getElementById('repair-student-name').textContent = r.Nama_Tampil;

  var selDoc = document.getElementById('repair-doc-select');
  var docOpts = '<option value="">-- Pilih Dokumen yang Diperbaiki --</option>';
  allDocs.forEach(function(d) {
    docOpts += '<option value="' + escapeHtml(d.id) + '">' + escapeHtml(d.name) + '</option>';
  });
  selDoc.innerHTML = docOpts;

  var summaryParts = [];
  cats.forEach(function(cat) {
    var stObj = getStudentCatStatusObj(r, cat);
    if (stObj.status === 'TIDAK_SESUAI') {
      summaryParts.push('• ' + escapeHtml(cat.name) + ': ' + escapeHtml(stObj.keterangan));
    }
  });

  document.getElementById('repair-mismatch-summary').innerHTML =
    '<strong>Ketidaksesuaian Terdeteksi:</strong><br>' + (summaryParts.join('<br>') || 'Tidak ada perbedaan aktif.');

  resetRepairBuilder();
  renderRepairQueue();

  var bodyEl = document.getElementById('repair-modal-body');
  if (bodyEl) bodyEl.scrollTop = 0;
  openModal('modal-repair-data');
}

function onRepairDocChange() {
  var doc = document.getElementById('repair-doc-select').value;
  var fieldsWrap = document.getElementById('repair-step-fields');
  var box = document.getElementById('repair-field-checkboxes');

  document.getElementById('repair-rtrw-mode-wrap').classList.add('hidden');
  document.getElementById('repair-dynamic-inputs').classList.add('hidden');
  document.getElementById('repair-dynamic-inputs').innerHTML = '';
  document.getElementById('repair-note-wrap').classList.add('hidden');
  document.getElementById('repair-add-btn-wrap').classList.add('hidden');

  if (!doc) {
    fieldsWrap.classList.add('hidden');
    return;
  }

  var targetObj = getRepairDocObj(APP_STATE.currentDetail, doc);
  if (!targetObj) {
    showToast('Berkas ' + getRepairDocLabel(doc) + ' belum pernah diinput. Gunakan menu Edit untuk menginputnya.', 'warning');
    document.getElementById('repair-doc-select').value = '';
    fieldsWrap.classList.add('hidden');
    return;
  }

  var list = REPAIR_FIELDS_MAP[doc];
  if (!list) {
    var meta = getDocMetaClient(doc, APP_STATE.classConfig);
    list = ((meta && meta.fields) || []).map(function(fk) {
      return { id: fk, label: getFieldLabelClient(fk) };
    });
  }

  var html = '';
  list.forEach(function(f) {
    html += '<label class="repair-chip">' +
      '<input type="checkbox" name="repair_fields" value="' + escapeHtml(f.id) + '" onchange="renderRepairInputs()"> ' +
      '<span>' + escapeHtml(f.label) + '</span>' +
    '</label>';
  });
  box.innerHTML = html;
  fieldsWrap.classList.remove('hidden');
}

function getSelectedRepairFields() {
  var arr = [];
  document.querySelectorAll('input[name="repair_fields"]:checked').forEach(function(cb) {
    arr.push(cb.value);
  });
  return arr;
}

function renderRepairInputs() {
  var doc = document.getElementById('repair-doc-select').value;
  var selected = getSelectedRepairFields();
  var container = document.getElementById('repair-dynamic-inputs');
  var rtrwWrap = document.getElementById('repair-rtrw-mode-wrap');
  var noteWrap = document.getElementById('repair-note-wrap');
  var addBtnWrap = document.getElementById('repair-add-btn-wrap');

  rtrwWrap.classList.toggle('hidden', selected.indexOf('RT_RW') === -1);

  if (selected.length === 0) {
    container.classList.add('hidden');
    container.innerHTML = '';
    noteWrap.classList.add('hidden');
    addBtnWrap.classList.add('hidden');
    return;
  }

  var currObj = getRepairDocObj(APP_STATE.currentDetail, doc) || {};
  var rtrwMode = getRadioVal('repair_rtrw_mode') || 'BOTH';
  var html = '';

  selected.forEach(function(fid) {
    var lbl = getFieldLabelClient(fid);
    if (fid === 'Nama_Lengkap' || fid === 'Nama_Ayah' || fid === 'Nama_Ibu' || fid === 'Nama_Wali' || fid === 'Kecamatan' || fid === 'Kelurahan') {
      html += '<div class="repair-input-card">' +
        '<div class="repair-old-preview">Nilai lama (' + escapeHtml(lbl) + '): <strong>' + escapeHtml(currObj[fid] || '(Kosong)') + '</strong></div>' +
        '<div class="form-group"><label>Masukkan ' + escapeHtml(lbl) + ' Baru (HURUF KAPITAL) *</label>' +
        '<input type="text" id="rep_val_' + fid + '" class="input-uppercase" oninput="forceUppercase(this)" placeholder="Ketik nilai baru..."></div></div>';
    } else if (fid === 'Tempat_Lahir') {
      html += '<div class="repair-input-card">' +
        '<div class="repair-old-preview">Tempat Lahir lama: <strong>' + escapeHtml(currObj.Tempat_Lahir || '(Kosong)') + '</strong></div>' +
        '<div class="form-group"><label>Tempat Lahir Baru (HURUF KAPITAL) *</label>' +
        '<input type="text" id="rep_val_Tempat_Lahir" class="input-uppercase" oninput="forceUppercase(this)" placeholder="Contoh: KOTA BOGOR atau BOGOR">' +
        '<div class="field-warning">⚠️ Pastikan penulisan ada/tidaknya kata <strong>"KOTA"</strong> sesuai berkas!</div></div></div>';
    } else if (fid === 'Tanggal_Lahir') {
      html += '<div class="repair-input-card">' +
        '<div class="repair-old-preview">Tanggal Lahir lama: <strong>' + escapeHtml(currObj.Tanggal_Lahir || '(Kosong)') + '</strong></div>' +
        '<div class="form-group"><label>Pilih Tanggal Lahir Baru (DD/MM/YYYY) * <span id="rep_Tanggal_Lahir_badge" class="date-format-badge">Belum lengkap</span></label>' +
        '<input type="hidden" id="rep_Tanggal_Lahir">' +
        '<div class="date-triple-grid">' +
          '<select id="rep_tgl_day" onchange="syncTripleDate(\'rep\')">' + buildDayOptionsHtml(31, '') + '</select>' +
          '<select id="rep_tgl_month" onchange="syncTripleDate(\'rep\')">' + buildMonthOptionsHtml('') + '</select>' +
          '<select id="rep_tgl_year" onchange="syncTripleDate(\'rep\')">' + buildYearOptionsHtml('') + '</select>' +
        '</div></div></div>';
    } else if (fid === 'Jenis_Kelamin') {
      html += '<div class="repair-input-card">' +
        '<div class="repair-old-preview">Jenis Kelamin lama: <strong>' + escapeHtml(currObj.Jenis_Kelamin || '(Kosong)') + '</strong></div>' +
        '<div class="form-group"><label>Pilih Jenis Kelamin Baru *</label>' +
        '<select id="rep_val_Jenis_Kelamin"><option value="">-- Pilih --</option><option value="Laki-laki">Laki-laki</option><option value="Perempuan">Perempuan</option></select></div></div>';
    } else if (fid === 'Agama') {
      var agOpts = '<option value="">-- Pilih Agama --</option>';
      AGAMA_LIST.forEach(function(a) { agOpts += '<option value="' + escapeHtml(a) + '">' + escapeHtml(a) + '</option>'; });
      html += '<div class="repair-input-card">' +
        '<div class="repair-old-preview">Agama lama: <strong>' + escapeHtml(currObj.Agama || '(Kosong)') + '</strong></div>' +
        '<div class="form-group"><label>Pilih Agama Baru *</label><select id="rep_val_Agama">' + agOpts + '</select></div></div>';
    } else if (fid === 'RT' || fid === 'RW') {
      var optsSingle = buildRtRwOptionsHtml(fid === 'RT' ? APP_STATE.config.customRT : APP_STATE.config.customRW, fid);
      html += '<div class="repair-input-card">' +
        '<div class="repair-old-preview">' + fid + ' lama: <strong>' + escapeHtml(currObj[fid] || '(Kosong)') + '</strong></div>' +
        '<div class="form-group"><label>Pilih ' + fid + ' Baru *</label><select id="rep_val_' + fid + '">' + optsSingle + '</select></div></div>';
    } else if (CLIENT_NUMERIC_FIELDS.indexOf(fid) !== -1) {
      var expLen = fid === 'NISN' ? 10 : (fid === 'NIPD' ? 0 : 16);
      html += '<div class="repair-input-card">' +
        '<div class="repair-old-preview">' + escapeHtml(lbl) + ' lama: <strong>' + escapeHtml(currObj[fid] || '(Kosong)') + '</strong></div>' +
        '<div class="form-group"><label>Masukkan ' + escapeHtml(lbl) + ' Baru (Angka Saja) *</label>' +
        '<input type="text" id="rep_val_' + fid + '" inputmode="numeric" maxlength="20" oninput="enforceNumericOnly(this, \'rep_warn_' + fid + '\', ' + expLen + ', \'' + escapeJsStr(lbl) + '\')">' +
        '<div id="rep_warn_' + fid + '" class="soft-warning hidden"></div></div></div>';
    } else if (fid === 'Pekerjaan_Ayah' || fid === 'Pekerjaan_Ibu' || fid === 'Pekerjaan_Wali') {
      var jobList = getJobListByBaseId(fid);
      var pOpts = '<option value="">-- Pilih Pekerjaan --</option>';
      jobList.forEach(function(p) { pOpts += '<option value="' + escapeHtml(p) + '">' + escapeHtml(p) + '</option>'; });
      html += '<div class="repair-input-card">' +
        '<div class="repair-old-preview">' + escapeHtml(lbl) + ' lama: <strong>' + escapeHtml(currObj[fid] || '(Kosong)') + '</strong></div>' +
        '<div class="form-group"><label>' + escapeHtml(lbl) + ' Baru *</label>' +
        '<select id="rep_val_' + fid + '_select" onchange="toggleManualJob(\'rep_val_' + fid + '\')">' + pOpts + '</select>' +
        '<input type="text" id="rep_val_' + fid + '_manual" class="mt-6 hidden" placeholder="Ketik pekerjaan manual..." oninput="forceTitleCase(this)"></div></div>';
    } else if (fid === 'RT_RW') {
      var rtOpts = buildRtRwOptionsHtml(APP_STATE.config.customRT, 'RT');
      var rwOpts = buildRtRwOptionsHtml(APP_STATE.config.customRW, 'RW');
      html += '<div class="repair-input-card">' +
        '<div class="repair-old-preview">RT/RW lama: <strong>RT ' + escapeHtml(currObj.RT || '-') + ' / RW ' + escapeHtml(currObj.RW || '-') + '</strong></div>' +
        '<div class="form-grid-2">' +
        ((rtrwMode === 'RT' || rtrwMode === 'BOTH') ? '<div class="form-group"><label>Pilih RT Baru *</label><select id="rep_val_RT">' + rtOpts + '</select></div>' : '') +
        ((rtrwMode === 'RW' || rtrwMode === 'BOTH') ? '<div class="form-group"><label>Pilih RW Baru *</label><select id="rep_val_RW">' + rwOpts + '</select></div>' : '') +
        '</div></div>';
    } else if (fid === 'WILAYAH') {
      var kecOpts = '<option value="">-- Pilih Kecamatan Kota Bogor --</option>';
      Object.keys(KOTA_BOGOR_DATA).forEach(function(k) { kecOpts += '<option value="' + escapeHtml(k) + '">' + escapeHtml(k) + '</option>'; });
      html += '<div class="repair-input-card">' +
        '<div class="repair-old-preview">Wilayah lama: <strong>Kec. ' + escapeHtml(currObj.Kecamatan || '-') + ', Kel. ' + escapeHtml(currObj.Kelurahan || '-') + '</strong></div>' +
        '<div class="form-group"><label>Pilih Wilayah Baru *</label>' +
          '<div class="radio-inline-group">' +
            '<label class="radio-pill"><input type="radio" name="rep_Wilayah_Bogor" value="Bogor" checked onchange="toggleRegionMode(\'rep\')"> Kota Bogor</label>' +
            '<label class="radio-pill"><input type="radio" name="rep_Wilayah_Bogor" value="Luar" onchange="toggleRegionMode(\'rep\')"> Luar Kota Bogor</label>' +
          '</div></div>' +
        '<div class="form-grid-2">' +
          '<div class="form-group" id="rep_bogor_kec_wrap"><label>Kecamatan (Kota Bogor) *</label><select id="rep_Kecamatan_select" onchange="populateKelurahanBogor(\'rep\')">' + kecOpts + '</select></div>' +
          '<div class="form-group" id="rep_bogor_kel_wrap"><label>Kelurahan (Kota Bogor) *</label><select id="rep_Kelurahan_select"><option value="">-- Pilih Kelurahan --</option></select></div>' +
          '<div class="form-group hidden" id="rep_luar_kec_wrap"><label>Kecamatan (HURUF KAPITAL) *</label><input type="text" id="rep_Kecamatan_manual" class="input-uppercase" oninput="forceUppercase(this)"></div>' +
          '<div class="form-group hidden" id="rep_luar_kel_wrap"><label>Kelurahan (HURUF KAPITAL) *</label><input type="text" id="rep_Kelurahan_manual" class="input-uppercase" oninput="forceUppercase(this)"></div>' +
        '</div></div>';
    } else {
      html += '<div class="repair-input-card">' +
        '<div class="repair-old-preview">' + escapeHtml(lbl) + ' lama: <strong>' + escapeHtml(currObj[fid] || '(Kosong)') + '</strong></div>' +
        '<div class="form-group"><label>Ketik ' + escapeHtml(lbl) + ' Baru *</label>' +
        '<input type="text" id="rep_val_' + fid + '" placeholder="Masukkan nilai baru sesuai berkas..."></div></div>';
    }
  });

  container.innerHTML = html;
  container.classList.remove('hidden');
  noteWrap.classList.remove('hidden');
  addBtnWrap.classList.remove('hidden');
}

function collectCurrentRepairBuilderEntries() {
  var doc = getVal('repair-doc-select');
  var selected = getSelectedRepairFields();
  if (!doc || selected.length === 0) return { empty: true, entries: [] };

  var currObj = getRepairDocObj(APP_STATE.currentDetail, doc) || {};
  var docLabel = getRepairDocLabel(doc);
  var catatan = getVal('repair-note');
  var rtrwMode = getRadioVal('repair_rtrw_mode') || 'BOTH';
  var entries = [];

  for (var i = 0; i < selected.length; i++) {
    var fid = selected[i];
    if (fid === 'RT_RW') {
      if (rtrwMode === 'RT' || rtrwMode === 'BOTH') {
        var rtVal = getVal('rep_val_RT');
        if (!rtVal) return { error: 'Pilih angka RT baru terlebih dahulu.' };
        entries.push({ dokumen: doc, docLabel: docLabel, field: 'RT', label: 'RT', oldValue: currObj.RT || '(Kosong)', newValue: rtVal, catatan: catatan });
      }
      if (rtrwMode === 'RW' || rtrwMode === 'BOTH') {
        var rwVal = getVal('rep_val_RW');
        if (!rwVal) return { error: 'Pilih angka RW baru terlebih dahulu.' };
        entries.push({ dokumen: doc, docLabel: docLabel, field: 'RW', label: 'RW', oldValue: currObj.RW || '(Kosong)', newValue: rwVal, catatan: catatan });
      }
    } else if (fid === 'WILAYAH') {
      var mode = getRadioVal('rep_Wilayah_Bogor') || 'Bogor';
      var kec = (mode === 'Bogor' ? getVal('rep_Kecamatan_select') : getVal('rep_Kecamatan_manual')).toUpperCase();
      var kel = (mode === 'Bogor' ? getVal('rep_Kelurahan_select') : getVal('rep_Kelurahan_manual')).toUpperCase();
      if (!kec || !kel) return { error: 'Kecamatan dan Kelurahan baru wajib diisi/dipilih.' };
      var reg = resolveBogorRegionClient(kec, kel);
      entries.push({ dokumen: doc, docLabel: docLabel, field: 'Wilayah_Bogor', label: 'Wilayah', oldValue: currObj.Wilayah_Bogor || '-', newValue: reg.isBogor ? 'Bogor' : 'Luar', catatan: catatan });
      entries.push({ dokumen: doc, docLabel: docLabel, field: 'Kecamatan', label: 'Kecamatan', oldValue: currObj.Kecamatan || '(Kosong)', newValue: reg.kecamatan, catatan: catatan });
      entries.push({ dokumen: doc, docLabel: docLabel, field: 'Kelurahan', label: 'Kelurahan', oldValue: currObj.Kelurahan || '(Kosong)', newValue: reg.kelurahan, catatan: catatan });
    } else if (fid === 'Pekerjaan_Ayah' || fid === 'Pekerjaan_Ibu' || fid === 'Pekerjaan_Wali') {
      var jobVal = getJobValue('rep_val_' + fid);
      if (!jobVal) return { error: 'Pilih atau ketik ' + getFieldLabelClient(fid) + ' baru.' };
      entries.push({ dokumen: doc, docLabel: docLabel, field: fid, label: getFieldLabelClient(fid), oldValue: currObj[fid] || '(Kosong)', newValue: jobVal, catatan: catatan });
    } else if (fid === 'Tanggal_Lahir') {
      var tglVal = getVal('rep_Tanggal_Lahir');
      if (!tglVal) return { error: 'Pilih Tanggal, Bulan, dan Tahun Lahir baru secara lengkap.' };
      entries.push({ dokumen: doc, docLabel: docLabel, field: 'Tanggal_Lahir', label: 'Tanggal Lahir', oldValue: currObj.Tanggal_Lahir || '(Kosong)', newValue: tglVal, catatan: catatan });
    } else {
      var val = getVal('rep_val_' + fid);
      if (!val) return { error: 'Isian baru untuk ' + getFieldLabelClient(fid) + ' tidak boleh kosong.' };
      if (CLIENT_UPPERCASE_FIELDS.indexOf(fid) !== -1) val = val.toUpperCase();
      entries.push({ dokumen: doc, docLabel: docLabel, field: fid, label: getFieldLabelClient(fid), oldValue: currObj[fid] || '(Kosong)', newValue: val, catatan: catatan });
    }
  }

  return { empty: false, entries: entries };
}

function mergeIntoRepairQueue(newEntries) {
  newEntries.forEach(function(ent) {
    var existingIdx = -1;
    for (var i = 0; i < APP_STATE.repairQueue.length; i++) {
      if (APP_STATE.repairQueue[i].dokumen === ent.dokumen && APP_STATE.repairQueue[i].field === ent.field) {
        existingIdx = i;
        break;
      }
    }
    if (existingIdx !== -1) APP_STATE.repairQueue[existingIdx] = ent;
    else APP_STATE.repairQueue.push(ent);
  });
}

function addCurrentRepairToQueue() {
  var collected = collectCurrentRepairBuilderEntries();
  if (collected.error) return showToast(collected.error, 'warning');
  if (collected.empty || collected.entries.length === 0) {
    return showToast('Pilih dokumen dan minimal satu kolom perbaikan terlebih dahulu.', 'warning');
  }

  mergeIntoRepairQueue(collected.entries);
  resetRepairBuilder();
  renderRepairQueue();
  showToast(collected.entries.length + ' perubahan masuk ke daftar! Lanjut pilih berkas lain atau klik Simpan Semua.', 'success');
}

function removeRepairQueueItem(idx) {
  APP_STATE.repairQueue.splice(idx, 1);
  renderRepairQueue();
}

function clearRepairQueue() {
  APP_STATE.repairQueue = [];
  renderRepairQueue();
}

function renderRepairQueue() {
  var listEl = document.getElementById('repair-queue-list');
  var countEl = document.getElementById('repair-queue-count');
  var clearBtn = document.getElementById('btn-clear-repair-queue');
  var submitBtn = document.getElementById('btn-submit-all-repairs');

  var q = APP_STATE.repairQueue || [];
  countEl.textContent = q.length + ' perubahan';
  clearBtn.classList.toggle('hidden', q.length === 0);

  if (submitBtn) {
    submitBtn.textContent = q.length > 0
      ? ('✓ Simpan Semua Perubahan (' + q.length + ') & Sinkronkan')
      : '✓ Simpan Semua Perubahan & Sinkronkan';
  }

  if (q.length === 0) {
    listEl.innerHTML = '<div class="hint-text">Belum ada perubahan dalam daftar. Pilih berkas &amp; kolom di atas, lalu masukkan ke daftar atau langsung klik Simpan Semua.</div>';
    return;
  }

  var html = '';
  q.forEach(function(item, idx) {
    html += '<div class="repair-queue-item">' +
      '<div class="repair-queue-info">' +
        '<span class="repair-queue-doc-badge">' + escapeHtml(item.docLabel) + '</span>' +
        '<strong>' + escapeHtml(item.label) + ':</strong> ' +
        '<span class="old-val">' + escapeHtml(item.oldValue) + '</span> → <span class="new-val">' + escapeHtml(item.newValue) + '</span>' +
        (item.catatan ? '<div class="hint-text">Catatan: ' + escapeHtml(item.catatan) + '</div>' : '') +
      '</div>' +
      '<button type="button" class="btn btn-danger-outline btn-xs" onclick="removeRepairQueueItem(' + idx + ')">✕</button>' +
    '</div>';
  });
  listEl.innerHTML = html;
}

function submitDataRepair() {
  var idMurid = getVal('repair-student-id');
  var pendingFromBuilder = collectCurrentRepairBuilderEntries();
  if (pendingFromBuilder.error) return showToast(pendingFromBuilder.error, 'warning');
  if (!pendingFromBuilder.empty && pendingFromBuilder.entries.length > 0) {
    mergeIntoRepairQueue(pendingFromBuilder.entries);
    resetRepairBuilder();
    renderRepairQueue();
  }

  if (!APP_STATE.repairQueue || APP_STATE.repairQueue.length === 0) {
    return showToast('Belum ada perubahan yang dipilih.', 'warning');
  }

  var payload = {
    idMurid: idMurid,
    entries: APP_STATE.repairQueue.map(function(it) {
      return { dokumen: it.dokumen, field: it.field, label: it.label, newValue: it.newValue, catatan: it.catatan || '' };
    })
  };

  var reqId = beginRequest();
  showLoader('Menyimpan ' + payload.entries.length + ' Perubahan...', 'Memperbarui berkas, mencatat Audit Trail & mengevaluasi status.');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);
      if (!res || !res.success) return showToast((res && res.message) ? res.message : 'Gagal menyimpan perbaikan.', 'error');

      APP_STATE.repairQueue = [];
      closeModal('modal-repair-data');
      upsertStudentInMemory(res.rekap, res.detail, res.serverTime);
      showToast(res.message, 'success');
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Error: ' + err.message, 'error');
    })
    .applyDataRepair(APP_STATE.sessionToken, payload);
}

// ==================== 6. IMPORT TEMPLATE GOOGLE SHEETS BERTOKEN ====================

function onImportAngkatanChange() {
  var selAngk = document.getElementById('import-angkatan');
  var selKls = document.getElementById('import-default-kelas');
  if (!selAngk || !selKls) return;

  var angk = selAngk.value;
  var listKls = getKelasListForAngkatan(angk);
  var prevVal = selKls.value;
  var htmlK = '';

  if (listKls.length === 0) {
    htmlK = '<option value="6A">6A (Otomatis dibuat jika kolom Kelas kosong)</option>';
  } else {
    listKls.forEach(function(k) { htmlK += '<option value="' + escapeHtml(k) + '">' + escapeHtml(k) + '</option>'; });
  }
  selKls.innerHTML = htmlK;

  if (prevVal && listKls.indexOf(prevVal) !== -1) selKls.value = prevVal;
  else if (angk === APP_STATE.selectedAngkatan && APP_STATE.selectedKelas && listKls.indexOf(APP_STATE.selectedKelas) !== -1) {
    selKls.value = APP_STATE.selectedKelas;
  }
}

function openImportModal() {
  var angkList = APP_STATE.config.angkatanList || [];
  if (angkList.length === 0) return showToast('Tambahkan minimal satu Tahun Angkatan terlebih dahulu.', 'warning');

  var selAngk = document.getElementById('import-angkatan');
  var htmlA = '';
  angkList.forEach(function(a) { htmlA += '<option value="' + escapeHtml(a) + '">' + escapeHtml(a) + '</option>'; });
  selAngk.innerHTML = htmlA;
  if (APP_STATE.selectedAngkatan && angkList.indexOf(APP_STATE.selectedAngkatan) !== -1) {
    selAngk.value = APP_STATE.selectedAngkatan;
  }

  onImportAngkatanChange();

  document.getElementById('import-email-token').value = '';
  document.getElementById('import-token-msg').textContent = '';
  document.getElementById('import-sheet-url').value = '';
  document.getElementById('import-preview-section').classList.add('hidden');
  document.getElementById('import-result-box').classList.add('hidden');
  APP_STATE.importPreviewData = null;

  openModal('modal-import-sheets');
}

function requestTemplateToken() {
  var btn = document.getElementById('btn-req-tpl-token');
  var msgEl = document.getElementById('import-token-msg');
  btn.disabled = true;

  var reqId = beginRequest();
  showLoader('Mengirim Token Email...', 'Mengirim kode verifikasi 6 digit ke email Anda.');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      btn.disabled = false;
      if (res && res.authError) return handleAuthError(res.message);
      if (res && res.success) {
        msgEl.textContent = res.message;
        msgEl.style.color = '#166534';
        showToast(res.message, 'success');
      } else {
        msgEl.textContent = (res && res.message) ? res.message : 'Gagal mengirim token.';
        msgEl.style.color = '#991B1B';
        showToast(msgEl.textContent, 'error');
      }
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      btn.disabled = false;
      showToast('Error: ' + err.message, 'error');
    })
    .requestEmailToken('CREATE_TEMPLATE', APP_STATE.sessionToken);
}

function generateImportTemplate() {
  var angkatan = getVal('import-angkatan');
  var defaultKelas = getVal('import-default-kelas');
  var token = getVal('import-email-token');
  if (!token || token.length < 6) {
    return showToast('Kirim dan masukkan 6 digit token email terlebih dahulu.', 'warning');
  }

  var reqId = beginRequest();
  showLoader('Membuat Template Google Sheets...', 'Menyiapkan 5 tab utama + tab berkas kustom kelas (jika ada).');
  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);
      if (!res || !res.success) return showToast((res && res.message) ? res.message : 'Gagal membuat template.', 'error');

      document.getElementById('import-sheet-url').value = res.url;
      document.getElementById('import-email-token').value = '';
      showToast(res.message, 'success');
      window.open(res.url, '_blank');
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Error: ' + err.message, 'error');
    })
    .createImportTemplate(APP_STATE.sessionToken, token, angkatan, defaultKelas);
}

function readImportSpreadsheet() {
  var url = getVal('import-sheet-url');
  var angkatan = getVal('import-angkatan');
  var defaultKelas = getVal('import-default-kelas');
  if (!url) return showToast('Buat template baru atau masukkan link Google Spreadsheet terlebih dahulu.', 'warning');

  document.getElementById('import-result-box').classList.add('hidden');
  var reqId = beginRequest();
  showLoader('Membaca Tab Spreadsheet Data...', 'Memeriksa kelengkapan kolom dan format tanggal.');

  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);
      if (!res || !res.success) {
        document.getElementById('import-preview-section').classList.add('hidden');
        return showToast((res && res.message) ? res.message : 'Gagal membaca spreadsheet.', 'error');
      }

      APP_STATE.importPreviewData = res;
      renderImportPreview(res);
      showToast('Pembacaan selesai! Periksa hasil pengecekan sebelum klik Confirm.', 'info');
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Gagal membaca spreadsheet: ' + err.message, 'error');
    })
    .previewImportSpreadsheet(APP_STATE.sessionToken, url, angkatan, defaultKelas);
}

function renderImportPreview(res) {
  document.getElementById('import-preview-section').classList.remove('hidden');

  document.getElementById('import-summary-badges').innerHTML =
    '<div class="btn-group wrap">' +
      '<span class="badge badge-info">File: ' + escapeHtml(res.spreadsheetTitle) + '</span>' +
      '<span class="badge badge-valid">Total Murid: ' + res.totalRows + '</span>' +
      '<span class="badge badge-incomplete">Akte: ' + (res.counts.akte || 0) + '</span>' +
      '<span class="badge badge-incomplete">KK: ' + (res.counts.kk || 0) + '</span>' +
      '<span class="badge badge-incomplete">Dapodik: ' + (res.counts.dapodik || 0) + '</span>' +
      '<span class="badge badge-incomplete">Data NISN: ' + (res.counts.nisn || 0) + '</span>' +
      '<span class="badge badge-incomplete">Bio Rapor: ' + (res.counts.bioRapor || 0) + '</span>' +
    '</div>';

  var warnBox = document.getElementById('import-warnings-box');
  var dashOpt = document.getElementById('import-dash-option');

  if (res.warnings && res.warnings.length > 0) {
    var wHtml = '<div class="alert alert-warning"><strong>⚠️ Ditemukan ' + res.warnings.length + ' baris dengan kolom kosong atau catatan format:</strong><ul style="margin:6px 0 0 18px;">';
    res.warnings.slice(0, 8).forEach(function(w) {
      var details = [].concat(w.emptyFields || [], w.issues || []).join(', ');
      wHtml += '<li><strong>' + escapeHtml(w.nama) + '</strong>: ' + escapeHtml(details) + '</li>';
    });
    if (res.warnings.length > 8) wHtml += '<li>...dan ' + (res.warnings.length - 8) + ' baris lainnya.</li>';
    wHtml += '</ul></div>';
    warnBox.innerHTML = wHtml;
    warnBox.classList.remove('hidden');
    dashOpt.classList.remove('hidden');
    document.getElementById('import-fill-dash').checked = false;
  } else {
    warnBox.innerHTML = '<div class="alert alert-success">✅ Seluruh data terbaca rapi dan siap ditarik!</div>';
    warnBox.classList.remove('hidden');
    dashOpt.classList.add('hidden');
  }

  var tbody = document.getElementById('import-preview-tbody');
  var rowsHtml = '';
  (res.items || []).forEach(function(it) {
    var allWarn = [].concat(it.emptyFields || [], it.issues || []);
    var stBadge = allWarn.length === 0
      ? '<span class="badge badge-valid">✓ Siap</span>'
      : '<span class="badge badge-note" title="' + escapeHtml(allWarn.join('; ')) + '">⚠️ ' + allWarn.length + ' Catatan</span>';

    rowsHtml += '<tr>' +
      '<td>#' + it.rowNo + '</td>' +
      '<td><strong>' + escapeHtml(it.kelas) + '</strong></td>' +
      '<td>' + escapeHtml(it.namaTampil) + '</td>' +
      '<td>' + (it.hasAkte ? '✓' : '—') + '</td>' +
      '<td>' + (it.hasKK ? '✓' : '—') + '</td>' +
      '<td>' + (it.hasDapodik ? '✓' : '—') + '</td>' +
      '<td>' + (it.hasNISN ? '✓' : '—') + '</td>' +
      '<td>' + (it.hasBioRapor ? '✓' : '—') + '</td>' +
      '<td>' + stBadge + '</td>' +
    '</tr>';
  });
  tbody.innerHTML = rowsHtml;
}

function confirmCommitImport() {
  if (!APP_STATE.importPreviewData || !APP_STATE.importPreviewData.items) return;

  var angkatan = APP_STATE.importPreviewData.angkatan;
  var items = APP_STATE.importPreviewData.items;
  var fillDash = document.getElementById('import-fill-dash').checked;

  var reqId = beginRequest();
  showLoader(
    'Menarik & Menyinkronkan Data...',
    'Mengimpor ' + items.length + ' murid ke Database Spreadsheet (data terkunci otomatis dilewati).',
    { warnSec: 35, softTimeoutSec: 70 }
  );

  google.script.run
    .withSuccessHandler(function(res) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      if (res && res.authError) return handleAuthError(res.message);

      var resBox = document.getElementById('import-result-box');
      resBox.classList.remove('hidden');

      if (!res || !res.success) {
        resBox.innerHTML = '<div class="alert alert-danger"><strong>❌ Tarik Data Gagal:</strong> ' + escapeHtml((res && res.message) || 'Terjadi kesalahan.') + '</div>';
        return showToast((res && res.message) ? res.message : 'Import gagal.', 'error');
      }

      if (res.kelasList) APP_STATE.config.kelasList = res.kelasList;
      if (res.kelasByAngkatan) APP_STATE.config.kelasByAngkatan = res.kelasByAngkatan;
      if (res.customRT) APP_STATE.config.customRT = res.customRT;
      if (res.customRW) APP_STATE.config.customRW = res.customRW;
      populateRtRwDropdowns();
      onImportAngkatanChange();

      var failHtml = '';
      if (res.failed && res.failed.length > 0) {
        failHtml = '<div class="mt-6"><strong>Daftar Baris Gagal:</strong><ul style="margin:4px 0 0 18px;">';
        res.failed.forEach(function(f) {
          failHtml += '<li>Baris #' + f.rowNo + ' (' + escapeHtml(f.nama) + '): ' + escapeHtml(f.reason) + '</li>';
        });
        failHtml += '</ul></div>';
      }

      resBox.innerHTML = '<div class="alert ' + (failHtml ? 'alert-warning' : 'alert-success') + '">' +
        '<strong>✅ Proses Tarik Data Selesai!</strong><br>' + escapeHtml(res.message) + failHtml + '</div>';

      showToast(res.message, 'success');
      if (APP_STATE.adminStep === 'rekap') loadAdminRecap(true);
      else if (APP_STATE.adminStep === 'kelas') renderAdminKelasCards();
      else if (APP_STATE.adminStep === 'angkatan') renderAdminAngkatanCards();
    })
    .withFailureHandler(function(err) {
      if (isRequestStale(reqId)) return;
      hideLoader();
      showToast('Gagal menarik data: ' + err.message, 'error');
    })
    .commitImportData(APP_STATE.sessionToken, angkatan, items, fillDash);
}

// ==================== HELPER DOM KECIL ====================

function getVal(id) {
  var el = document.getElementById(id);
  return el ? String(el.value || '').trim() : '';
}

function setVal(id, val) {
  var el = document.getElementById(id);
  if (el) el.value = (val !== null && val !== undefined) ? String(val) : '';
}

function hideEl(id) {
  var el = document.getElementById(id);
  if (el) el.classList.add('hidden');
}

function getRadioVal(name) {
  var checked = document.querySelector('input[name="' + name + '"]:checked');
  return checked ? checked.value : '';
}

function setRadioVal(name, val) {
  var target = document.querySelector('input[name="' + name + '"][value="' + val + '"]');
  if (target) target.checked = true;
}

function clearRadioGroup(name) {
  document.querySelectorAll('input[name="' + name + '"]').forEach(function(el) {
    el.checked = false;
  });
}
