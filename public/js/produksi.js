$(function () {
  "use strict";

  var state = {
    orders: [],
    activeTab: "active",
    search: "",
    loading: true,
    error: null,
  };

  var U = window.KipzUtils;

  function boot() {
    KipzApi.get("/api/auth/me")
      .done(function (res) {
        var user = res.user;
        $("#prod-user-name").text(user.name);
        $("#prod-user-role").text(user.role);
        $("#prod-user-initials").text(U.initials(user.name));
        if (user.role === "ADMIN") {
          $("#back-to-admin").removeClass("hidden");
        }
        loadOrders();
      })
      .fail(function () {
        window.location.href = "/login";
      });
  }

  function loadOrders() {
    state.loading = true;
    state.error = null;
    renderQueue();

    KipzApi.get("/api/orders")
      .done(function (res) {
        state.orders = res.orders || [];
        state.loading = false;
        updateCounts();
        renderQueue();
      })
      .fail(function (err) {
        state.loading = false;
        state.error = err.message || "Gagal mengambil data antrian produksi.";
        renderQueue();
      });
  }

  function updateCounts() {
    var counts = { active: 0, PENDING: 0, PROSES_CETAK: 0, DALAM_PENGIRIMAN: 0, SELESAI: 0 };
    $.each(state.orders, function (_, o) {
      var s = U.normalizeStatus(o.status);
      counts[s] = (counts[s] || 0) + 1;
      if (s !== "SELESAI") counts.active++;
    });

    $("#count-active").text(counts.active);
    $("#count-pending").text(counts.PENDING);
    $("#count-progress").text(counts.PROSES_CETAK);
    $("#count-shipping").text(counts.DALAM_PENGIRIMAN);
    $("#count-done").text(counts.SELESAI);
    $("#count-all").text(state.orders.length);
  }

  function getFilteredOrders() {
    var q = state.search.trim().toLowerCase();
    return $.grep(state.orders, function (o) {
      var s = U.normalizeStatus(o.status);
      if (state.activeTab === "active" && s === "SELESAI") return false;
      if (state.activeTab !== "active" && state.activeTab !== "ALL" && s !== state.activeTab) return false;
      if (!q) return true;
      var hay = [o.orderNumber, o.id, o.product, o.client, o.vendor, o.specs, o.resiNumber || ""].join(" ").toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  function renderQueue() {
    var $container = $("#prod-list-container");

    if (state.loading) {
      $("#prod-panel-sub").text("Memuat data antrian...");
      $container.html(
        '<div class="state-box"><span class="spinner" aria-hidden="true"></span><p class="state-box__title">Memuat antrian produksi...</p></div>',
      );
      return;
    }

    if (state.error) {
      $("#prod-panel-sub").text("Gagal memuat data");
      $container.html(
        '<div class="state-box"><p class="state-box__title">Gagal memuat antrian</p><p class="state-box__desc">' +
          U.escapeHtml(state.error) +
          '</p><button type="button" class="btn btn--primary btn--sm js-retry-prod" style="margin-top:12px;">Coba Lagi</button></div>',
      );
      return;
    }

    var list = getFilteredOrders();
    $("#prod-panel-sub").text(list.length + " order ditampilkan");

    if (!list.length) {
      $container.html(
        '<div class="state-box"><p class="state-box__title">Tidak ada order dalam filter ini</p><p class="state-box__desc">Semua antrian cetak berjalan lancar atau coba ubah kata kunci pencarian.</p></div>',
      );
      return;
    }

    var html = "";
    $.each(list, function (_, o) {
      var s = U.normalizeStatus(o.status);
      var actionBtn = "";

      if (s === "PENDING") {
        actionBtn =
          '<button type="button" class="btn btn--progress btn--sm js-step-btn" data-id="' +
          U.escapeHtml(o.id) +
          '" data-next="PROSES_CETAK">Mulai Proses Cetak</button>';
      } else if (s === "PROSES_CETAK") {
        actionBtn =
          '<button type="button" class="btn btn--shipping btn--sm js-step-btn" data-id="' +
          U.escapeHtml(o.id) +
          '" data-next="DALAM_PENGIRIMAN">Kirim Pesanan (Input Resi)</button>';
      } else if (s === "DALAM_PENGIRIMAN") {
        actionBtn =
          '<button type="button" class="btn btn--done btn--sm js-step-btn" data-id="' +
          U.escapeHtml(o.id) +
          '" data-next="SELESAI">Tandai Selesai Diterima</button>';
      } else {
        actionBtn = '<span class="status-badge status-badge--done">Produksi Selesai</span>';
      }

      var resiTag = o.resiNumber
        ? '<span class="tag mono">Resi: ' + U.escapeHtml(o.resiNumber) + "</span>"
        : "";

      html +=
        '<div class="queue-card">' +
        '  <div class="queue-info">' +
        '    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:6px;">' +
        '      <span class="mono" style="font-weight:800;font-size:13.5px;">' + U.escapeHtml(o.orderNumber) + "</span>" +
        "      " + U.renderStatusBadge(s) +
        "      " + resiTag +
        "    </div>" +
        '    <p style="font-size:16px;font-weight:700;color:var(--text);">' +
        U.escapeHtml(o.product) +
        ' <span style="font-size:13px;font-weight:500;color:var(--text-muted);">x ' +
        Number(o.qty).toLocaleString("id-ID") +
        " pcs</span></p>" +
        '    <p class="cell-sub" style="margin-top:3px;">' + U.escapeHtml(o.specs) + "</p>" +
        '    <p class="cell-sub" style="margin-top:6px;">Vendor: <strong>' +
        U.escapeHtml(o.vendor) +
        "</strong> &middot; Client: <strong>" +
        U.escapeHtml(o.client) +
        "</strong></p>" +
        "  </div>" +
        '  <div class="queue-actions">' +
        '    <button type="button" class="btn btn--outline btn--sm js-prod-qr" data-id="' + U.escapeHtml(o.id) + '">QR Desain</button>' +
        '    <a href="/api/pdf/spk/' + encodeURIComponent(o.id) + '" target="_blank" rel="noreferrer" class="btn btn--outline btn--sm">SPK PDF</a>' +
        "    " + actionBtn +
        "  </div>" +
        "</div>";
    });

    $container.html(html);
  }

  function updateOrderStatus(orderId, nextStatus, resiNumber, $triggerBtn) {
    if ($triggerBtn) $triggerBtn.prop("disabled", true).text("Menyimpan...");

    KipzApi.patch("/api/orders/" + encodeURIComponent(orderId) + "/status", {
      status: nextStatus,
      resiNumber: resiNumber || undefined,
    })
      .done(function (res) {
        if (res.order) {
          state.orders = $.map(state.orders, function (o) {
            return o.id === res.order.id ? res.order : o;
          });
        }
        updateCounts();
        renderQueue();
        U.toast("Status order berhasil diperbarui.", "success");
        if (res.whatsappNotice) {
          U.toast(res.whatsappNotice, "info");
        }
      })
      .fail(function (err) {
        U.toast(err.message || "Gagal memperbarui status order.", "error");
        renderQueue();
      });
  }

  // Event bindings
  $("#prod-tabs").on("click", ".tab-btn", function () {
    $("#prod-tabs .tab-btn").removeClass("is-active");
    $(this).addClass("is-active");
    state.activeTab = $(this).data("tab");
    renderQueue();
  });

  $("#prod-search").on("input", function () {
    state.search = String($(this).val() || "");
    renderQueue();
  });

  $("#prod-refresh-btn").on("click", function () {
    loadOrders();
  });

  $(document).on("click", ".js-retry-prod", function () {
    loadOrders();
  });

  $(document).on("click", ".js-step-btn", function () {
    var $btn = $(this);
    var orderId = $btn.data("id");
    var nextStatus = $btn.data("next");
    var order = $.grep(state.orders, function (o) {
      return o.id === orderId;
    })[0];

    if (nextStatus === "DALAM_PENGIRIMAN") {
      $("#resi-order-id").val(orderId);
      $("#resi-input").val((order && order.resiNumber) || "");
      $("#resi-modal-desc").text(
        "Masukkan nomor resi untuk " +
          ((order && order.orderNumber) || orderId) +
          " (" +
          ((order && order.product) || "") +
          "). Notifikasi WhatsApp otomatis akan dikirim ke client.",
      );
      U.openModal($("#modal-resi"));
      return;
    }

    updateOrderStatus(orderId, nextStatus, null, $btn);
  });

  $("#resi-form").on("submit", function (e) {
    e.preventDefault();
    var orderId = $("#resi-order-id").val();
    var resi = String($("#resi-input").val() || "").trim();
    if (!resi) {
      U.toast("Nomor resi wajib diisi.", "error");
      return;
    }
    var $submit = $("#resi-submit-btn").prop("disabled", true).text("Mengirim...");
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
        U.closeModal($("#modal-resi"));
        updateCounts();
        renderQueue();
        U.toast("Resi disimpan & status diperbarui ke Dalam Pengiriman.", "success");
        if (res.whatsappNotice) U.toast(res.whatsappNotice, "info");
      })
      .fail(function (err) {
        U.toast(err.message || "Gagal menyimpan resi.", "error");
      })
      .always(function () {
        $submit.prop("disabled", false).text("Kirim & Update Status");
      });
  });

  $(document).on("click", ".js-prod-qr", function () {
    var orderId = $(this).data("id");
    var order = $.grep(state.orders, function (o) {
      return o.id === orderId;
    })[0];
    if (!order) return;

    $("#prod-qr-img").attr("src", "/api/qr/" + encodeURIComponent(order.id) + "?t=" + Date.now());
    $("#prod-qr-desc").text("Order " + order.orderNumber + " · Vendor " + order.vendor);
    $("#prod-qr-meta").text(order.product + " (" + Number(order.qty).toLocaleString("id-ID") + " pcs)");
    var link = order.fileUrl || "https://kipzprinting.com/preview/" + order.orderNumber;
    $("#prod-qr-link").attr("href", link);
    U.openModal($("#modal-prod-qr"));
  });

  $("#prod-logout-btn").on("click", function () {
    KipzApi.post("/api/auth/logout", {}, { skipAuthRedirect: true }).always(function () {
      window.location.href = "/login";
    });
  });

  boot();
});
