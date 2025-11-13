let token = "";
let shopId = "";

(function() {
  // $.ajax({
  //   type: "get",
  //   url: `https://zx.daduoduo.com/ajax/dyGoodsDetailAjax.ashx?action=GetGoodDetail&goodId=3681232820694548942&fromZx=1&appType=2`,
  //   contentType: "application/json",
  //   dataType: "json",
  //   async: false,
  //   headers: {
  //     "content-type": "application/json",
  //   },
  //   success: (result) => {
  //     console.log(result, 'resultresultresult')
  //   },
  // });

  function addXMLRequestCallback(callback) {
    var oldSend, i;
    console.log(XMLHttpRequest, 'XMLHttpRequest')
    if (XMLHttpRequest.callbacks) {
      XMLHttpRequest.callbacks.push(callback);
    } else {
      XMLHttpRequest.callbacks = [callback];
      oldSend = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.send = function () {
        for (i = 0; i < XMLHttpRequest.callbacks.length; i++) {
          XMLHttpRequest.callbacks[i](this);
        }
        oldSend.apply(this, arguments);
      };
    }
  }

  async function postData(url = "", data = {}) {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        token: token,
        shopId: shopId,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  }

  addXMLRequestCallback(function (xhr) {
    xhr.addEventListener("load", function () {
      if (xhr.readyState == 4 && xhr.status == 200) {
        if (xhr.responseURL.indexOf("/selection_cart_pc_api/card/m_get_card") > -1) {
          const querty = getUrlParams(xhr.responseURL);
          if (querty.status == 0) return;
          let { data } = JSON.parse(xhr.response);
          window.postMessage({
            action: 'onGetGoodsCarList',
            data: {
              list: data?.cart_view_card[0]?.cards ?? []
            }
          }, '*');
        }
      }
    });
  });
})();

function getUrlParams(url) {
  let params = {};
  function urlDecode(str) {
    return decodeURIComponent(
      String(str)
        .replace(/%(?![\da-f]{2})/gi, () => {
          return "%25";
        })
        .replace(/\+/g, "%20")
    );
  }
  url.replace(/[?&]+([^=&]+)=([^&]*)/gi, (str, key, value) => {
    params[key] = urlDecode(value);
  });
  return params;
}
