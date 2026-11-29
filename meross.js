/* Meross-Steckdose direkt im WLAN schalten (ohne HomeKit, ohne Server). ES5, läuft auf iOS 15.
   Safari darf von https aus nicht ins Heimnetz (http) senden. Deshalb übernimmt das der Kurzbefehl „Steckdose Schlafzimmer“:
   Er bekommt als Eingabe {"url", "body", "zurueck"}, schickt body per POST an url und öffnet dann zurueck + Antwort.
   Schlüssel (key aus dem Meross-Konto) und IP-Adresse speichert meross-einrichten.html im localStorage. */
(function () {
  // MD5 (für die Meross-Signatur), klein und ohne Abhängigkeiten
  function md5(s) {
    s = unescape(encodeURIComponent(s));
    function add(x, y) { var l = (x & 0xFFFF) + (y & 0xFFFF); return (((x >> 16) + (y >> 16) + (l >> 16)) << 16) | (l & 0xFFFF); }
    function rol(n, c) { return (n << c) | (n >>> (32 - c)); }
    function cmn(q, a, b, x, s, t) { return add(rol(add(add(a, q), add(x, t)), s), b); }
    function ff(a, b, c, d, x, s, t) { return cmn((b & c) | (~b & d), a, b, x, s, t); }
    function gg(a, b, c, d, x, s, t) { return cmn((b & d) | (c & ~d), a, b, x, s, t); }
    function hh(a, b, c, d, x, s, t) { return cmn(b ^ c ^ d, a, b, x, s, t); }
    function ii(a, b, c, d, x, s, t) { return cmn(c ^ (b | ~d), a, b, x, s, t); }
    var n = s.length, x = [], i;
    for (i = 0; i < n; i++) x[i >> 2] |= s.charCodeAt(i) << ((i % 4) * 8);
    x[n >> 2] |= 0x80 << ((n % 4) * 8);
    x[(((n + 8) >> 6) + 1) * 16 - 2] = n * 8;
    for (i = 0; i < x.length; i++) x[i] = x[i] | 0;
    var a = 1732584193, b = -271733879, c = -1732584194, d = 271733878;
    for (i = 0; i < x.length; i += 16) {
      var oa = a, ob = b, oc = c, od = d;
      a = ff(a, b, c, d, x[i], 7, -680876936); d = ff(d, a, b, c, x[i + 1], 12, -389564586); c = ff(c, d, a, b, x[i + 2], 17, 606105819); b = ff(b, c, d, a, x[i + 3], 22, -1044525330);
      a = ff(a, b, c, d, x[i + 4], 7, -176418897); d = ff(d, a, b, c, x[i + 5], 12, 1200080426); c = ff(c, d, a, b, x[i + 6], 17, -1473231341); b = ff(b, c, d, a, x[i + 7], 22, -45705983);
      a = ff(a, b, c, d, x[i + 8], 7, 1770035416); d = ff(d, a, b, c, x[i + 9], 12, -1958414417); c = ff(c, d, a, b, x[i + 10], 17, -42063); b = ff(b, c, d, a, x[i + 11], 22, -1990404162);
      a = ff(a, b, c, d, x[i + 12], 7, 1804603682); d = ff(d, a, b, c, x[i + 13], 12, -40341101); c = ff(c, d, a, b, x[i + 14], 17, -1502002290); b = ff(b, c, d, a, x[i + 15], 22, 1236535329);
      a = gg(a, b, c, d, x[i + 1], 5, -165796510); d = gg(d, a, b, c, x[i + 6], 9, -1069501632); c = gg(c, d, a, b, x[i + 11], 14, 643717713); b = gg(b, c, d, a, x[i], 20, -373897302);
      a = gg(a, b, c, d, x[i + 5], 5, -701558691); d = gg(d, a, b, c, x[i + 10], 9, 38016083); c = gg(c, d, a, b, x[i + 15], 14, -660478335); b = gg(b, c, d, a, x[i + 4], 20, -405537848);
      a = gg(a, b, c, d, x[i + 9], 5, 568446438); d = gg(d, a, b, c, x[i + 14], 9, -1019803690); c = gg(c, d, a, b, x[i + 3], 14, -187363961); b = gg(b, c, d, a, x[i + 8], 20, 1163531501);
      a = gg(a, b, c, d, x[i + 13], 5, -1444681467); d = gg(d, a, b, c, x[i + 2], 9, -51403784); c = gg(c, d, a, b, x[i + 7], 14, 1735328473); b = gg(b, c, d, a, x[i + 12], 20, -1926607734);
      a = hh(a, b, c, d, x[i + 5], 4, -378558); d = hh(d, a, b, c, x[i + 8], 11, -2022574463); c = hh(c, d, a, b, x[i + 11], 16, 1839030562); b = hh(b, c, d, a, x[i + 14], 23, -35309556);
      a = hh(a, b, c, d, x[i + 1], 4, -1530992060); d = hh(d, a, b, c, x[i + 4], 11, 1272893353); c = hh(c, d, a, b, x[i + 7], 16, -155497632); b = hh(b, c, d, a, x[i + 10], 23, -1094730640);
      a = hh(a, b, c, d, x[i + 13], 4, 681279174); d = hh(d, a, b, c, x[i], 11, -358537222); c = hh(c, d, a, b, x[i + 3], 16, -722521979); b = hh(b, c, d, a, x[i + 6], 23, 76029189);
      a = hh(a, b, c, d, x[i + 9], 4, -640364487); d = hh(d, a, b, c, x[i + 12], 11, -421815835); c = hh(c, d, a, b, x[i + 15], 16, 530742520); b = hh(b, c, d, a, x[i + 2], 23, -995338651);
      a = ii(a, b, c, d, x[i], 6, -198630844); d = ii(d, a, b, c, x[i + 7], 10, 1126891415); c = ii(c, d, a, b, x[i + 14], 15, -1416354905); b = ii(b, c, d, a, x[i + 5], 21, -57434055);
      a = ii(a, b, c, d, x[i + 12], 6, 1700485571); d = ii(d, a, b, c, x[i + 3], 10, -1894986606); c = ii(c, d, a, b, x[i + 10], 15, -1051523); b = ii(b, c, d, a, x[i + 1], 21, -2054922799);
      a = ii(a, b, c, d, x[i + 8], 6, 1873313359); d = ii(d, a, b, c, x[i + 15], 10, -30611744); c = ii(c, d, a, b, x[i + 6], 15, -1560198380); b = ii(b, c, d, a, x[i + 13], 21, 1309151649);
      a = ii(a, b, c, d, x[i + 4], 6, -145523070); d = ii(d, a, b, c, x[i + 11], 10, -1120210379); c = ii(c, d, a, b, x[i + 2], 15, 718787259); b = ii(b, c, d, a, x[i + 9], 21, -343485551);
      a = add(a, oa); b = add(b, ob); c = add(c, oc); d = add(d, od);
    }
    var h = "", w = [a, b, c, d];
    for (i = 0; i < 4; i++) for (var j = 0; j < 4; j++) h += ((w[i] >> (j * 8 + 4)) & 15).toString(16) + ((w[i] >> (j * 8)) & 15).toString(16);
    return h;
  }
  function zufall(n, zeichen) { var s = ""; for (var i = 0; i < n; i++) s += zeichen.charAt(Math.floor(Math.random() * zeichen.length)); return s; }
  var SPEICHER = "meross", KURZBEFEHL = "Steckdose Schlafzimmer";
  function laden() { try { return JSON.parse(localStorage.getItem(SPEICHER)) || {}; } catch (e) { return {}; } }
  function speichern(d) { try { localStorage.setItem(SPEICHER, JSON.stringify(d)); } catch (e) {} }
  // Kurzbefehl starten: POST body an url (Header Authorization = auth), danach zurueck + Antwort (Base64) öffnen
  function kurzbefehl(url, body, zurueck, auth) {
    var eingabe = JSON.stringify({ url: url, body: body, zurueck: zurueck, auth: auth || "Basic" });
    location.href = "shortcuts://run-shortcut?name=" + encodeURIComponent(KURZBEFEHL) + "&input=text&text=" + encodeURIComponent(eingabe);
  }
  // AES-256-CBC wie meross_lan (neuere Steckdosen nehmen im WLAN nur verschlüsselte Befehle an):
  // Schlüssel = MD5-Hex von uuid[3:22] + key[1:9] + mac + key[10:28], IV "0000000000000000", mit Nullen aufgefüllt, Base64.
  function bytes(t) { var b = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; }
  function utf8(t) { return bytes(unescape(encodeURIComponent(t))); }
  function b64(b) { b = new Uint8Array(b); var s = ""; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); }
  function unb64(t) { var s = atob(t.replace(/\s/g, "")), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
  var IV = bytes("0000000000000000");
  function aesSchluessel(d) {
    var mac = String(d.mac || "").toLowerCase().replace(/[^0-9a-f]/g, "").replace(/(..)(?!$)/g, "$1:");
    var k = md5(d.uuid.slice(3, 22) + d.key.slice(1, 9) + mac + d.key.slice(10, 28));
    return crypto.subtle.importKey("raw", bytes(k), { name: "AES-CBC" }, false, ["encrypt", "decrypt"]);
  }
  function verschluesseln(d, text) {
    var roh = utf8(text), n = Math.ceil(roh.length / 16) * 16 || 16, buf = new Uint8Array(n);
    buf.set(roh);
    return aesSchluessel(d).then(function (k) { return crypto.subtle.encrypt({ name: "AES-CBC", iv: IV }, k, buf); })
      .then(function (c) { return b64(new Uint8Array(c).slice(0, n)); }); // PKCS7-Block von WebCrypto abschneiden
  }
  function entschluesseln(d, text) {
    var c = unb64(text), letzter = c.slice(c.length - 16), sch;
    return aesSchluessel(d).then(function (k) { sch = k; // gültigen PKCS7-Block anhängen, damit WebCrypto entschlüsselt
      var pad = new Uint8Array(16); for (var i = 0; i < 16; i++) pad[i] = 16;
      return crypto.subtle.encrypt({ name: "AES-CBC", iv: letzter }, k, pad);
    }).then(function (p) {
      var alles = new Uint8Array(c.length + 16); alles.set(c); alles.set(new Uint8Array(p).slice(0, 16), c.length);
      return crypto.subtle.decrypt({ name: "AES-CBC", iv: IV }, sch, alles);
    }).then(function (klar) {
      var b = new Uint8Array(klar), n = b.length; while (n && !b[n - 1]) n--;
      var s = ""; for (var i = 0; i < n; i++) s += String.fromCharCode(b[i]);
      return decodeURIComponent(escape(s));
    });
  }
  // Befehl an die Steckdose (lokal im WLAN): onoff 1 = an, 0 = aus
  function befehl(method, namespace, payload, key) {
    var id = zufall(32, "0123456789abcdef"), ts = Math.floor(Date.now() / 1000);
    return JSON.stringify({ header: { from: "http://dashboard/config", messageId: id, method: method, namespace: namespace,
      payloadVersion: 1, sign: md5(id + key + ts), timestamp: ts }, payload: payload });
  }
  function schalten(onoff, zurueck) {
    var d = laden();
    if (!d.key || !d.ip) return false;
    var text = befehl("SET", "Appliance.Control.ToggleX", { togglex: { channel: 0, onoff: onoff ? 1 : 0 } }, d.key);
    var url = "http://" + d.ip + "/config";
    if (d.uuid && d.mac && window.crypto && crypto.subtle) verschluesseln(d, text).then(function (t) { kurzbefehl(url, t, zurueck); });
    else kurzbefehl(url, text, zurueck);
    return true;
  }
  // Unverschlüsselte Abfrage (GET geht laut Erfahrung auch bei neuer Firmware im Klartext)
  function abfragen(namespace, zurueck) {
    var d = laden();
    if (!d.key || !d.ip) return false;
    kurzbefehl("http://" + d.ip + "/config", befehl("GET", namespace, {}, d.key), zurueck);
    return true;
  }
  // Anfragen an die Meross-Cloud (signiert wie die App)
  function cloudBody(daten) {
    var params = btoa(unescape(encodeURIComponent(JSON.stringify(daten))));
    var nonce = zufall(16, "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"), ts = Date.now();
    return JSON.stringify({ params: params, sign: md5("23x17ahWarFH6w29" + ts + nonce + params), timestamp: ts, nonce: nonce });
  }
  // Login (einmalig, um Schlüssel und Token zu holen); Passwort wird als MD5 geschickt wie in der App
  function loginBody(mail, passwort, mfa) {
    var daten = { email: mail, password: md5(passwort), accountCountryCode: "de", encryption: 1, agree: 0,
      mobileInfo: { deviceModel: "iPad", mobileOsVersion: "15", mobileOs: "iOS", uuid: zufall(32, "0123456789abcdef"), carrier: "" } };
    if (mfa) daten.mfaCode = mfa;
    return cloudBody(daten);
  }
  window.Meross = { md5: md5, laden: laden, speichern: speichern, kurzbefehl: kurzbefehl, befehl: befehl, schalten: schalten, abfragen: abfragen, loginBody: loginBody, cloudBody: cloudBody, verschluesseln: verschluesseln, entschluesseln: entschluesseln };
})();
