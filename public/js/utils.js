(function (window, $) {
  "use strict";

  var STATUS_META = {
    PENDING: { label: "Pending", cls: "pending" },
    PROSES_CETAK: { label: "Proses Cetak", cls: "progress" },
    DALAM_PENGIRIMAN: { label: "Dalam Pengiriman", cls: "shipping" },
    SELESAI: { label: "Selesai", cls: "done" },
  };

  var idrFormatter = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  });

  function escapeHtml(value) {
    if (value === null || value === undefined) return "";
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatIDR(amount) {
    var num = Number(amount) || 0;
    return idrFormatter.format(num);
  }

  function formatDateTime(iso) {
    if (!iso) return "-";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "-";
    var datePart = d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    var timePart = d.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    return datePart + " · " + timePart;
  }

  function formatShortDate(iso) {
    if (!iso) return "-";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "-";
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
  }

  function initials(name) {
    var clean = String(name || "KP").trim();
    var parts = clean.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }

  function normalizeStatus(status) {
    var s = String(status || "PENDING").toUpperCase();
    if (STATUS_META[s]) return s;
    return "PENDING";
  }

  function statusMeta(status) {
    return STATUS_META[normalizeStatus(status)];
  }

  function renderStatusBadge(status) {
    var meta = statusMeta(status);
    return (
      '<span class="status-badge status-badge--' +
      meta.cls +
      '">' +
      escapeHtml(meta.label) +
      "</span>"
    );
  }

  function toast(message, type) {
    var $stack = $("#toast-stack");
    if (!$stack.length) {
      $stack = $('<div id="toast-stack" class="toast-stack" role="status" aria-live="polite"></div>');
      $("body").append($stack);
    }
    var variant = type || "info";
    var $el = $('<div class="toast toast--' + escapeHtml(variant) + '"></div>').text(message);
    $stack.append($el);

    setTimeout(function () {
      $el.fadeOut(220, function () {
        $el.remove();
      });
    }, 3600);
  }

  function openModal($modal) {
    $modal.addClass("is-open").attr("aria-hidden", "false");
    var $firstInput = $modal.find("input:not([type=hidden]), select, textarea").first();
    if ($firstInput.length) {
      setTimeout(function () {
        $firstInput.trigger("focus");
      }, 40);
    }
  }

  function closeModal($modal) {
    $modal.removeClass("is-open").attr("aria-hidden", "true");
  }

  // Global modal close handlers (Escape key & backdrop click)
  $(document).on("keydown", function (e) {
    if (e.key === "Escape") {
      $(".modal-overlay.is-open").each(function () {
        closeModal($(this));
      });
    }
  });

  $(document).on("click", ".modal-overlay", function (e) {
    if ($(e.target).is(".modal-overlay")) {
      closeModal($(this));
    }
  });

  $(document).on("click", "[data-close-modal]", function () {
    closeModal($(this).closest(".modal-overlay"));
  });

  window.KipzUtils = {
    STATUS_META: STATUS_META,
    escapeHtml: escapeHtml,
    formatIDR: formatIDR,
    formatDateTime: formatDateTime,
    formatShortDate: formatShortDate,
    initials: initials,
    normalizeStatus: normalizeStatus,
    statusMeta: statusMeta,
    renderStatusBadge: renderStatusBadge,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
  };
})(window, window.jQuery);
