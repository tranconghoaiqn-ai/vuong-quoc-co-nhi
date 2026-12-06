"use strict";
/* ================= backup: export and import the progress file (parent corner) ================= */
function backupNote(vi, en, bad) { const n = $("backupNote"); n.textContent = vi + " · " + en; n.style.color = bad ? "#b3261e" : ""; n.style.opacity = 1; }
$("exportBtn").onclick = () => {
  try {
    const file = ProfileIO.makeExport(DATA, APP.version), name = ProfileIO.fileName();
    const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 1)], { type: "application/json" }));
    const a = el("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    backupNote("Đã tạo file " + name + ". Hãy cất file này vào Drive hoặc gửi sang máy kia.", "Saved " + name + ".");
  } catch (e) { backupNote("Không xuất được file.", "Could not export.", true); }
};
$("importBtn").onclick = () => { $("importFile").value = ""; $("importFile").click(); };
$("importFile").onchange = async e => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  let text = ""; try { text = await f.text(); } catch (err) { return backupNote("Không đọc được file.", "Could not read the file.", true); }
  const r = ProfileIO.parseImport(text);
  if (!r.ok) {
    const why = { json: ["File bị hỏng hoặc không phải file tiến độ.", "Not a progress file."], format: ["Đây không phải file tiến độ của Vương Quốc Cờ Nhí.", "Not a Tiny Chess Kingdom progress file."],
      newer: ["File này được tạo từ phiên bản game mới hơn. Hãy cập nhật game trước.", "Made by a newer version. Update the game first."], profiles: ["File không có hồ sơ nào hợp lệ.", "No valid profiles in the file."] }[r.error];
    return backupNote(why[0], why[1], true);
  }
  try { localStorage.setItem("coNhi.beforeImport", JSON.stringify(DATA)); } catch (err) {}
  const before = DATA.profiles.length;
  DATA = ProfileIO.mergeData(DATA, r.data);
  DATA.settings = Object.assign({}, DEF, DATA.settings);
  if (!me() && DATA.profiles.length) curId = DATA.profiles[0].id;
  save(); refreshText();
  const added = DATA.profiles.length - before;
  backupNote("Đã nhập xong: " + r.data.profiles.length + " hồ sơ trong file, thêm mới " + added + ".", "Imported " + r.data.profiles.length + " profiles, " + added + " new.");
  openParent();
};
