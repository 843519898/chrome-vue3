/*global chrome*/
import { apiRequest } from '@/api'
import CryptoJS from 'crypto-js'
// manifest.json的Permissions配置需添加declarativeContent权限
chrome.runtime.onInstalled?.addListener(function () {
    // 默认先禁止Page Action。如果不加这一句，则无法生效下面的规则
    chrome.action.disable()
    chrome.declarativeContent.onPageChanged.removeRules(undefined, () => {
        // 设置规则
        let rule = {
            // 运行插件运行的页面URL规则
            conditions: [
                new chrome.declarativeContent.PageStateMatcher({
                    pageUrl: {
                        // 适配所有域名以“www.”开头的网页
                        // hostPrefix: 'www.'
                        // 适配所有域名以“.element-plus.org”结尾的网页
                        // hostSuffix: '.element-plus.org',
                        // 适配域名为“element-plus.org”的网页
                        hostEquals: 'element-plus.org',
                        // 适配https协议的网页
                        // schemes: ['https'],
                    },
                }),
            ],
            actions: [new chrome.declarativeContent.ShowAction()],
        }
        // 整合所有规则
        const rules = [rule]
        // 执行规则
        chrome.declarativeContent.onPageChanged.addRules(rules)
    })
})

function isArray(variable) {
    return Array.isArray(variable);
}

chrome.runtime.onMessage.addListener(async function(request, sender, sendResponse) {
    try {
        if (request.action === 'goStartRun') {
            const isHasYtt = request.data?.isHasYtt ?? false
            const isHasDdd = request.data?.isHasDdd ?? false
            const isHasYunYuanSu = request.data?.isHasYunYuanSu ?? false
            const goods = request.data?.goods
            const sign = request.data?.sign
            const xunRes = await getXunDetail(goods.product_id, sign)
            const xunyu = xunRes?.data?.list[0] ?? {}
            const xunyuLink = await getXunYuLink(goods.product_id, xunyu?.id, sign)

            // 判断是否采猿推推佣金
            let ytt = {}
            if (isHasYtt) {
                const yuantuituiRes = await getYttDetail(goods.product_id)
                if (yuantuituiRes?.data?.length > 0) {
                    ytt = await getYttLinkDetail(yuantuituiRes?.data[0]?.pid ?? '')
                }
            }
            // 判断是否采达多多佣金
            let daDuoDuo = {}
            if (isHasDdd) {
                daDuoDuo = await getdaDuoDuoDetail(goods.product_id, request.data?.daduoduo_sign)
            }

            const cxRes = await getChanxuanDetail(goods.product_id)
            const dlbRes = await getDlbDetail(goods.product_id)
            let dlb = {}
            if (isArray(dlbRes?.data?.list) && dlbRes?.data?.list.length > 0) {
                dlb = dlbRes?.data?.list[0] ?? {}
            }
            if (!dlbRes?.data || !xunRes?.data || !cxRes?.data) {
                sendResponse({
                    product_id: ''
                })
            }
            const daDuoDuo_ratio = daDuoDuo?.data?.jxData?.activityCosRate == '-' ? 0 : daDuoDuo?.data?.jxData?.activityCosRate - 0

            // 获取云元素佣金
            let yys = {}
            if (isHasYunYuanSu) {
                yys = await getYunYuanSuDetail(goods.product_id)
            }

            if (cxRes?.data?.jx_status !== 2) {
                let type = 1
                if (xunyu?.ratioNum || dlb?.commission_rate || ytt?.kol_cos_ratio || daDuoDuo_ratio || yys?.data?.commissionRate) {
                    type = 3
                }
                await getComparePluginRecord(goods?.product_id, type)
            } else if ((cxRes?.data?.activity_cos_ratio < xunyu?.ratioNum - 0 || cxRes?.data?.activity_cos_ratio < dlb?.commission_rate / 100 || cxRes?.data?.activity_cos_ratio < ytt?.kol_cos_ratio || cxRes?.data?.activity_cos_ratio < daDuoDuo_ratio || cxRes?.data?.activity_cos_ratio < yys?.data?.commissionRate)) {
                await getComparePluginRecord(goods?.product_id, 4)
            } else if ((cxRes?.data?.common_cos_ratio < xunyu?.ratioNum - 0 || cxRes?.data?.common_cos_ratio < dlb?.commission_rate / 100 || cxRes?.data?.common_cos_ratio < ytt?.kol_cos_ratio || cxRes?.data?.common_cos_ratio < daDuoDuo_ratio || cxRes?.data?.common_cos_ratio < yys?.data?.commissionRate)) {
                await getComparePluginRecord(goods?.product_id, 2)
            }

            getComparePluginRecordV2(`pid=${goods?.product_id}&xunyu_ratio=${xunyu?.ratioNum - 0 ?? 0}&cx_ratio=${cxRes?.data?.jx_status === 2 ? cxRes?.data?.activity_cos_ratio : 0}&dlb_ratio=${dlb?.commission_rate / 100 || 0}&ytt_ratio=${ytt?.kol_cos_ratio ?? 0}&daDuoDuo_ratio=${daDuoDuo_ratio ?? 0}&woniu_ratio=${yys?.data?.commissionRate ?? 0}`, true)
            sendResponse({
                title: goods?.base_product_info?.title,
                product_id: goods?.product_id,
                price: goods?.base_product_info?.price,
                monthly_sale: goods?.business_operation_info?.monthly_sale,
                xunyu_url: xunyuLink?.data?.link ?? '',
                xunyu_ratio: xunyu?.ratioNum - 0 ?? 0,
                jx_status: cxRes?.data?.jx_status ?? 0,
                cos_ratio: cxRes?.data?.cos_ratio ?? 0,
                cx_url: cxRes?.data?.url ?? '',
                cx_ratio: cxRes?.data?.jx_status === 2 ? cxRes?.data?.activity_cos_ratio : 0,
                dlb_ratio: dlb?.commission_rate / 100 ?? 0,
                dlb_url: dlb?.url ?? '',
                url: goods?.base_product_info?.detail_url ?? '',
                ytt_ratio: ytt?.kol_cos_ratio ?? 0,
                ytt_url: ytt?.url ?? '',
                daDuoDuo_ratio: daDuoDuo_ratio ?? '',
                daDuoDuo_url: daDuoDuo?.data?.jxData?.activityUrl ?? '',
                yunYuanSu_ratio: yys?.data?.commissionRate ?? '',
                yunYuanSu_url: yys?.data?.promotionLink ?? '',
                categoryName: goods?.base_product_info?.new_category_id?.trade_name
            })
        }

        if (request.action === 'goStartRunExcel') {
            const product_id = request.data?.goods
            const sign = request.data?.sign

            // const xunRes = await getXunDetail(product_id, sign)
            // let xunyu = {}
            // if (isArray(xunRes?.data?.list) && xunRes?.data?.list.length > 0) {
            //     xunyu = xunRes?.data?.list[0] ?? {}
            // }

            // 判断是否采猿推推佣金
            // let ytt = {}
            // const yuantuituiRes = await getYttDetail(product_id)
            // if (isArray(yuantuituiRes?.data) && yuantuituiRes?.data?.length > 0) {
            //     ytt = await getYttLinkDetail(yuantuituiRes?.data[0]?.pid ?? '')
            // }
            // 判断是否采达多多佣金
            let daDuoDuo = {}
            daDuoDuo = await getdaDuoDuoDetail(product_id, request.data?.daduoduo_sign)
            const cxRes = await getChanxuanDetail(product_id, true)
            // const dlbRes = await getDlbDetail(product_id)
            // let dlb = {}
            // if (isArray(dlbRes?.data?.list) && dlbRes?.data?.list.length > 0) {
            //     dlb = dlbRes?.data?.list[0] ?? {}
            // }
            const daDuoDuo_ratio = daDuoDuo?.data?.jxData?.activityCosRate == '-' ? 0 : daDuoDuo?.data?.jxData?.activityCosRate - 0
            sendResponse({
                product_id: product_id,
                // xunyu_ratio: xunyu?.ratioNum - 0 ?? 0,
                jx_status: cxRes?.data?.jx_status ?? 0,
                cos_ratio: cxRes?.data?.cos_ratio ?? 0,
                common_cos_ratio: cxRes?.data?.common_cos_ratio,
                cx_ratio: cxRes?.data?.jx_status === 2 ? cxRes?.data?.activity_cos_ratio : 0,
                // dlb_ratio: dlb?.commission_rate / 100 ?? '',
                // ytt_ratio: ytt?.kol_cos_ratio ?? '',
                daDuoDuo_ratio: daDuoDuo_ratio ?? ''
            })
        }
    } catch (e) {
        console.log(e)
    }
})

const getXunDetail = async(product_id = '', sign = '') => {
    return new Promise(async (resolve) => {
        const url = `https://api.xunyuyx.com/xunyu/mini/item/list?wp=&sort=6&cid=&itemSource=&timeType=&channel=0&checked=&sign=&keyword=${product_id}&t=${Math.floor(Date.now())}`
        const myHeaders = new Headers();
        myHeaders.append("content-type", "application/json");
        myHeaders.append("sercet", generateSecret(url));
        myHeaders.append("version", '2.0.1');
        const requestOptions = {
            method: "GET",
            headers: myHeaders,
            redirect: "follow"
        };
        fetch(url, requestOptions).then(response => response.json())
          .then(data => {
              resolve(data);
          }).catch(err => {
            resolve(err)
        })
    })
}

const getYttDetail = async(product_id = '') => {
    return new Promise(async (resolve) => {
        const url = `https://yttcms-api.yuantuitui.com/api/publicproduct/list?page=1&limit=15&sort=0&sort_field=`
        const jsonData = {
            product_sales: {
                product_sales: 0
            },
            sales_type: 1,
            lv1: [],
            lv2: [],
            keyword: product_id,
            code: `${Date.now().toString(36).substr(-6)}-${Math.random().toString(36).substring(2)}`
        }

        const myHeaders = new Headers();
        myHeaders.append("content-type", "application/json");
        const requestOptions = {
            method: "POST",
            headers: myHeaders,
            redirect: "follow",
            body: JSON.stringify(jsonData)
        };
        fetch(url, requestOptions).then(response => response.json())
          .then(data => {
              resolve(JSON.parse(N1('/api/publicproduct/list', data.data.result)))
          }).catch(err => {
            resolve(err)
        })
    })
}

const getdaDuoDuoDetail = async(product_id = '', daduoduo_sign = '') => {
    return new Promise(async (resolve) => {
        const url = `https://zx.daduoduo.com/ajax/dyGoodsDetailAjax.ashx?action=GetGoodDetail&goodId=${product_id}&fromZx=1&appType=2`
        const myHeaders = new Headers();
        myHeaders.append("content-type", "application/json");
        myHeaders.append("Authtoken", daduoduo_sign);
        const requestOptions = {
            method: "POST",
            headers: myHeaders,
            redirect: "follow"
        };
        fetch(url, requestOptions).then(response => response.json())
          .then(data => {
              resolve(data)
          }).catch(err => {
            resolve(err)
        })
    })
}

const getYttLinkDetail = async(pid = '') => {
    return new Promise(async (resolve) => {
        const url = `https://yttcms-api.yuantuitui.com/api/product/detail`
        const jsonData = {
            paid: pid,
            product_type: '1'
        }

        const myHeaders = new Headers();
        myHeaders.append("content-type", "application/json");
        const requestOptions = {
            method: "POST",
            headers: myHeaders,
            redirect: "follow",
            body: JSON.stringify(jsonData)
        };
        fetch(url, requestOptions).then(response => response.json())
          .then(data => {
              resolve(JSON.parse(N1('/api/product/detail', data.data.result)));
          }).catch(err => {
            resolve(err)
        })
    })
}

// 获取寻鱼链接
const getXunYuLink = async(product_id = '', id = '', sign = '') => {
    return new Promise(async (resolve) => {
        const url = ` https://api.xunyuyx.com/xunyu/mini/item/getLink?id=${id}&dyeCode=&pub=&itemId=${product_id}&sign=${sign}&t=${Math.floor(Date.now())}`
        const myHeaders = new Headers()
        myHeaders.append("content-type", "application/json");
        myHeaders.append("sercet", generateSecret(url));
        myHeaders.append("version", '2.0.1');
        const requestOptions = {
            method: "GET",
            headers: myHeaders,
            redirect: "follow"
        };
        fetch(url, requestOptions).then(response => response.json())
          .then(data => {
              resolve(data);
          }).catch(err => {
            resolve(err)
        })
    })
}

const getChanxuanDetail = async(product_id = '', isStage = false) => {
    const myHeaders = new Headers()
    myHeaders.append("content-type", "application/json")
    myHeaders.append("version", "2.0.1");
    const requestOptions = {
        method: "GET",
        headers: myHeaders,
        redirect: "follow"
    };
    return new Promise(async (resolve) => {
        fetch(`${isStage ? 'https://cmm-jingxuan-stage-api.cds8.cn' : 'https://api-service.chanxuan.com'}/v1/comparePlugin/goodInfo?tag=${true}&pid=` + product_id, requestOptions).then(response => response.json())
          .then(data => {
              resolve(data);
          }).catch(err => {
            resolve(err)
        })
    })
}

const getDlbDetail = async(product_id = '') => {
    return new Promise(async (resolve) => {
        fetch(`https://apiv2.doulaoban.com/xpin/v1/activity_promotion/promotion_list?offset=0&order_key=published_at&order_value=desc&cat_id=-1&send_sample_speed=-1&day_yield_max=10000&now_stock=&day_send_max=&price_min=&price_max=&query_type=title&order_text=%E4%B8%8A%E6%96%B0%E6%97%B6%E9%97%B4&page_method=2&product_main_type=-1&tags=-1&category_id=-1&has_douin_goods_tag=-1&is_assured=&has_shop_brand_tag=&has_sxt=&catId=-1&q=${product_id}&shop_product_score=0&page=1&paginate=30`, {
            contentType: "application/json",
        }).then(response => response.json())
          .then(data => {
              resolve(data)
          }).catch(err => {
            resolve(err)
        })
    })
}

const getComparePluginRecordV2 = async(params, tag = false) => {
    const myHeaders = new Headers()
    myHeaders.append("content-type", "application/json")
    myHeaders.append("version", "2.0.1")
    const requestOptions = {
        method: "GET",
        headers: myHeaders,
        redirect: "follow"
    };
    return new Promise(async (resolve) => {
        fetch(`https://api-service.chanxuan.com/v1/comparePlugin/recordV2?${params}&tag=${tag}`, requestOptions).then(response => response.json())
          .then(data => {
              resolve(data);
          })
    })
}

const getComparePluginRecord = async(product_id = '', type = 1) => {
    const myHeaders = new Headers()
    myHeaders.append("content-type", "application/json")
    myHeaders.append("version", "2.0.1")
    const requestOptions = {
        method: "GET",
        headers: myHeaders,
        redirect: "follow"
    };
    return new Promise(async (resolve) => {
        fetch(`https://api-service.chanxuan.com/v1/comparePlugin/record?pid=${product_id}&type=${type}`, requestOptions).then(response => response.json())
          .then(data => {
              resolve(data);
          })
    })
}

// 获取云元素佣金
const getYunYuanSuDetail = async(product_id = '') => {
    const myHeaders = new Headers()
    myHeaders.append("content-type", "application/json")
    myHeaders.append("version", "2.0.1")
    myHeaders.append("Authorization", "Bearer 0UeHzhOi")
    const requestOptions = {
        method: "GET",
        headers: myHeaders,
        redirect: "follow"
    };
    return new Promise(async (resolve) => {
        fetch(`http://yongjin.changtang88.com:8080/api/CommissionAPI/GetCommission?id=${product_id}`, requestOptions).then(response => response.json())
          .then(data => {
              resolve(data);
          })
    })
}
chrome.runtime.onMessage.addListener(async function(request, sender, sendResponse) {
    if (request.action === 'goOnLoginXunYu') {
        const res = await getLoginXunYu(request.data.phone, request.data.password)
        sendResponse(res)
    }
})

chrome.runtime.onMessage.addListener(async function(request, sender, sendResponse) {
    if (request.action === 'goOnLoginDaDuoDuo') {
        const res = await getLoginDaDuoDuo(request.data.phone, request.data.password)
        sendResponse(res)
    }
})

const getLoginDaDuoDuo = async(phone = '', password = '') => {
    return new Promise(async (resolve) => {
        const requestOptions = {
            method: "GET",
            redirect: "follow"
        };
        fetch(`https://zx.daduoduo.com/ajax/dyUserHandler.ashx?action=LoginForName&mobile=${phone}&password=${password}&fromZx=1&appType=2`, requestOptions)
          .then(response => response.json())
          .then(data => {
              resolve(data)
          }).catch(err => {
            resolve(err)
        })
    })
}

// 寻鱼登录接口
const getLoginXunYu = async(phone = '', password = '') => {
    return new Promise(async (resolve) => {
        const myHeaders = new Headers();
        myHeaders.append("Host", "api.xunyuyx.com");
        myHeaders.append("version", "1.0.0");
        myHeaders.append("sercet", generateSecret(`https://api.xunyuyx.com/xunyu/mini/login?loginMethod=2&password=${password}&verificationCode=&phone=${phone}&ad_id=&creative_id=&advertiser_id=&request_id=&clue_token=&miniType=&sign=&t=${Math.floor(Date.now() / 1000)}`))
        myHeaders.append("xweb_xhr", "1");
        myHeaders.append("User-Agent", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/107.0.0.0 Safari/537.36 MicroMessenger/6.8.0(0x16080000) NetType/WIFI MiniProgramEnv/Mac MacWechat/WMPF MacWechat/3.8.7(0x13080710) XWEB/1191");
        myHeaders.append("sign", "");
        myHeaders.append("Accept", "*/*");
        myHeaders.append("Sec-Fetch-Site", "cross-site");
        myHeaders.append("Sec-Fetch-Mode", "cors");
        myHeaders.append("Sec-Fetch-Dest", "empty");
        myHeaders.append("Referer", "https://servicewechat.com/wx6f0a37bbe8552bdf/93/page-frame.html");
        myHeaders.append("Accept-Language", "zh-CN,zh;q=0.9");
        myHeaders.append("Content-Type", "application/x-www-form-urlencoded");
        myHeaders.append("Cookie", "acw_tc=ac11000117270838767988907ece9d538c15609e5af201bb9c45c50af4a8e4; aliyungf_tc=da0d2ee4afae0aff9d20c9787e3e23f429f5586b3374b83ae971a7b5f2b4ff7a");

        const urlencoded = new URLSearchParams();
        urlencoded.append("loginMethod", "2");
        urlencoded.append("password", password);
        urlencoded.append("verificationCode", "");
        urlencoded.append("phone", phone);
        urlencoded.append("ad_id", "");
        urlencoded.append("creative_id", "");
        urlencoded.append("advertiser_id", "");
        urlencoded.append("request_id", "");
        urlencoded.append("clue_token", "");
        urlencoded.append("miniType", "");
        urlencoded.append("sign", "");
        urlencoded.append("t", Math.floor(Date.now() / 1000))

        const requestOptions = {
            method: "POST",
            headers: myHeaders,
            body: urlencoded,
            redirect: "follow"
        };
        fetch(`https://api.xunyuyx.com/xunyu/mini/login`, requestOptions)
        .then(response => response.json())
          .then(data => {
              resolve(data)
          }).catch(err => {
            resolve(err)
        })
    })
}

function generateSecret(urlStr) {
    const l = "mq2lnD3jG%9CfP8Ag*u2HzKJQUYe40sV";
    const url = new URL(urlStr);
    const queryParams = url.searchParams;

    const s1 = {};
    queryParams.forEach((value, key) => {
        s1[key] = value;
    });

    const keys = Object.keys(s1).sort();

    let a = "";
    keys.forEach((k) => {
        a += k + s1[k];
    });

    // 拼接固定字符串
    const aStr = l + a + l;

    // 计算 MD5
    const hash = CryptoJS.MD5(aStr);
    const res = hash.toString(CryptoJS.enc.Hex).substring(8, 24);

    return res;
}

const N1 = (e, t) => {
    const o = F1(e).repeat(3)
      , r = o.slice(0, 16)
      , n = o.slice(12, 28)
      , l = CryptoJS.enc.Utf8.parse(r)
      , s = CryptoJS.enc.Utf8.parse(n);
    return CryptoJS.AES.decrypt(t, l, {
        iv: s,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
    }).toString(CryptoJS.enc.Utf8)
}

const F1 = (e) => {
    return CryptoJS.enc.Base64.stringify(CryptoJS.enc.Utf8.parse(e))
}

chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
    // 接收来自content script的消息，requset里不允许传递function和file类型的参数
    chrome.tabs.query({ currentWindow: true, active: true }, function (tabs) {
        const { contentRequest } = request
        // 接收来自content的api请求
        if (contentRequest === 'apiRequest') {
            let { config } = request
            // API请求成功的回调
            config.success = (data) => {
                data.result = 'succ'
                sendResponse(data)
            }
            // API请求失败的回调
            config.fail = (msg) => {
                sendResponse({
                    result: 'fail',
                    msg,
                })
            }
            // 发起请求
            apiRequest(config)
        }
    })
    return true
})

function wait(t) {
    return new Promise((e) => {
        setTimeout(e, t);
    });
}

// chrome.webRequest.onCompleted.addListener(
//   function(details) {
//       console.log(details, 'details')
//       chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
//           if (tabs && tabs.length > 0) {
//               // 获取当前标签页的信息
//               var tab = tabs[0];
//
//               // 在这里可以继续处理标签页信息，比如发送消息给内容脚本
//               chrome.tabs.sendMessage(tab.id, { action: 'get_response_data' }, function(response) {
//                   // console.log('URL requested: ' + details.url);
//                   // console.log('Response data: ' + response);
//                   // 在这里可以对响应数据进行处理
//               });
//           }
//       });
//   },
//   {urls: ["<all_urls>"]},
//   ["responseHeaders"]
// );

