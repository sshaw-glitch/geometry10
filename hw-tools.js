/* Homework tools shared by the Geometry assignment pages.
   - HW.saveBox(...)  : "Switching computers?" box — save / load unfinished work with a name + 4-digit PIN
                        (kept in the Drafts tab of the Geometry sheet).
   - HW.email(...)    : emails a copy of a submitted page to the teacher.
   - HW.emailBody(...): builds that email from the results the page sends to the sheet.
   Both go through the "Geometry Homework Email" Apps Script web app. */
window.HW = (function () {
  var URL = "https://script.google.com/macros/s/AKfycbxGZrKq9iwjxFt5f_Ts2vhju4461rer0DJv8l5EZ54XlhbSbD6IMf9SvsweC_Wq5kZMQw/exec";
  var LIVE = /github\.io$/.test(location.hostname);   // preview copies don't send anything

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function post(o, readable) {
    var opt = { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(o) };
    if (!readable) opt.mode = "no-cors";
    return fetch(URL, opt);
  }

  function email(subject, html) {
    if (!LIVE) return;
    post({ subject: String(subject).slice(0, 200), html: html }).catch(function () {});
  }

  // b = the body the page sends to the sheet: { tab, name, answers[], correct[], work[], score, total, minutes }
  function emailBody(b, labels, key) {   // key (optional): the correct answer for each row
    var td = 'style="border:1px solid #ccc;padding:6px;vertical-align:top"';
    var rows = (b.answers || []).map(function (a, i) {
      var c = b.correct ? b.correct[i] : null;
      var mark = c === true ? "✓" : c === false ? "✗" : "✎ grade", color = c === true ? "#1a7f37" : c === false ? "#c62828" : "#8a6d00";
      return "<tr><td " + td + "><b>" + esc(labels ? labels[i] : i + 1) + "</b></td><td style=\"border:1px solid #ccc;padding:6px;vertical-align:top;color:" + color + "\"><b>" + mark + "</b></td><td " + td + ">" + esc(a) + "</td>" + (key ? "<td " + td + ">" + esc(key[i] == null ? "" : key[i]) + "</td>" : "") + "<td " + td + ">" + esc((b.work || [])[i] || "").replace(/\n/g, "<br>") + "</td></tr>";
    }).join("");
    return '<div style="font-family:Arial,sans-serif;font-size:14px"><h2 style="margin:0">' + esc(b.tab) + "</h2><p><b>" + esc(b.name) + "</b>" +
      (b.total != null ? " · Score: <b>" + esc(b.score) + " / " + esc(b.total) + "</b>" : "") + (b.minutes != null ? " · " + esc(b.minutes) + " min active" : "") + "</p>" +
      '<table style="border-collapse:collapse;width:100%"><tr><th ' + td + ">#</th><th " + td + ">Result</th><th " + td + ">" + (key ? "Student's answer</th><th " + td + ">Correct answer" : "Answer") + "</th><th " + td + ">Work</th></tr>" + rows + "</table></div>";
  }

  // opt: { key: localStorage key of the page's saved state, tab: assignment name, name: the name <input>,
  //        after: element to put the box after, done: function () -> true once submitted }
  function saveBox(opt) {
    if (opt.done && opt.done()) return;
    var box = document.createElement("div");
    box.className = "card who"; box.id = "cloud";
    box.innerHTML = '<label for="hwpin">Switching computers? Make up a 4-digit PIN, then click <b>Save my work</b>. On the other computer, type the same name and PIN and click <b>Load my work</b>.</label>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:6px"><input id="hwpin" type="text" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="PIN" style="max-width:110px">' +
      '<button class="btn ghost" id="hwsave" type="button">Save my work</button><button class="btn ghost" id="hwload" type="button">Load my work</button></div>' +
      '<span class="msg" id="hwmsg" role="status"></span>';
    opt.after.parentNode.insertBefore(box, opt.after.nextSibling);
    var pin = box.querySelector("#hwpin"), msg = box.querySelector("#hwmsg");
    function call(action, extra) {
      var nm = opt.name.value.trim(), pv = pin.value.trim();
      if (!nm) { msg.textContent = "Type your name first."; opt.name.focus(); return null; }
      if (!/^\d{4}$/.test(pv)) { msg.textContent = "Your PIN must be 4 digits."; pin.focus(); return null; }
      if (!LIVE) { msg.textContent = "Saving to another computer only works on the class website."; return null; }
      var o = { action: action, tab: opt.tab, name: nm, pin: pv }; for (var k in extra) o[k] = extra[k];
      msg.textContent = action === "saveDraft" ? "Saving…" : "Loading…";
      return post(o, true).then(function (r) { return r.json(); }).catch(function () { return { ok: false, error: "Could not reach the server. Check your internet." }; });
    }
    box.querySelector("#hwsave").addEventListener("click", function () {
      if (opt.done && opt.done()) { msg.textContent = "You already submitted this homework."; return; }
      var data = null; try { data = localStorage.getItem(opt.key); } catch (e) {}
      if (!data) { msg.textContent = "Answer something first, then save."; return; }
      var p = call("saveDraft", { data: data }); if (!p) return;
      p.then(function (r) { msg.textContent = r.ok ? "Saved at " + new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + ". Remember your PIN." : r.error; });
    });
    box.querySelector("#hwload").addEventListener("click", function () {
      var p = call("loadDraft", {}); if (!p) return;
      p.then(function (r) {
        if (!r.ok) { msg.textContent = r.error; return; }
        try { JSON.parse(r.data); localStorage.setItem(opt.key, r.data); location.reload(); }
        catch (e) { msg.textContent = "The saved work could not be read."; }
      });
    });
  }

  return { email: email, emailBody: emailBody, saveBox: saveBox, esc: esc };
})();
