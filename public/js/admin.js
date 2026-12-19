$(function () {
  "use strict";

  var U = window.KipzUtils;

  var CATALOG_PRODUCTS = [
    { name: "Kartu Nama", unit: "per box (100 pcs)", price: 85000, spec: "Ivory 260gsm · 2 sisi" },
    { name: "Brosur A5", unit: "per 100 lembar", price: 185000, spec: "Art Paper 150gsm · Laminasi doff" },
    { name: "Stiker Label", unit: "per 100 pcs", price: 48000, spec: "Vinyl Chromo · Die-cut" },
    { name: "Spanduk Flexi", unit: "per m2", price: 43000, spec: "Flexi 340gsm · Mata ayam" },
    { name: "X-Banner", unit: "per set", price: 160000, spec: "Albatros + tiang stand" },
    { name: "Box Kemasan", unit: "per 100 pcs", price: 325000, spec: "Duplex 350gsm · Die-cut lipat" },
  ];

  var state = {
    user: null,
    route: "orders",
    orders: [],
    clients: [],
    vendors: [],
    cashflows: [],
    cfSummary: { income: 0, expense: 0, balance: 0 },
    orderQuery: "",
    orderDate: "",
    orderStatus: "ALL",
    clientQuery: "",
  };

  function resolveRouteFromPath(pathname) {
    var p = String(pathname || "/").replace(/\/+$/, "") || "/";
    if (p === "/client") return "client";
    if (p === "/vendor") return "vendor";
    if (p === "/pengiriman") return "pengiriman";
    if (p === "/laporan") return "laporan";
    if (p === "/katalog-produk") return "katalog";
    if (p === "/arus-kas") return "arus-kas";
    return "orders";
  }

  function routeToPath(route) {
    var map = {
      orders: "/",
      client: "/client",
      vendor: "/vendor",
      pengiriman: "/pengiriman",
      laporan: "/laporan",
      katalog: "/katalog-produk",
      "arus-kas": "/arus-kas",
    };
    return map[route] || "/";
  }

  function setPageTitle(route) {
    var titles = {
      orders: "Order Management | KipzPrinting OMS",
      client: "Daftar Client | KipzPrinting OMS",
      vendor: "Vendor Mitra | KipzPrinting OMS",
      pengiriman: "Pengiriman | KipzPrinting OMS",
      laporan: "Laporan & Ringkasan | KipzPrinting OMS",
      katalog: "Katalog Produk | KipzPrinting OMS",
      "arus-kas": "Arus Kas | KipzPrinting OMS",
    };
    document.title = titles[route] || "KipzPrinting OMS";
  }

  function closeSidebarMobile() {
    $("#sidebar").removeClass("is-open");
    $("#sidebar-backdrop").removeClass("is-open");
  }

  function checkHealth() {
    KipzApi.get("/api/health", null, { skipAuthRedirect: true }).done(function (res) {
      var $dot = $("#db-status-dot").removeClass("is-online is-error");
      if (res.database === "neon_connected") {
        $dot.addClass("is-online");
        $("#db-status-text").text("Neon PostgreSQL");
      } else if (res.database === "connection_error") {
        $dot.addClass("is-error");
        $("#db-status-text").text("DB Offline (Demo)");
      } else {
        $("#db-status-text").text("Mode Demo (Local)");
      }
      $("#db-status-pill").attr("title", res.dbMessage || "");
    });
  }

  function boot() {
    KipzApi.get("/api/auth/me")
      .done(function (res) {
        var user = res.user;
        if (user.role === "PRODUKSI") {
          window.location.href = "/produksi";
          return;
        }
        state.user = user;
        $("#top-user-name").text(user.name);
        $("#top-user-role").text(user.role);
        $("#top-user-initials").text(U.initials(user.name));

        checkHealth();
        navigate(resolveRouteFromPath(window.location.pathname), false);
      })
      .fail(function () {
        window.location.href = "/login";
      });
  }

  function navigate(route, pushHistory) {
    state.route = route;
    setPageTitle(route);
    closeSidebarMobile();

    $(".js-nav-link").removeClass("is-active");
    $('.js-nav-link[data-route="' + route + '"]').addClass("is-active");

    if (pushHistory !== false) {
      var targetPath = routeToPath(route);
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ route: route }, "", targetPath);
      }
    }

    if (route === "orders") loadAndRenderOrders();
    else if (route === "client") loadAndRenderClients();
    else if (route === "vendor") loadAndRenderVendors();
    else if (route === "pengiriman") loadAndRenderPengiriman();
    else if (route === "laporan") loadAndRenderLaporan();
    else if (route === "katalog") renderKatalog();
    else if (route === "arus-kas") loadAndRenderCashflows();
  }

  function renderLoading(message) {
    $("#app-view").html(
      '<div class="panel"><div class="state-box"><span class="spinner" aria-hidden="true"></span><p class="state-box__title">' +
        U.escapeHtml(message || "Memuat data...") +
        "</p></div></div>",
    );
  }

  function renderError(message, retryRoute) {
    $("#app-view").html(
      '<div class="panel"><div class="state-box">' +
        '<p class="state-box__title">Gagal memuat data</p>' +
        '<p class="state-box__desc">' + U.escapeHtml(message) + "</p>" +
        '<button type="button" class="btn btn--primary btn--sm js-retry-route" data-route="' +
        U.escapeHtml(retryRoute) +
        '" style="margin-top:12px;">Coba Lagi</button>' +
        "</div></div>",
    );
  }

  /* ========================================================================
     VIEW 1: ORDERS
     ======================================================================== */
  function loadAndRenderOrders() {
    renderLoading("Memuat data order...");
    KipzApi.get("/api/orders")
      .done(function (res) {
        state.orders = res.orders || [];
        renderOrdersView();
      })
      .fail(function (err) {
        renderError(err.message, "orders");
      });
  }

  function getScopedOrders() {
    var q = state.orderQuery.trim().toLowerCase();
    var day = state.orderDate;
    return $.grep(state.orders, function (o) {
      if (day && String(o.createdAt || "").slice(0, 10) !== day) return false;
      if (!q) return true;
      var hay = [o.orderNumber, o.id, o.client, o.clientCompany, o.vendor, o.product, o.specs, o.resiNumber || ""]
        .join(" ")
        .toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  function renderOrdersView() {
    var scoped = getScopedOrders();
    var counts = { PENDING: 0, PROSES_CETAK: 0, DALAM_PENGIRIMAN: 0, SELESAI: 0 };
    $.each(scoped, function (_, o) {
      var s = U.normalizeStatus(o.status);
      counts[s] = (counts[s] || 0) + 1;
    });

    var visible = $.grep(scoped, function (o) {
      if (state.orderStatus === "ALL") return true;
      return U.normalizeStatus(o.status) === state.orderStatus;
    });

    var metricDefs = [
      { key: "PENDING", label: "Pending", val: counts.PENDING, iconCls: "icon-pending" },
      { key: "PROSES_CETAK", label: "Proses Cetak", val: counts.PROSES_CETAK, iconCls: "icon-progress" },
      { key: "DALAM_PENGIRIMAN", label: "Dalam Pengiriman", val: counts.DALAM_PENGIRIMAN, iconCls: "icon-shipping" },
      { key: "SELESAI", label: "Selesai", val: counts.SELESAI, iconCls: "icon-done" },
    ];

    var metricsHtml = '<div class="metrics-grid">';
    $.each(metricDefs, function (_, m) {
      var selected = state.orderStatus === m.key ? " is-selected" : "";
      metricsHtml +=
        '<button type="button" class="metric-card js-order-metric' + selected + '" data-status="' + m.key + '">' +
        '  <div><p class="metric-label">' + m.label + '</p><p class="metric-value tabular">' + m.val + "</p></div>" +
        '  <span class="metric-icon ' + m.iconCls + '" aria-hidden="true">' +
        '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>' +
        "  </span>" +
        "</button>";
    });
    metricsHtml += "</div>";

    var tabs = [
      { key: "ALL", label: "Semua" },
      { key: "PENDING", label: "Pending" },
      { key: "PROSES_CETAK", label: "Proses Cetak" },
      { key: "DALAM_PENGIRIMAN", label: "Dalam Pengiriman" },
      { key: "SELESAI", label: "Selesai" },
    ];

    var tabsHtml = '<div class="tabs-row">';
    $.each(tabs, function (_, t) {
      var active = state.orderStatus === t.key ? " is-active" : "";
      tabsHtml +=
        '<button type="button" class="tab-btn js-order-tab' + active + '" data-status="' + t.key + '">' +
        t.label +
        "</button>";
    });
    tabsHtml += "</div>";

    var rowsHtml = "";
    if (!visible.length) {
      rowsHtml =
        '<tr><td colspan="7"><div class="state-box">' +
        '<p class="state-box__title">Tidak ada order ditemukan</p>' +
        '<p class="state-box__desc">Coba ubah filter pencarian, tanggal, atau tambahkan order baru.</p>' +
        "</div></td></tr>";
    } else {
      $.each(visible, function (_, o) {
        var s = U.normalizeStatus(o.status);
        var resiHtml = o.resiNumber
          ? '<div style="margin-top:4px;"><span class="tag mono">Resi: ' + U.escapeHtml(o.resiNumber) + "</span></div>"
          : "";

        rowsHtml +=
          "<tr>" +
          "  <td>" +
          '    <div class="cell-primary mono">' + U.escapeHtml(o.orderNumber) + "</div>" +
          '    <div class="cell-sub">' + U.escapeHtml(U.formatDateTime(o.createdAt)) + "</div>" +
          "    " + resiHtml +
          "  </td>" +
          "  <td>" +
          '    <div class="client-cell">' +
          '      <span class="avatar avatar--soft">' + U.escapeHtml(U.initials(o.client)) + "</span>" +
          "      <div>" +
          '        <div class="cell-primary">' + U.escapeHtml(o.client) + "</div>" +
          '        <div class="cell-sub">' + U.escapeHtml(o.clientCompany) + "</div>" +
          "      </div>" +
          "    </div>" +
          "  </td>" +
          '  <td><span class="tag">' + U.escapeHtml(o.vendor) + "</span></td>" +
          '  <td style="max-width:260px;">' +
          '    <div class="cell-primary">' + U.escapeHtml(o.product) + ' <span style="font-weight:500;color:var(--text-muted);">x ' + Number(o.qty).toLocaleString("id-ID") + "</span></div>" +
          '    <div class="cell-sub">' + U.escapeHtml(o.specs) + "</div>" +
          "  </td>" +
          '  <td class="text-right tabular cell-primary">' + U.escapeHtml(U.formatIDR(o.total)) + "</td>" +
          "  <td>" +
          '    <label class="sr-only" for="st-' + U.escapeHtml(o.id) + '">Status order ' + U.escapeHtml(o.orderNumber) + "</label>" +
          '    <select id="st-' + U.escapeHtml(o.id) + '" class="select js-inline-status" data-id="' + U.escapeHtml(o.id) + '" data-prev="' + s + '" style="min-height:34px;padding:4px 8px;font-size:12px;width:155px;">' +
          '      <option value="PENDING"' + (s === "PENDING" ? " selected" : "") + ">Pending</option>" +
          '      <option value="PROSES_CETAK"' + (s === "PROSES_CETAK" ? " selected" : "") + ">Proses Cetak</option>" +
          '      <option value="DALAM_PENGIRIMAN"' + (s === "DALAM_PENGIRIMAN" ? " selected" : "") + ">Dalam Pengiriman</option>" +
          '      <option value="SELESAI"' + (s === "SELESAI" ? " selected" : "") + ">Selesai</option>" +
          "    </select>" +
          "  </td>" +
          '  <td class="text-right">' +
          '    <div class="action-group">' +
          '      <button type="button" class="btn btn--outline btn--sm js-open-qr" data-id="' + U.escapeHtml(o.id) + '" title="Lihat QR File Desain">QR</button>' +
          '      <a href="/api/pdf/spk/' + encodeURIComponent(o.id) + '?download=1" target="_blank" rel="noreferrer" class="btn btn--outline btn--sm" title="Unduh SPK PDF">SPK</a>' +
          '      <a href="/api/pdf/invoice/' + encodeURIComponent(o.id) + '?download=1" target="_blank" rel="noreferrer" class="btn btn--primary btn--sm" title="Unduh Invoice PDF">INV</a>' +
          '      <button type="button" class="btn btn--danger btn--sm js-delete-order" data-id="' + U.escapeHtml(o.id) + '" data-num="' + U.escapeHtml(o.orderNumber) + '" aria-label="Hapus order ' + U.escapeHtml(o.orderNumber) + '">Hapus</button>' +
          "    </div>" +
          "  </td>" +
          "</tr>";
      });
    }

    var html =
      '<div class="page-header">' +
      "  <div>" +
      '    <h1 class="page-title">Order Management</h1>' +
      '    <p class="page-subtitle">Pantau status cetak, dokumen SPK/Invoice, dan pengiriman KipzPrinting.</p>' +
      "  </div>" +
      '  <div class="page-actions">' +
      '    <div class="search-wrap">' +
      '      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
      '      <label for="orders-search" class="sr-only">Cari order</label>' +
      '      <input id="orders-search" type="search" class="input input--search" placeholder="Cari order, client, produk..." value="' + U.escapeHtml(state.orderQuery) + '" />' +
      "    </div>" +
      '    <label for="orders-date" class="sr-only">Filter tanggal</label>' +
      '    <input id="orders-date" type="date" class="input input--date" value="' + U.escapeHtml(state.orderDate) + '" />' +
      '    <button id="btn-open-create-order" type="button" class="btn btn--primary btn--pill">+ Tambah Order</button>' +
      "  </div>" +
      "</div>" +
      metricsHtml +
      '<section class="panel">' +
      '  <div class="panel-header">' +
      "    <div>" +
      '      <h2 class="panel-title">Daftar Order</h2>' +
      '      <p class="panel-sub">' + visible.length + " order ditampilkan" + (state.orderStatus !== "ALL" ? " · " + U.statusMeta(state.orderStatus).label : "") + "</p>" +
      "    </div>" +
      "    " + tabsHtml +
      "  </div>" +
      '  <div class="table-scroll">' +
      '    <table class="data-table">' +
      "      <thead>" +
      "        <tr>" +
      "          <th>Order ID &amp; Waktu</th>" +
      "          <th>Client</th>" +
      "          <th>Vendor</th>" +
      "          <th>Spesifikasi</th>" +
      '          <th class="text-right">Total</th>' +
      "          <th>Status</th>" +
      '          <th class="text-right">Dokumen &amp; Aksi</th>' +
      "        </tr>" +
      "      </thead>" +
      "      <tbody>" + rowsHtml + "</tbody>" +
      "    </table>" +
      "  </div>" +
      "</section>";

    $("#app-view").html(html);
  }

  /* ========================================================================
     VIEW 2: CLIENT
     ======================================================================== */
  function loadAndRenderClients() {
    renderLoading("Memuat data client...");
    KipzApi.get("/api/clients")
      .done(function (res) {
        state.clients = res.clients || [];
        renderClientsView();
      })
      .fail(function (err) {
        renderError(err.message, "client");
      });
  }

  function renderClientsView() {
    var q = state.clientQuery.trim().toLowerCase();
    var list = $.grep(state.clients, function (c) {
      if (!q) return true;
      return [c.name, c.company, c.whatsapp || ""].join(" ").toLowerCase().indexOf(q) !== -1;
    });

    var rowsHtml = "";
    if (!list.length) {
      rowsHtml =
        '<tr><td colspan="6"><div class="state-box"><p class="state-box__title">Belum ada client terdaftar</p><p class="state-box__desc">Tambahkan pelanggan baru untuk mulai membuat order cetak.</p></div></td></tr>';
    } else {
      $.each(list, function (_, c) {
        rowsHtml +=
          "<tr>" +
          "  <td>" +
          '    <div class="client-cell">' +
          '      <span class="avatar avatar--soft">' + U.escapeHtml(U.initials(c.name)) + "</span>" +
          '      <span class="cell-primary">' + U.escapeHtml(c.name) + "</span>" +
          "    </div>" +
          "  </td>" +
          '  <td>' + U.escapeHtml(c.company) + "</td>" +
          '  <td class="mono">' + U.escapeHtml(c.whatsapp || "-") + "</td>" +
          '  <td class="text-right tabular">' + (Number(c.ordersCount) || 0) + "</td>" +
          '  <td class="text-right tabular cell-primary">' + U.escapeHtml(U.formatIDR(c.totalSpent || 0)) + "</td>" +
          '  <td class="text-right">' +
          '    <button type="button" class="btn btn--danger btn--sm js-delete-client" data-id="' + U.escapeHtml(c.id) + '" data-name="' + U.escapeHtml(c.name) + '">Hapus</button>' +
          "  </td>" +
          "</tr>";
      });
    }

    var html =
      '<div class="page-header">' +
      "  <div>" +
      '    <h1 class="page-title">Client</h1>' +
      '    <p class="page-subtitle">Daftar pelanggan dan kontak WhatsApp untuk notifikasi progres cetak otomatis.</p>' +
      "  </div>" +
      '  <div class="page-actions">' +
      '    <div class="search-wrap">' +
      '      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
      '      <label for="clients-search" class="sr-only">Cari client</label>' +
      '      <input id="clients-search" type="search" class="input input--search" placeholder="Cari nama atau perusahaan..." value="' + U.escapeHtml(state.clientQuery) + '" />' +
      "    </div>" +
      '    <button id="btn-open-create-client" type="button" class="btn btn--primary btn--pill">+ Tambah Client</button>' +
      "  </div>" +
      "</div>" +
      '<section class="panel">' +
      '  <div class="panel-header"><div><h2 class="panel-title">' + list.length + " client terdaftar</h2></div></div>" +
      '  <div class="table-scroll">' +
      '    <table class="data-table">' +
      "      <thead><tr><th>Nama Client</th><th>Perusahaan</th><th>WhatsApp</th><th class=\"text-right\">Total Order</th><th class=\"text-right\">Total Belanja</th><th class=\"text-right\">Aksi</th></tr></thead>" +
      "      <tbody>" + rowsHtml + "</tbody>" +
      "    </table>" +
      "  </div>" +
      "</section>";

    $("#app-view").html(html);
  }

  /* ========================================================================
     VIEW 3: VENDOR
     ======================================================================== */
  function loadAndRenderVendors() {
    renderLoading("Memuat data vendor...");
    KipzApi.get("/api/vendors")
      .done(function (res) {
        state.vendors = res.vendors || [];
        renderVendorsView();
      })
      .fail(function (err) {
        renderError(err.message, "vendor");
      });
  }

  function renderVendorsView() {
    var rowsHtml = "";
    if (!state.vendors.length) {
      rowsHtml =
        '<tr><td colspan="6"><div class="state-box"><p class="state-box__title">Belum ada vendor mitra</p><p class="state-box__desc">Daftarkan workshop percetakan mitra terlebih dahulu.</p></div></td></tr>';
    } else {
      $.each(state.vendors, function (_, v) {
        rowsHtml +=
          "<tr>" +
          '  <td class="cell-primary">' + U.escapeHtml(v.name) + "</td>" +
          '  <td>' + U.escapeHtml(v.specialty) + "</td>" +
          '  <td class="text-right tabular" style="color:var(--status-progress);font-weight:700;">' + (Number(v.activeOrders) || 0) + "</td>" +
          '  <td class="text-right tabular" style="color:var(--status-done);font-weight:700;">' + (Number(v.doneOrders) || 0) + "</td>" +
          '  <td class="text-right tabular cell-primary">' + U.escapeHtml(U.formatIDR(v.totalValue || 0)) + "</td>" +
          '  <td class="text-right">' +
          '    <button type="button" class="btn btn--danger btn--sm js-delete-vendor" data-id="' + U.escapeHtml(v.id) + '" data-name="' + U.escapeHtml(v.name) + '">Hapus</button>' +
          "  </td>" +
          "</tr>";
      });
    }

    var html =
      '<div class="page-header">' +
      "  <div>" +
      '    <h1 class="page-title">Vendor Mitra</h1>' +
      '    <p class="page-subtitle">Mitra percetakan dan finishing yang mengerjakan order cetak KipzPrinting.</p>' +
      "  </div>" +
      '  <div class="page-actions">' +
      '    <button id="btn-open-create-vendor" type="button" class="btn btn--primary btn--pill">+ Tambah Vendor</button>' +
      "  </div>" +
      "</div>" +
      '<section class="panel">' +
      '  <div class="panel-header"><div><h2 class="panel-title">' + state.vendors.length + " mitra vendor</h2></div></div>" +
      '  <div class="table-scroll">' +
      '    <table class="data-table">' +
      "      <thead><tr><th>Nama Vendor</th><th>Spesialisasi</th><th class=\"text-right\">Order Aktif</th><th class=\"text-right\">Selesai</th><th class=\"text-right\">Total Nilai Order</th><th class=\"text-right\">Aksi</th></tr></thead>" +
      "      <tbody>" + rowsHtml + "</tbody>" +
      "    </table>" +
      "  </div>" +
      "</section>";

    $("#app-view").html(html);
  }

  /* ========================================================================
     VIEW 4: PENGIRIMAN
     ======================================================================== */
  function loadAndRenderPengiriman() {
    renderLoading("Memuat data pengiriman...");
    KipzApi.get("/api/orders")
      .done(function (res) {
        state.orders = res.orders || [];
        renderPengirimanView();
      })
      .fail(function (err) {
        renderError(err.message, "pengiriman");
      });
  }

  function renderPengirimanView() {
    var list = $.grep(state.orders, function (o) {
      var s = U.normalizeStatus(o.status);
      return s === "DALAM_PENGIRIMAN" || s === "SELESAI";
    });

    var itemsHtml = "";
    if (!list.length) {
      itemsHtml =
        '<div class="state-box"><p class="state-box__title">Belum ada pengiriman</p><p class="state-box__desc">Order berstatus Dalam Pengiriman dan Selesai akan muncul di sini.</p></div>';
    } else {
      itemsHtml = '<ul class="list-stack">';
      $.each(list, function (_, o) {
        var s = U.normalizeStatus(o.status);
        var doneBtn =
          s === "DALAM_PENGIRIMAN"
            ? '<button type="button" class="btn btn--done btn--sm js-mark-ship-done" data-id="' + U.escapeHtml(o.id) + '">Tandai Selesai</button>'
            : "";

        itemsHtml +=
          '<li class="list-row">' +
          '  <div style="min-width:0;flex:1;">' +
          '    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">' +
          '      <span class="cell-primary mono">' + U.escapeHtml(o.orderNumber) + "</span>" +
          '      <span class="cell-primary">' + U.escapeHtml(o.product) + "</span>" +
          (o.resiNumber ? '<span class="tag mono">Resi: ' + U.escapeHtml(o.resiNumber) + "</span>" : "") +
          "    </div>" +
          '    <p class="cell-sub">' + U.escapeHtml(o.client) + " (" + U.escapeHtml(o.clientCompany) + ") &middot; Vendor: " + U.escapeHtml(o.vendor) + "</p>" +
          "  </div>" +
          '  <div class="action-group">' +
          "    " + U.renderStatusBadge(s) +
          "    " + doneBtn +
          "  </div>" +
          "</li>";
      });
      itemsHtml += "</ul>";
    }

    var html =
      '<div class="page-header">' +
      "  <div>" +
      '    <h1 class="page-title">Pengiriman</h1>' +
      '    <p class="page-subtitle">Order yang sedang dalam perjalanan ekspedisi dan sudah diterima client.</p>' +
      "  </div>" +
      "</div>" +
      '<section class="panel">' +
      '  <div class="panel-header"><div><h2 class="panel-title">' + list.length + " pengiriman aktif &amp; selesai</h2></div></div>" +
      "  " + itemsHtml +
      "</section>";

    $("#app-view").html(html);
  }

  /* ========================================================================
     VIEW 5: LAPORAN
     ======================================================================== */
  function loadAndRenderLaporan() {
    renderLoading("Menyusun laporan kinerja...");
    KipzApi.get("/api/orders")
      .done(function (res) {
        state.orders = res.orders || [];
        renderLaporanView();
      })
      .fail(function (err) {
        renderError(err.message, "laporan");
      });
  }

  function renderLaporanView() {
    var totalOrders = state.orders.length;
    var counts = { PENDING: 0, PROSES_CETAK: 0, DALAM_PENGIRIMAN: 0, SELESAI: 0 };
    var revenue = 0;
    var vendorCost = 0;
    var byVendor = {};

    $.each(state.orders, function (_, o) {
      var s = U.normalizeStatus(o.status);
      counts[s] = (counts[s] || 0) + 1;
      revenue += Number(o.total) || 0;
      vendorCost += Number(o.vendorCost) || 0;
      byVendor[o.vendor] = (byVendor[o.vendor] || 0) + (Number(o.total) || 0);
    });

    var profit = revenue - vendorCost;
    var avg = totalOrders ? revenue / totalOrders : 0;

    var statusBars = "";
    $.each(["PENDING", "PROSES_CETAK", "DALAM_PENGIRIMAN", "SELESAI"], function (_, key) {
      var pct = totalOrders ? Math.round((counts[key] / totalOrders) * 100) : 0;
      statusBars +=
        '<div class="bar-row">' +
        '  <div class="bar-meta"><span>' + U.statusMeta(key).label + '</span><span class="tabular">' + counts[key] + " order (" + pct + "%)</span></div>" +
        '  <div class="bar-track"><div class="bar-fill" style="width:' + pct + '%;"></div></div>' +
        "</div>";
    });

    var vendorBars = "";
    var vendorKeys = Object.keys(byVendor);
    if (!vendorKeys.length) {
      vendorBars = '<div class="state-box"><p class="state-box__desc">Belum ada data order vendor.</p></div>';
    } else {
      $.each(vendorKeys, function (_, vName) {
        var val = byVendor[vName];
        var pct = revenue ? Math.round((val / revenue) * 100) : 0;
        vendorBars +=
          '<div class="bar-row">' +
          '  <div class="bar-meta"><span>' + U.escapeHtml(vName) + '</span><span class="tabular">' + U.escapeHtml(U.formatIDR(val)) + " (" + pct + "%)</span></div>" +
          '  <div class="bar-track"><div class="bar-fill" style="width:' + pct + '%;"></div></div>' +
          "</div>";
      });
    }

    var html =
      '<div class="page-header">' +
      "  <div>" +
      '    <h1 class="page-title">Laporan &amp; Ringkasan</h1>' +
      '    <p class="page-subtitle">Ringkasan kinerja order, nilai penjualan, dan margin percetakan.</p>' +
      "  </div>" +
      "</div>" +
      '<div class="metrics-grid">' +
      '  <div class="metric-card"><div><p class="metric-label">Total Order</p><p class="metric-value tabular">' + totalOrders + "</p></div><span class=\"metric-icon icon-brand\" aria-hidden=\"true\">#</span></div>" +
      '  <div class="metric-card"><div><p class="metric-label">Nilai Penjualan</p><p class="metric-value metric-value--money tabular">' + U.escapeHtml(U.formatIDR(revenue)) + "</p></div><span class=\"metric-icon icon-progress\" aria-hidden=\"true\">Rp</span></div>" +
      '  <div class="metric-card"><div><p class="metric-label">Estimasi Profit Bersih</p><p class="metric-value metric-value--money tabular" style="color:var(--status-done);">' + U.escapeHtml(U.formatIDR(profit)) + "</p></div><span class=\"metric-icon icon-done\" aria-hidden=\"true\">+</span></div>" +
      '  <div class="metric-card"><div><p class="metric-label">Rata-rata / Order</p><p class="metric-value metric-value--money tabular">' + U.escapeHtml(U.formatIDR(avg)) + "</p></div><span class=\"metric-icon icon-shipping\" aria-hidden=\"true\">%</span></div>" +
      "</div>" +
      '<div class="report-grid">' +
      '  <section class="panel"><div class="panel-header"><h2 class="panel-title">Distribusi Status Order</h2></div>' + statusBars + "</section>" +
      '  <section class="panel"><div class="panel-header"><h2 class="panel-title">Nilai Order per Vendor</h2></div>' + vendorBars + "</section>" +
      "</div>";

    $("#app-view").html(html);
  }

  /* ========================================================================
     VIEW 6: KATALOG PRODUK
     ======================================================================== */
  function renderKatalog() {
    var cards = "";
    $.each(CATALOG_PRODUCTS, function (idx, p) {
      cards +=
        '<article class="catalog-card">' +
        "  <div>" +
        '    <p style="font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:var(--brand);">' + U.escapeHtml(p.spec) + "</p>" +
        '    <h2 style="font-size:18px;font-weight:800;margin-top:4px;">' + U.escapeHtml(p.name) + "</h2>" +
        '    <p style="font-size:24px;font-weight:800;margin-top:14px;" class="tabular">' + U.escapeHtml(U.formatIDR(p.price)) + "</p>" +
        '    <p class="cell-sub">' + U.escapeHtml(p.unit) + "</p>" +
        "  </div>" +
        '  <button type="button" class="btn btn--outline btn--sm js-order-from-catalog" data-idx="' + idx + '">Buat Order Produk Ini</button>' +
        "</article>";
    });

    var html =
      '<div class="page-header">' +
      "  <div>" +
      '    <h1 class="page-title">Katalog Produk</h1>' +
      '    <p class="page-subtitle">Referensi produk cetak populer beserta harga mulai. Klik tombol untuk langsung membuat order.</p>' +
      "  </div>" +
      "</div>" +
      '<div class="catalog-grid">' + cards + "</div>";

    $("#app-view").html(html);
  }

  /* ========================================================================
     VIEW 7: ARUS KAS (Database-backed via /api/cashflows)
     ======================================================================== */
  function loadAndRenderCashflows() {
    renderLoading("Memuat data arus kas...");
    KipzApi.get("/api/cashflows")
      .done(function (res) {
        state.cashflows = res.cashflows || [];
        state.cfSummary = res.summary || { income: 0, expense: 0, balance: 0 };
        renderCashflowsView();
      })
      .fail(function (err) {
        renderError(err.message, "arus-kas");
      });
  }

  function renderCashflowsView() {
    var listHtml = "";
    if (!state.cashflows.length) {
      listHtml =
        '<div class="state-box"><p class="state-box__title">Belum ada transaksi arus kas</p><p class="state-box__desc">Catat pemasukan atau pengeluaran pertama Anda.</p></div>';
    } else {
      listHtml = '<ul class="list-stack">';
      $.each(state.cashflows, function (_, c) {
        var isIncome = c.type === "INCOME";
        listHtml +=
          '<li class="list-row">' +
          '  <span class="cell-sub" style="width:68px;flex-shrink:0;font-weight:600;">' + U.escapeHtml(U.formatShortDate(c.createdAt)) + "</span>" +
          '  <p style="flex:1;min-width:0;font-weight:600;">' + U.escapeHtml(c.description) + "</p>" +
          '  <span class="tabular" style="font-weight:800;color:' + (isIncome ? "var(--status-done)" : "var(--danger)") + ';">' +
          (isIncome ? "+" : "-") +
          U.escapeHtml(U.formatIDR(c.amount)) +
          "</span>" +
          '  <button type="button" class="btn btn--danger btn--sm js-delete-cf" data-id="' + U.escapeHtml(c.id) + '">Hapus</button>' +
          "</li>";
      });
      listHtml += "</ul>";
    }

    var html =
      '<div class="page-header">' +
      "  <div>" +
      '    <h1 class="page-title">Arus Kas</h1>' +
      '    <p class="page-subtitle">Catatan kas masuk dan pengeluaran operasional percetakan secara real-time.</p>' +
      "  </div>" +
      '  <div class="page-actions">' +
      '    <button id="btn-open-create-cf" type="button" class="btn btn--primary btn--pill">+ Catat Transaksi</button>' +
      "  </div>" +
      "</div>" +
      '<div class="metrics-grid metrics-grid--3">' +
      '  <div class="metric-card"><div><p class="metric-label">Kas Masuk</p><p class="metric-value metric-value--money tabular" style="color:var(--status-done);">' + U.escapeHtml(U.formatIDR(state.cfSummary.income)) + '</p></div><span class="metric-icon icon-done" aria-hidden="true">+</span></div>' +
      '  <div class="metric-card"><div><p class="metric-label">Kas Keluar</p><p class="metric-value metric-value--money tabular" style="color:var(--danger);">' + U.escapeHtml(U.formatIDR(state.cfSummary.expense)) + '</p></div><span class="metric-icon icon-danger" aria-hidden="true">-</span></div>' +
      '  <div class="metric-card"><div><p class="metric-label">Saldo Bersih</p><p class="metric-value metric-value--money tabular">' + U.escapeHtml(U.formatIDR(state.cfSummary.balance)) + '</p></div><span class="metric-icon icon-brand" aria-hidden="true">=</span></div>' +
      "</div>" +
      '<section class="panel">' +
      '  <div class="panel-header"><div><h2 class="panel-title">Transaksi Terbaru</h2></div></div>' +
      "  " + listHtml +
      "</section>";

    $("#app-view").html(html);
  }

  /* ========================================================================
     SHARED MODAL HELPERS & CRUD AJAX HANDLERS
     ======================================================================== */
  function openCreateOrderModal(prefill) {
    var $clientSel = $("#ord-client").html('<option value="">Memuat client...</option>');
    var $vendorSel = $("#ord-vendor").html('<option value="">Memuat vendor...</option>');

    $("#form-create-order")[0].reset();
    if (prefill) {
      $("#ord-product").val(prefill.name || "");
      $("#ord-spec").val(prefill.spec || "");
      $("#ord-price").val(prefill.price || "");
      $("#ord-qty").val(100);
    }

    U.openModal($("#modal-create-order"));

    $.when(KipzApi.get("/api/clients"), KipzApi.get("/api/vendors")).done(function (cRes, vRes) {
      var clients = cRes.clients || [];
      var vendors = vRes.vendors || [];
      state.clients = clients;
      state.vendors = vendors;

      var cOpts = '<option value="">Pilih client...</option>';
      $.each(clients, function (_, c) {
        cOpts += '<option value="' + U.escapeHtml(c.id) + '">' + U.escapeHtml(c.name + " (" + c.company + ")") + "</option>";
      });
      $clientSel.html(cOpts);

      var vOpts = '<option value="">Pilih vendor mitra...</option>';
      $.each(vendors, function (_, v) {
        vOpts += '<option value="' + U.escapeHtml(v.id) + '">' + U.escapeHtml(v.name + " - " + v.specialty) + "</option>";
      });
      $vendorSel.html(vOpts);
    });
  }

  // Navigation & Sidebar
  $(".js-nav-link").on("click", function (e) {
    e.preventDefault();
    navigate($(this).data("route"), true);
  });

  window.addEventListener("popstate", function () {
    navigate(resolveRouteFromPath(window.location.pathname), false);
  });

  $("#menu-toggle").on("click", function () {
    $("#sidebar").toggleClass("is-open");
    $("#sidebar-backdrop").toggleClass("is-open");
  });

  $("#sidebar-backdrop").on("click", closeSidebarMobile);

  $("#btn-logout").on("click", function () {
    KipzApi.post("/api/auth/logout", {}, { skipAuthRedirect: true }).always(function () {
      window.location.href = "/login";
    });
  });

  // Retry button
  $(document).on("click", ".js-retry-route", function () {
    navigate($(this).data("route"), false);
  });

  // Orders Filters
  $(document).on("input", "#orders-search", function () {
    state.orderQuery = String($(this).val() || "");
    renderOrdersView();
    var $input = $("#orders-search");
    $input.trigger("focus");
    var len = state.orderQuery.length;
    if ($input[0] && $input[0].setSelectionRange) {
      $input[0].setSelectionRange(len, len);
    }
  });

  $(document).on("change", "#orders-date", function () {
    state.orderDate = String($(this).val() || "");
    renderOrdersView();
  });

  $(document).on("click", ".js-order-metric", function () {
    var s = $(this).data("status");
    state.orderStatus = state.orderStatus === s ? "ALL" : s;
    renderOrdersView();
  });

  $(document).on("click", ".js-order-tab", function () {
    state.orderStatus = $(this).data("status");
    renderOrdersView();
  });

  // Open Create Order
  $(document).on("click", "#btn-open-create-order", function () {
    openCreateOrderModal(null);
  });

  $(document).on("click", ".js-order-from-catalog", function () {
    var idx = Number($(this).data("idx"));
    openCreateOrderModal(CATALOG_PRODUCTS[idx] || null);
  });

  // Submit Create Order via $.ajax POST /api/orders
  $("#form-create-order").on("submit", function (e) {
    e.preventDefault();
    var $btn = $("#btn-submit-order").prop("disabled", true).text("Menyimpan...");

    var payload = {
      clientId: $("#ord-client").val(),
      vendorId: $("#ord-vendor").val(),
      product: String($("#ord-product").val() || "").trim(),
      spec: String($("#ord-spec").val() || "").trim(),
      qty: Number($("#ord-qty").val()),
      price: Number($("#ord-price").val()),
      vendorCost: Number($("#ord-vendor-cost").val()) || 0,
      fileUrl: String($("#ord-file-url").val() || "").trim() || null,
    };

    KipzApi.post("/api/orders", payload)
      .done(function (res) {
        U.closeModal($("#modal-create-order"));
        U.toast("Order " + (res.order ? res.order.orderNumber : "") + " berhasil dibuat.", "success");
        if (state.route === "orders") {
          loadAndRenderOrders();
        } else {
          navigate("orders", true);
        }
      })
      .fail(function (err) {
        U.toast(err.message || "Gagal membuat order.", "error");
      })
      .always(function () {
        $btn.prop("disabled", false).text("Simpan Order");
      });
  });

  // Inline Status Change on Orders Table
  $(document).on("change", ".js-inline-status", function () {
    var $sel = $(this);
    var orderId = $sel.data("id");
    var newStatus = $sel.val();
    var prevStatus = $sel.data("prev");

    if (newStatus === "DALAM_PENGIRIMAN") {
      $sel.val(prevStatus);
      var target = $.grep(state.orders, function (o) { return o.id === orderId; })[0];
      $("#admin-resi-order-id").val(orderId);
      $("#admin-resi-input").val((target && target.resiNumber) || "");
      U.openModal($("#modal-admin-resi"));
      return;
    }

    $sel.prop("disabled", true);
    KipzApi.patch("/api/orders/" + encodeURIComponent(orderId) + "/status", { status: newStatus })
      .done(function (res) {
        if (res.order) {
          state.orders = $.map(state.orders, function (o) {
            return o.id === res.order.id ? res.order : o;
          });
        }
        renderOrdersView();
        U.toast("Status order diperbarui.", "success");
        if (res.whatsappNotice) U.toast(res.whatsappNotice, "info");
      })
      .fail(function (err) {
        U.toast(err.message || "Gagal memperbarui status.", "error");
        renderOrdersView();
      });
  });

  // Submit Admin Resi Modal
  $("#form-admin-resi").on("submit", function (e) {
    e.preventDefault();
    var orderId = $("#admin-resi-order-id").val();
    var resi = String($("#admin-resi-input").val() || "").trim();
    if (!resi) return;

    var $btn = $("#btn-submit-admin-resi").prop("disabled", true).text("Menyimpan...");
    KipzApi.patch("/api/orders/" + encodeURIComponent(orderId) + "/status", {
      status: "DALAM_PENGIRIMAN",
      resiNumber: resi,
    })
      .done(function (res) {
        if (res.order) {
          state.orders = $.map(state.orders, function (o) {
            return o.id === res.order.id ? res.order : o;
          });
        }
        U.closeModal($("#modal-admin-resi"));
        renderOrdersView();
        U.toast("Resi disimpan & status berubah ke Dalam Pengiriman.", "success");
        if (res.whatsappNotice) U.toast(res.whatsappNotice, "info");
      })
      .fail(function (err) {
        U.toast(err.message || "Gagal memperbarui resi.", "error");
      })
      .always(function () {
        $btn.prop("disabled", false).text("Simpan Resi & Kirim");
      });
  });

  // Mark Shipment Done on Pengiriman View
  $(document).on("click", ".js-mark-ship-done", function () {
    var $btn = $(this).prop("disabled", true).text("Memproses...");
    var orderId = $btn.data("id");
    KipzApi.patch("/api/orders/" + encodeURIComponent(orderId) + "/status", { status: "SELESAI" })
      .done(function () {
        U.toast("Order ditandai selesai diterima.", "success");
        loadAndRenderPengiriman();
      })
      .fail(function (err) {
        U.toast(err.message || "Gagal memperbarui status.", "error");
        $btn.prop("disabled", false).text("Tandai Selesai");
      });
  });

  // Delete Order
  $(document).on("click", ".js-delete-order", function () {
    var id = $(this).data("id");
    var num = $(this).data("num");
    if (!window.confirm("Hapus order " + num + "? Tindakan ini tidak dapat dibatalkan.")) return;

    KipzApi.del("/api/orders/" + encodeURIComponent(id))
      .done(function () {
        state.orders = $.grep(state.orders, function (o) { return o.id !== id; });
        renderOrdersView();
        U.toast("Order " + num + " dihapus.", "success");
      })
      .fail(function (err) {
        U.toast(err.message || "Gagal menghapus order.", "error");
      });
  });

  // Open QR Modal
  $(document).on("click", ".js-open-qr", function () {
    var id = $(this).data("id");
    var order = $.grep(state.orders, function (o) { return o.id === id; })[0];
    if (!order) return;

    $("#qr-modal-desc").text("Scan QR berikut untuk mengakses file cetak order " + order.orderNumber);
    $("#qr-preview-img").attr("src", "/api/qr/" + encodeURIComponent(order.id) + "?t=" + Date.now());
    $("#qr-product-text").text(order.product + " (" + Number(order.qty).toLocaleString("id-ID") + " pcs)");
    $("#qr-vendor-text").text("Vendor: " + order.vendor);
    var fileUrl = order.fileUrl || "https://kipzprinting.com/preview/" + order.orderNumber;
    $("#qr-file-link").attr("href", fileUrl);
    $("#qr-spk-btn").attr("href", "/api/pdf/spk/" + encodeURIComponent(order.id));
    $("#qr-inv-btn").attr("href", "/api/pdf/invoice/" + encodeURIComponent(order.id));
    U.openModal($("#modal-qr"));
  });

  // Clients CRUD
  $(document).on("input", "#clients-search", function () {
    state.clientQuery = String($(this).val() || "");
    renderClientsView();
    var $input = $("#clients-search").trigger("focus");
    var len = state.clientQuery.length;
    if ($input[0] && $input[0].setSelectionRange) $input[0].setSelectionRange(len, len);
  });

  $(document).on("click", "#btn-open-create-client", function () {
    $("#form-create-client")[0].reset();
    U.openModal($("#modal-create-client"));
  });

  $("#form-create-client").on("submit", function (e) {
    e.preventDefault();
    var $btn = $("#btn-submit-client").prop("disabled", true).text("Menyimpan...");
    KipzApi.post("/api/clients", {
      name: String($("#cl-name").val() || "").trim(),
      company: String($("#cl-company").val() || "").trim(),
      whatsapp: String($("#cl-wa").val() || "").trim() || null,
    })
      .done(function (res) {
        U.closeModal($("#modal-create-client"));
        U.toast("Client " + res.client.name + " ditambahkan.", "success");
        loadAndRenderClients();
      })
      .fail(function (err) {
        U.toast(err.message || "Gagal menambahkan client.", "error");
      })
      .always(function () {
        $btn.prop("disabled", false).text("Simpan Client");
      });
  });

  $(document).on("click", ".js-delete-client", function () {
    var id = $(this).data("id");
    var name = $(this).data("name");
    if (!window.confirm("Hapus client " + name + "? Semua order terkait client ini juga akan terhapus.")) return;
    KipzApi.del("/api/clients/" + encodeURIComponent(id))
      .done(function () {
        U.toast("Client dihapus.", "success");
        loadAndRenderClients();
      })
      .fail(function (err) {
        U.toast(err.message || "Gagal menghapus client.", "error");
      });
  });

  // Vendors CRUD
  $(document).on("click", "#btn-open-create-vendor", function () {
    $("#form-create-vendor")[0].reset();
    U.openModal($("#modal-create-vendor"));
  });

  $("#form-create-vendor").on("submit", function (e) {
    e.preventDefault();
    var $btn = $("#btn-submit-vendor").prop("disabled", true).text("Menyimpan...");
    KipzApi.post("/api/vendors", {
      name: String($("#vd-name").val() || "").trim(),
      specialty: String($("#vd-specialty").val() || "").trim(),
    })
      .done(function (res) {
        U.closeModal($("#modal-create-vendor"));
        U.toast("Vendor " + res.vendor.name + " didaftarkan.", "success");
        loadAndRenderVendors();
      })
      .fail(function (err) {
        U.toast(err.message || "Gagal menambahkan vendor.", "error");
      })
      .always(function () {
        $btn.prop("disabled", false).text("Simpan Vendor");
      });
  });

  $(document).on("click", ".js-delete-vendor", function () {
    var id = $(this).data("id");
    var name = $(this).data("name");
    if (!window.confirm("Hapus vendor " + name + "?")) return;
    KipzApi.del("/api/vendors/" + encodeURIComponent(id))
      .done(function () {
        U.toast("Vendor dihapus.", "success");
        loadAndRenderVendors();
      })
      .fail(function (err) {
        U.toast(err.message || "Gagal menghapus vendor.", "error");
      });
  });

  // Cashflows CRUD
  $(document).on("click", "#btn-open-create-cf", function () {
    $("#form-create-cashflow")[0].reset();
    U.openModal($("#modal-create-cashflow"));
  });

  $("#form-create-cashflow").on("submit", function (e) {
    e.preventDefault();
    var $btn = $("#btn-submit-cf").prop("disabled", true).text("Menyimpan...");
    KipzApi.post("/api/cashflows", {
      type: $("#cf-type").val(),
      amount: Number($("#cf-amount").val()),
      description: String($("#cf-desc").val() || "").trim(),
    })
      .done(function () {
        U.closeModal($("#modal-create-cashflow"));
        U.toast("Transaksi arus kas berhasil dicatat.", "success");
        loadAndRenderCashflows();
      })
      .fail(function (err) {
        U.toast(err.message || "Gagal menyimpan transaksi.", "error");
      })
      .always(function () {
        $btn.prop("disabled", false).text("Simpan Transaksi");
      });
  });

  $(document).on("click", ".js-delete-cf", function () {
    var id = $(this).data("id");
    if (!window.confirm("Hapus transaksi arus kas ini?")) return;
    KipzApi.del("/api/cashflows/" + encodeURIComponent(id))
      .done(function () {
        U.toast("Transaksi dihapus.", "success");
        loadAndRenderCashflows();
      })
      .fail(function (err) {
        U.toast(err.message || "Gagal menghapus transaksi.", "error");
      });
  });

  boot();
});
