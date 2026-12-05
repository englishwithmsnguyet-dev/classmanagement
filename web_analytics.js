/**
 * ============================================================================
 * WEB ANALYTICS DASHBOARD - SỔ ĐIỂM DANH ĐIỆN TỬ (English with Miss Nguyet)
 * Lấy dữ liệu trực tiếp từ Google Apps Script v2.0 (JSON / JSONP fallback)
 * để thống kê lịch sử học web theo từng học viên & lớp trong tuần / tháng.
 * ============================================================================
 */
(function () {
  'use strict';

  const ACCESS_STATS_API_URL = 'https://script.google.com/macros/s/AKfycbyV8efK2p2EuHl24OVW3njDJfAl12OOsArvvxgXVX0du1aM1_EbmtkUrkac9d9uZLmL/exec';
  const TEACHER_API_KEY = 'PTMN_VSTEP_2026';

  const waState = {
    days: 7,
    classCode: 'ALL',
    statusFilter: 'ALL',
    searchQuery: '',
    loading: false,
    data: null,
    error: ''
  };

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function stripTones(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase()
      .trim();
  }

  function fetchStatsViaJsonp(url) {
    return new Promise((resolve, reject) => {
      const cbName = '__vstepStatsCb_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
      const script = document.createElement('script');
      let settled = false;

      const cleanup = () => {
        try { delete window[cbName]; } catch (_) { window[cbName] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
      };

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          cleanup();
          reject(new Error('Hết thời gian kết nối tới Google Sheet (timeout).'));
        }
      }, 20000);

      window[cbName] = (payload) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          cleanup();
          resolve(payload);
        }
      };

      script.onerror = () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          cleanup();
          reject(new Error('Không thể tải dữ liệu thống kê từ Google Sheet.'));
        }
      };

      script.src = url + '&callback=' + encodeURIComponent(cbName);
      document.head.appendChild(script);
    });
  }

  async function fetchAccessStats(days, classCode) {
    const query = `${ACCESS_STATS_API_URL}?action=stats&days=${encodeURIComponent(days)}&classCode=${encodeURIComponent(classCode || 'ALL')}&key=${encodeURIComponent(TEACHER_API_KEY)}&_t=${Date.now()}`;
    try {
      const res = await fetch(query, { method: 'GET', redirect: 'follow' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      return data;
    } catch (_) {
      return await fetchStatsViaJsonp(query);
    }
  }

  function showBanner(type, htmlMsg) {
    const el = document.getElementById('wa-status-banner');
    if (!el) return;
    if (!htmlMsg) {
      el.className = 'wa-banner hidden';
      el.innerHTML = '';
      return;
    }
    el.className = 'wa-banner ' + type;
    el.innerHTML = htmlMsg;
  }

  async function loadAnalyticsData() {
    waState.loading = true;
    waState.error = '';
    showBanner('info', '<i class="fa-solid fa-spinner fa-spin"></i> <span>Đang tải thống kê lịch sử học web từ Google Sheet...</span>');

    const tbody = document.getElementById('wa-students-tbody');
    if (tbody && !waState.data) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 32px; color: var(--text-secondary);">Đang tải dữ liệu...</td></tr>';
    }

    try {
      const payload = await fetchAccessStats(waState.days, 'ALL');
      if (!payload || !payload.ok) {
        throw new Error((payload && payload.error) || 'Phản hồi không hợp lệ từ Google Apps Script.');
      }

      // Kiểm tra nếu Apps Script vẫn đang ở bản v1.0 cũ (chưa có mảng students)
      if (!Array.isArray(payload.students)) {
        waState.data = null;
        showBanner('warn',
          '<i class="fa-solid fa-triangle-exclamation" style="color:#d97706;"></i> ' +
          '<span><strong>Google Apps Script đang ở bản v1.0.</strong> Cô hãy dán mã <code>GOOGLE_SHEET_ACCESS_LOGGER.gs</code> bản <strong>v2.0</strong> vào Apps Script và chọn <em>Triển khai → Quản lý các bản triển khai → Chỉnh sửa → Phiên bản mới → Triển khai</em> để kích hoạt bảng thống kê này nhé!</span>'
        );
        if (tbody) {
          tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 32px; color: var(--text-secondary);">Chưa bật API thống kê v2.0 trên Google Apps Script.</td></tr>';
        }
        return;
      }

      waState.data = payload;
      showBanner('', '');
      populateClassFilterOptions(payload.classes || []);
      renderAnalyticsDashboard();
    } catch (err) {
      waState.error = String(err && err.message ? err.message : err);
      showBanner('warn', `<i class="fa-solid fa-circle-exclamation" style="color:#dc2626;"></i> <span>Lỗi tải thống kê: ${escHtml(waState.error)}</span>`);
    } finally {
      waState.loading = false;
    }
  }

  function populateClassFilterOptions(classes) {
    const sel = document.getElementById('wa-filter-class');
    if (!sel) return;
    const prev = waState.classCode || sel.value || 'ALL';
    const opts = ['<option value="ALL">Tất cả các lớp</option>'];
    classes.forEach(c => {
      opts.push(`<option value="${escHtml(c)}">Lớp ${escHtml(c)}</option>`);
    });
    sel.innerHTML = opts.join('');
    if (prev !== 'ALL' && classes.includes(prev)) {
      sel.value = prev;
    } else {
      sel.value = 'ALL';
      waState.classCode = 'ALL';
    }
  }

  function getFilteredStudents() {
    if (!waState.data || !Array.isArray(waState.data.students)) return [];
    const q = stripTones(waState.searchQuery);
    return waState.data.students.filter(st => {
      if (waState.classCode !== 'ALL' && st.classCode !== waState.classCode) return false;
      if (waState.statusFilter !== 'ALL' && st.status !== waState.statusFilter) return false;
      if (q) {
        const hay = stripTones(st.studentName + ' ' + st.classCode + ' ' + st.websitesSummary);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function formatMinutesShort(mins) {
    const m = Math.round(Number(mins) || 0);
    if (m >= 60) {
      const h = Math.floor(m / 60);
      const r = m % 60;
      return r > 0 ? `${h}g ${r}p` : `${h}g`;
    }
    return `${m}p`;
  }

  function downloadHtmlAsExcel(filename, titleText, headers, rows, rowColors) {
    const thead = '<tr>' + headers.map(h =>
      `<th style="background:#1e3a8a;color:#ffffff;font-weight:bold;padding:8px 10px;border:1px solid #cbd5e1;text-align:left;">${escHtml(h)}</th>`
    ).join('') + '</tr>';

    const tbody = rows.map((r, idx) => {
      const bg = (rowColors && rowColors[idx]) || '#ffffff';
      return '<tr>' + r.map(cell =>
        `<td style="background:${bg};color:#0f172a;padding:7px 10px;border:1px solid #cbd5e1;vertical-align:top;mso-number-format:'\\@';">${escHtml(cell)}</td>`
      ).join('') + '</tr>';
    }).join('');

    const html = `<!DOCTYPE html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="UTF-8"><style>table{border-collapse:collapse;font-family:Arial,sans-serif;font-size:11pt;}</style></head><body><table><tr><td colspan="${headers.length}" style="font-size:14pt;font-weight:bold;padding:10px;background:#e0e7ff;color:#1e3a8a;border:1px solid #cbd5e1;">${escHtml(titleText)}</td></tr>${thead}${tbody}</table></body></html>`;

    const blob = new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 300);
  }

  function exportFilteredTableToExcel() {
    const filtered = getFilteredStudents();
    if (!filtered.length) {
      if (typeof showToast === 'function') showToast('Chưa có dữ liệu học viên để xuất Excel!');
      return;
    }
    const rangeSel = document.getElementById('wa-filter-days');
    const rangeText = rangeSel ? rangeSel.options[rangeSel.selectedIndex].text : '7 ngày qua';
    const clsTag = waState.classCode === 'ALL' ? 'TatCaLop' : waState.classCode;
    const todayTag = new Date().toISOString().slice(0, 10);
    const title = `BÁO CÁO THỐNG KÊ HỌC WEB - ${waState.classCode === 'ALL' ? 'TẤT CẢ CÁC LỚP' : 'LỚP ' + waState.classCode} (${rangeText.toUpperCase()})`;
    const headers = ['STT', 'Lớp', 'Họ và tên học viên', 'Số ngày học', 'Số buổi', 'Tổng phút', 'Thời gian học', 'Các trang web đã học', 'Nội dung & Kết quả gần nhất', 'Lần học gần nhất', 'Đánh giá'];
    const rows = [];
    const colors = [];
    filtered.forEach((st, idx) => {
      rows.push([
        idx + 1,
        st.classCode,
        st.studentName,
        st.activeDays,
        st.sessions,
        st.totalMinutes,
        st.totalTimeText,
        st.websitesSummary,
        (st.latestResult ? `[KQ: ${st.latestResult}] ` : '') + (st.latestContent || ''),
        st.latestSeen,
        st.statusLabel
      ]);
      colors.push(st.status === 'good' ? '#ecfdf5' : (st.status === 'low' ? '#fffbeb' : '#fef2f2'));
    });
    downloadHtmlAsExcel(`ThongKe_HocWeb_${clsTag}_${todayTag}.xls`, title, headers, rows, colors);
    if (typeof showToast === 'function') showToast(`Đã xuất file Excel cho ${filtered.length} học viên!`);
  }

  function escXml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function downloadMultiSheetExcelXml(filename, sheets) {
    const stylesXml = `
      <Styles>
        <Style ss:ID="Default" ss:Name="Normal"><Alignment ss:Vertical="Center" ss:WrapText="1"/><Font ss:FontName="Arial" ss:Size="10" ss:Color="#0F172A"/></Style>
        <Style ss:ID="Title"><Alignment ss:Horizontal="Left" ss:Vertical="Center"/><Font ss:FontName="Arial" ss:Size="13" ss:Bold="1" ss:Color="#1E3A8A"/><Interior ss:Color="#E0E7FF" ss:Pattern="Solid"/></Style>
        <Style ss:ID="Header"><Alignment ss:Horizontal="Left" ss:Vertical="Center" ss:WrapText="1"/><Font ss:FontName="Arial" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#1E3A8A" ss:Pattern="Solid"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/></Borders></Style>
        <Style ss:ID="RowGood"><Alignment ss:Vertical="Center" ss:WrapText="1"/><Interior ss:Color="#ECFDF5" ss:Pattern="Solid"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/></Borders></Style>
        <Style ss:ID="RowLow"><Alignment ss:Vertical="Center" ss:WrapText="1"/><Interior ss:Color="#FFFBEB" ss:Pattern="Solid"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/></Borders></Style>
        <Style ss:ID="RowNone"><Alignment ss:Vertical="Center" ss:WrapText="1"/><Interior ss:Color="#FEF2F2" ss:Pattern="Solid"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/></Borders></Style>
        <Style ss:ID="RowPlain"><Alignment ss:Vertical="Center" ss:WrapText="1"/><Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/></Borders></Style>
      </Styles>`;

    const wsXml = sheets.map(sh => {
      const safeSheetName = String(sh.name || 'Sheet').replace(/[\\/?*[\]:]/g, '_').slice(0, 31);
      const colsXml = (sh.widths || []).map(w => `<Column ss:AutoFitWidth="0" ss:Width="${w}"/>`).join('');
      const titleRow = `<Row ss:Height="28"><Cell ss:MergeAcross="${Math.max(0, sh.headers.length - 1)}" ss:StyleID="Title"><Data ss:Type="String">${escXml(sh.title)}</Data></Cell></Row>`;
      const headerRow = `<Row ss:Height="24">` + sh.headers.map(h =>
        `<Cell ss:StyleID="Header"><Data ss:Type="String">${escXml(h)}</Data></Cell>`
      ).join('') + `</Row>`;
      const dataRows = sh.rows.map((r, idx) => {
        const stId = (sh.rowStyles && sh.rowStyles[idx]) || 'RowPlain';
        return `<Row>` + r.map(val => {
          const isNum = typeof val === 'number' && !isNaN(val);
          return `<Cell ss:StyleID="${stId}"><Data ss:Type="${isNum ? 'Number' : 'String'}">${escXml(val)}</Data></Cell>`;
        }).join('') + `</Row>`;
      }).join('');

      return `<Worksheet ss:Name="${escXml(safeSheetName)}"><Table>${colsXml}${titleRow}${headerRow}${dataRows}</Table><WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel"><FreezePanes/><FrozenNoSplit/><SplitHorizontal>2</SplitHorizontal><TopRowBottomPane>2</TopRowBottomPane><ActivePane>2</ActivePane></WorksheetOptions></Worksheet>`;
    }).join('');

    const xml = `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">${stylesXml}${wsXml}</Workbook>`;
    const blob = new Blob(['\ufeff' + xml], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 300);
  }

  function exportAllClassesMultiSheetExcel() {
    if (!waState.data || !waState.data.students || !waState.data.students.length) {
      if (typeof showToast === 'function') showToast('Chưa có dữ liệu học viên để xuất Excel!');
      return;
    }
    const rangeSel = document.getElementById('wa-filter-days');
    const rangeText = rangeSel ? rangeSel.options[rangeSel.selectedIndex].text : '7 ngày qua';
    const todayTag = new Date().toISOString().slice(0, 10);
    const classes = (waState.data.classes || []).slice().sort();

    const overviewRows = [];
    const overviewStyles = [];
    const classSheets = [];

    classes.forEach(clsCode => {
      const clsStudents = waState.data.students
        .filter(st => st.classCode === clsCode)
        .sort((a, b) => (b.totalMinutes - a.totalMinutes) || a.studentName.localeCompare(b.studentName, 'vi'));
      if (!clsStudents.length) return;

      const activeCnt = clsStudents.filter(s => s.sessions > 0).length;
      const inactiveList = clsStudents.filter(s => s.sessions === 0).map(s => s.studentName);
      const totalSessions = clsStudents.reduce((acc, s) => acc + (Number(s.sessions) || 0), 0);
      const totalMins = Math.round(clsStudents.reduce((acc, s) => acc + (Number(s.totalMinutes) || 0), 0) * 10) / 10;
      const pct = Math.round((activeCnt / clsStudents.length) * 100);

      overviewRows.push([
        clsCode,
        clsStudents.length,
        activeCnt,
        inactiveList.length,
        `${pct}%`,
        totalSessions,
        formatMinutesVi(totalMins),
        inactiveList.length ? inactiveList.join(', ') : '100% đã học'
      ]);
      overviewStyles.push(pct >= 70 ? 'RowGood' : (pct >= 40 ? 'RowLow' : 'RowNone'));

      const rows = [];
      const styles = [];
      clsStudents.forEach((st, idx) => {
        rows.push([
          idx + 1,
          st.studentName,
          `${st.activeDays} ngày`,
          Number(st.sessions) || 0,
          Number(st.totalMinutes) || 0,
          st.totalTimeText,
          st.websitesSummary,
          (st.latestResult ? `[KQ: ${st.latestResult}] ` : '') + (st.latestContent || ''),
          st.latestSeen,
          st.statusLabel
        ]);
        styles.push(st.status === 'good' ? 'RowGood' : (st.status === 'low' ? 'RowLow' : 'RowNone'));
      });

      classSheets.push({
        name: `LOP ${clsCode}`,
        title: `BÁO CÁO HỌC WEB LỚP ${clsCode} — ${rangeText.toUpperCase()} (${activeCnt}/${clsStudents.length} bạn đã học)`,
        headers: ['STT', 'Họ và tên học viên', 'Số ngày học', 'Số buổi', 'Tổng phút', 'Thời gian học', 'Các trang web đã học', 'Nội dung & Kết quả gần nhất', 'Lần học gần nhất', 'Đánh giá'],
        widths: [40, 175, 80, 65, 70, 95, 250, 260, 125, 130],
        rows,
        rowStyles: styles
      });
    });

    const allSheets = [{
      name: 'TongQuan',
      title: `TỔNG QUAN TÌNH HÌNH HỌC WEB TẤT CẢ CÁC LỚP (${rangeText.toUpperCase()} — Xuất ngày ${todayTag})`,
      headers: ['Mã lớp', 'Sĩ số', 'Đã học web', 'Chưa học (0 phút)', 'Tỷ lệ học', 'Tổng lượt học', 'Tổng thời gian', 'Danh sách học viên chưa vào web'],
      widths: [75, 55, 75, 100, 75, 85, 100, 360],
      rows: overviewRows,
      rowStyles: overviewStyles
    }].concat(classSheets);

    downloadMultiSheetExcelXml(`BaoCaoTuan_TatCaLop_${todayTag}.xls`, allSheets);
    if (typeof showToast === 'function') showToast(`Đã xuất 1 file Excel gồm ${classSheets.length} sheet riêng cho từng lớp + 1 sheet Tổng Quan!`);
  }

  function renderAnalyticsDashboard() {
    if (!waState.data) return;

    const classStudents = waState.data.students.filter(st =>
      waState.classCode === 'ALL' || st.classCode === waState.classCode
    );
    const filtered = getFilteredStudents();

    const activeCount = classStudents.filter(s => s.sessions > 0).length;
    const inactiveCount = classStudents.length - activeCount;
    const totalMins = Math.round(classStudents.reduce((acc, s) => acc + (Number(s.totalMinutes) || 0), 0) * 10) / 10;
    const totalSessions = classStudents.reduce((acc, s) => acc + (Number(s.sessions) || 0), 0);

    // Tính top site trong phạm vi lớp đang lọc
    const siteTotals = {};
    classStudents.forEach(st => {
      (st.websites || []).forEach(w => {
        if (!siteTotals[w.siteName]) siteTotals[w.siteName] = { siteName: w.siteName, minutes: 0, sessions: 0, students: 0 };
        siteTotals[w.siteName].minutes += Number(w.minutes) || 0;
        siteTotals[w.siteName].sessions += Number(w.sessions) || 0;
        siteTotals[w.siteName].students += 1;
      });
    });
    const topSites = Object.values(siteTotals).sort((a, b) => b.minutes - a.minutes || b.sessions - a.sessions);

    // 1. KPI cards
    const setEl = (id, text) => { const e = document.getElementById(id); if (e) e.textContent = text; };
    setEl('wa-kpi-active', `${activeCount} / ${classStudents.length}`);
    setEl('wa-kpi-active-sub', `${totalSessions} phiên truy cập hợp lệ`);
    setEl('wa-kpi-time', formatMinutesShort(totalMins));
    setEl('wa-kpi-time-sub', `Tổng ${totalMins} phút học thực tế`);
    setEl('wa-kpi-topsite', topSites.length ? topSites[0].siteName : 'Chưa có');
    setEl('wa-kpi-topsite-sub', topSites.length ? `${topSites[0].students} học viên · ${Math.round(topSites[0].minutes)} phút` : 'Chưa có dữ liệu');
    setEl('wa-kpi-inactive', `${inactiveCount} bạn`);
    setEl('wa-kpi-inactive-sub', inactiveCount > 0 ? 'Cần nhắc ôn tập thêm' : '100% lớp đều đã vào học!');
    setEl('wa-last-updated', `Cập nhật lúc: ${waState.data.generatedAt || ''}`);

    // 2. Top sites chips
    const strip = document.getElementById('wa-sites-strip');
    if (strip) {
      if (topSites.length) {
        strip.innerHTML = '<span style="font-size:0.78rem; font-weight:700; color:var(--text-secondary); margin-right:4px;">WEB HỌC NHIỀU:</span>' +
          topSites.slice(0, 8).map(s =>
            `<span class="wa-site-chip"><i class="fa-solid fa-globe" style="color:#6366f1;"></i> ${escHtml(s.siteName)} <strong>${Math.round(s.minutes)}p</strong> (${s.students} HV)</span>`
          ).join('');
      } else {
        strip.innerHTML = '';
      }
    }

    // 3. Students Table
    const tbody = document.getElementById('wa-students-tbody');
    if (!tbody) return;
    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 32px; color: var(--text-secondary);">Không có học viên nào khớp bộ lọc.</td></tr>';
      return;
    }

    const daysLabel = waState.days > 0 ? `/${waState.days} ngày` : ' ngày';

    tbody.innerHTML = filtered.map(st => {
      const pillsHtml = (st.websites && st.websites.length)
        ? st.websites.map(w =>
            `<span class="wa-web-pill">${escHtml(w.siteName)} <span class="wa-web-pill-meta">(${w.sessions}b · ${Math.round(w.minutes)}p)</span></span>`
          ).join('')
        : '<span style="color:var(--text-secondary); font-style:italic; font-size:0.82rem;">Chưa vào trang web nào</span>';

      return `
        <tr>
          <td>
            <div class="wa-student-cell">
              <span class="wa-student-name">${escHtml(st.studentName)}</span>
              <span class="wa-class-tag">${escHtml(st.classCode)}</span>
            </div>
          </td>
          <td style="white-space:nowrap;">
            <strong>${st.activeDays}${daysLabel}</strong><br>
            <span style="font-size:0.76rem; color:var(--text-secondary);">${st.sessions} buổi</span>
          </td>
          <td style="white-space:nowrap;">
            <strong>${escHtml(st.totalTimeText)}</strong><br>
            <span style="font-size:0.76rem; color:var(--text-secondary);">${st.totalMinutes} phút</span>
          </td>
          <td><div class="wa-web-pills">${pillsHtml}</div></td>
          <td style="white-space:nowrap; font-size:0.82rem; color:var(--text-secondary);">${escHtml(st.latestSeen)}</td>
          <td><span class="wa-status-pill ${st.status}">${escHtml(st.statusLabel)}</span></td>
          <td>
            <button class="wa-detail-btn" data-student-key="${escHtml(st.studentKey)}">
              <i class="fa-solid fa-eye"></i> Chi tiết
            </button>
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('.wa-detail-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-student-key');
        const student = waState.data.students.find(s => s.studentKey === key);
        if (student) openStudentDetailModal(student);
      });
    });
  }

  function openStudentDetailModal(st) {
    const modal = document.getElementById('wa-student-detail-modal');
    if (!modal) return;

    const rangeSelect = document.getElementById('wa-filter-days');
    const rangeLabel = rangeSelect ? rangeSelect.options[rangeSelect.selectedIndex].text : '7 ngày qua';

    document.getElementById('wa-modal-title').innerHTML =
      `<i class="fa-solid fa-user-graduate" style="color:#6366f1;"></i> ${escHtml(st.studentName)} <span class="wa-class-tag" style="margin-left:6px;">Lớp ${escHtml(st.classCode)}</span>`;

    const summaryHtml = `
      <div class="wa-detail-summary-grid">
        <div class="wa-detail-stat">
          <small>Khoảng thời gian (${escHtml(rangeLabel)})</small>
          <strong>${st.sessions} buổi · ${st.activeDays} ngày có học</strong>
        </div>
        <div class="wa-detail-stat">
          <small>Tổng thời gian thực tế</small>
          <strong style="color:#4f46e5;">${escHtml(st.totalTimeText)} (${st.totalMinutes} phút)</strong>
        </div>
        <div class="wa-detail-stat">
          <small>Đánh giá chuyên cần</small>
          <strong>${escHtml(st.statusLabel)}</strong>
        </div>
      </div>
    `;

    const sitesHtml = (st.websites && st.websites.length)
      ? `<div class="wa-site-breakdown-grid">${st.websites.map(w => `
          <div class="wa-site-breakdown-card">
            <div class="sb-name"><i class="fa-solid fa-globe" style="color:#6366f1;"></i> ${escHtml(w.siteName)}</div>
            <div class="sb-meta">${w.sessions} buổi · ${escHtml(w.timeText)} (${w.minutes} phút)</div>
            <div class="sb-note">${w.latestResult ? '<strong>KQ:</strong> ' + escHtml(w.latestResult) + '<br>' : ''}${escHtml(w.latestContent || '')}</div>
          </div>
        `).join('')}</div>`
      : '<p style="color:var(--text-secondary); font-style:italic; margin-bottom:14px;">Học viên chưa vào trang web nào trong khoảng thời gian này.</p>';

    const logsHtml = (st.logs && st.logs.length)
      ? `<div class="wa-table-wrap"><table class="wa-table">
          <thead>
            <tr>
              <th>Thời gian</th>
              <th>Trang web</th>
              <th>Thời lượng</th>
              <th>Nội dung học</th>
              <th>Kết quả</th>
            </tr>
          </thead>
          <tbody>
            ${st.logs.map(l => `
              <tr>
                <td style="white-space:nowrap; font-size:0.8rem;">${escHtml(l.startTime)}</td>
                <td style="font-weight:700; font-size:0.82rem;">${escHtml(l.siteName)}</td>
                <td style="white-space:nowrap; font-size:0.82rem;">${escHtml(l.durationText)}</td>
                <td style="font-size:0.82rem; max-width:260px;">${escHtml(l.content || '—')}</td>
                <td style="font-size:0.82rem; color:#059669; font-weight:600;">${escHtml(l.result || '—')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table></div>`
      : '<p style="color:var(--text-secondary); font-style:italic;">Chưa có phiên truy cập nào.</p>';

    document.getElementById('wa-modal-body').innerHTML = `
      ${summaryHtml}
      <div class="wa-section-title"><i class="fa-solid fa-layer-group"></i> Các trang web đã học (${st.websites.length} web)</div>
      ${sitesHtml}
      <div class="wa-section-title"><i class="fa-solid fa-clock-rotate-left"></i> Nhật ký chi tiết từng buổi học</div>
      ${logsHtml}
    `;

    // Nút mở Hồ sơ Google Sheet riêng (nếu đã đồng bộ)
    const driveBtn = document.getElementById('wa-btn-open-student-sheet');
    if (driveBtn) {
      if (st.studentFileUrl) {
        driveBtn.href = st.studentFileUrl;
        driveBtn.classList.remove('hidden');
      } else {
        driveBtn.classList.add('hidden');
      }
    }

    // Nút copy nhận xét gửi Zalo/Messenger cho học viên
    const copyBtn = document.getElementById('wa-btn-copy-report');
    if (copyBtn) {
      copyBtn.onclick = () => {
        const lines = [
          `📊 BÁO CÁO TỰ HỌC WEB (${rangeLabel.toUpperCase()})`,
          `👤 Học viên: ${st.studentName} - Lớp ${st.classCode}`,
          `⏱️ Thời gian học: ${st.totalTimeText} (${st.sessions} buổi / ${st.activeDays} ngày)`,
          `🌐 Các web đã luyện:`
        ];
        if (st.websites.length) {
          st.websites.forEach(w => {
            lines.push(`   • ${w.siteName}: ${w.sessions} buổi (${w.timeText})${w.latestResult ? ' — ' + w.latestResult : ''}`);
          });
        } else {
          lines.push('   • Chưa vào luyện tập trên web trong tuần qua. Em tranh thủ ôn thêm nhé!');
        }
        lines.push('— English with Miss Nguyet ❤️');
        navigator.clipboard.writeText(lines.join('\n')).then(() => {
          if (typeof showToast === 'function') showToast('Đã sao chép báo cáo học tập của ' + st.studentName + '!');
        }).catch(() => {});
      };
    }

    const expStudentBtn = document.getElementById('wa-btn-export-student-excel');
    if (expStudentBtn) {
      expStudentBtn.onclick = () => {
        const title = `LỊCH SỬ HỌC WEB - ${st.studentName.toUpperCase()} (LỚP ${st.classCode}) - ${rangeLabel.toUpperCase()}`;
        const headers = ['STT', 'Thời gian bắt đầu', 'Cập nhật cuối', 'Trang web', 'Thời lượng', 'Số phút', 'Nội dung học', 'Kết quả', 'Thiết bị'];
        const rows = (st.logs || []).map((l, idx) => [
          idx + 1, l.startTime, l.lastSeen || '', l.siteName, l.durationText, l.durationMin, l.content || '', l.result || '', l.device || ''
        ]);
        if (!rows.length) {
          rows.push([1, '—', '—', 'Chưa vào web nào', '0 phút', 0, '—', '—', '—']);
        }
        const safeName = st.studentName.replace(/\s+/g, '_');
        downloadHtmlAsExcel(`LichSu_${st.classCode}_${safeName}.xls`, title, headers, rows);
        if (typeof showToast === 'function') showToast('Đã xuất file Excel cho ' + st.studentName + '!');
      };
    }

    modal.classList.add('active');
  }

  function showAnalyticsView(presetClassCode) {
    const emptyEl = document.getElementById('empty-state-view');
    const homeEl = document.getElementById('home-view');
    const classEl = document.getElementById('class-view');
    const waEl = document.getElementById('web-analytics-view');

    if (emptyEl) emptyEl.classList.add('hidden');
    if (homeEl) homeEl.classList.add('hidden');
    if (classEl) classEl.classList.add('hidden');
    if (waEl) waEl.classList.remove('hidden');

    // Cập nhật trạng thái active trên sidebar
    document.querySelectorAll('.sidebar .class-nav-item, .sidebar .class-item').forEach(el => el.classList.remove('active'));
    const navBtn = document.getElementById('btn-analytics-nav');
    if (navBtn) navBtn.classList.add('active');

    if (presetClassCode) {
      waState.classCode = presetClassCode;
    }

    if (!waState.data) {
      loadAnalyticsData();
    } else {
      const sel = document.getElementById('wa-filter-class');
      if (sel && presetClassCode) {
        if ([...sel.options].some(o => o.value === presetClassCode)) sel.value = presetClassCode;
      }
      renderAnalyticsDashboard();
    }
  }

  function hideAnalyticsView() {
    const waEl = document.getElementById('web-analytics-view');
    if (waEl) waEl.classList.add('hidden');
    const navBtn = document.getElementById('btn-analytics-nav');
    if (navBtn) navBtn.classList.remove('active');
  }

  function initWebAnalytics() {
    const navBtn = document.getElementById('btn-analytics-nav');
    if (navBtn) {
      navBtn.addEventListener('click', () => showAnalyticsView());
    }

    const classAnalyticsBtn = document.getElementById('btn-class-web-analytics');
    if (classAnalyticsBtn) {
      classAnalyticsBtn.addEventListener('click', () => {
        let clsName = 'ALL';
        const titleEl = document.getElementById('page-title');
        if (titleEl) {
          const m = titleEl.textContent.match(/Lớp\s+([A-Z0-9]+)/i);
          if (m) clsName = m[1].toUpperCase();
        }
        showAnalyticsView(clsName);
      });
    }

    // Tự động ẩn Analytics khi bấm Trang Chủ hoặc chọn 1 lớp trên sidebar
    const homeBtn = document.getElementById('btn-home-nav');
    if (homeBtn) homeBtn.addEventListener('click', hideAnalyticsView, true);

    const sidebarList = document.getElementById('sidebar-classes-list');
    if (sidebarList) sidebarList.addEventListener('click', hideAnalyticsView, true);

    const archiveList = document.getElementById('archived-classes-list');
    if (archiveList) archiveList.addEventListener('click', hideAnalyticsView, true);

    // Filter controls
    const daysEl = document.getElementById('wa-filter-days');
    if (daysEl) {
      daysEl.addEventListener('change', () => {
        waState.days = parseInt(daysEl.value, 10);
        if (isNaN(waState.days)) waState.days = 7;
        loadAnalyticsData();
      });
    }

    const classEl = document.getElementById('wa-filter-class');
    if (classEl) {
      classEl.addEventListener('change', () => {
        waState.classCode = classEl.value || 'ALL';
        renderAnalyticsDashboard();
      });
    }

    const statusEl = document.getElementById('wa-filter-status');
    if (statusEl) {
      statusEl.addEventListener('change', () => {
        waState.statusFilter = statusEl.value || 'ALL';
        renderAnalyticsDashboard();
      });
    }

    const searchEl = document.getElementById('wa-search-student');
    if (searchEl) {
      searchEl.addEventListener('input', () => {
        waState.searchQuery = searchEl.value || '';
        renderAnalyticsDashboard();
      });
    }

    const refreshBtn = document.getElementById('wa-btn-refresh');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => loadAnalyticsData());
    }

    const exportBtn = document.getElementById('wa-btn-export-excel');
    if (exportBtn) {
      exportBtn.addEventListener('click', exportFilteredTableToExcel);
    }

    const exportAllClassesBtn = document.getElementById('wa-btn-export-all-classes');
    if (exportAllClassesBtn) {
      exportAllClassesBtn.addEventListener('click', exportAllClassesMultiSheetExcel);
    }

    // Đóng modal chi tiết
    const modal = document.getElementById('wa-student-detail-modal');
    if (modal) {
      modal.querySelectorAll('.close-modal').forEach(b => {
        b.addEventListener('click', () => modal.classList.remove('active'));
      });
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('active');
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWebAnalytics);
  } else {
    initWebAnalytics();
  }

  window.WebAnalyticsDashboard = {
    open: showAnalyticsView,
    reload: loadAnalyticsData
  };
})();
