$(function () {
  "use strict";

  var $form = $("#login-form");
  var $email = $("#login-email");
  var $password = $("#login-password");
  var $submit = $("#login-submit");
  var $error = $("#login-error");

  function showError(msg) {
    $error.text(msg).removeClass("hidden");
  }

  function clearError() {
    $error.addClass("hidden").text("");
  }

  // If user already has an active session, redirect directly
  KipzApi.get("/api/auth/me", null, { skipAuthRedirect: true }).done(function (res) {
    if (res && res.user) {
      window.location.href = res.user.role === "PRODUKSI" ? "/produksi" : "/";
    }
  });

  // Quick demo credential fill
  $(".js-quick-fill").on("click", function () {
    clearError();
    $email.val($(this).data("email"));
    $password.val($(this).data("pass"));
    $email.trigger("focus");
  });

  $form.on("submit", function (e) {
    e.preventDefault();
    clearError();

    var emailVal = String($email.val() || "").trim();
    var passVal = String($password.val() || "");

    if (!emailVal || !passVal) {
      showError("Email dan password wajib diisi.");
      return;
    }

    $submit.prop("disabled", true).text("Memverifikasi...");

    KipzApi.post("/api/auth/login", { email: emailVal, password: passVal }, { skipAuthRedirect: true })
      .done(function (res) {
        KipzUtils.toast("Login berhasil, mengalihkan...", "success");
        window.location.href = (res && res.redirectTo) || "/";
      })
      .fail(function (err) {
        showError(err.message || "Email atau password tidak sesuai.");
        $submit.prop("disabled", false).text("Masuk ke Sistem");
      });
  });
});
