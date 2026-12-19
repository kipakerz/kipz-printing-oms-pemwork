(function (window, $) {
  "use strict";

  function request(method, url, payload, options) {
    var opts = options || {};
    var ajaxConfig = {
      url: url,
      method: method,
      dataType: "json",
      xhrFields: { withCredentials: true },
    };

    if (payload !== undefined && payload !== null) {
      if (method === "GET") {
        ajaxConfig.data = payload;
      } else {
        ajaxConfig.contentType = "application/json; charset=utf-8";
        ajaxConfig.data = JSON.stringify(payload);
      }
    }

    var deferred = $.Deferred();

    $.ajax(ajaxConfig)
      .done(function (data) {
        deferred.resolve(data);
      })
      .fail(function (xhr) {
        var errMsg =
          (xhr.responseJSON && xhr.responseJSON.error) ||
          "Gagal terhubung ke server (HTTP " + xhr.status + ")";

        if (xhr.status === 401 && !opts.skipAuthRedirect && window.location.pathname !== "/login") {
          window.location.href = "/login";
          return;
        }

        deferred.reject({ status: xhr.status, message: errMsg, raw: xhr.responseJSON });
      });

    return deferred.promise();
  }

  window.KipzApi = {
    get: function (url, params, opts) {
      return request("GET", url, params, opts);
    },
    post: function (url, body, opts) {
      return request("POST", url, body, opts);
    },
    patch: function (url, body, opts) {
      return request("PATCH", url, body, opts);
    },
    del: function (url, opts) {
      return request("DELETE", url, null, opts);
    },
  };
})(window, window.jQuery);
