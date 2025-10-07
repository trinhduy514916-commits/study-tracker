// ===== Trợ lý học tập – bản đã sửa hoàn chỉnh =====
document.addEventListener("DOMContentLoaded", () => {
  // ---- Lấy phần tử
  const btnStart   = document.getElementById("btnStart");
  const btnPause   = document.getElementById("btnPause");
  const btnEnd     = document.getElementById("btnEnd");
  const topicInput = document.getElementById("topicInput");
  const chartEl    = document.getElementById("weeklyChart");
  const historyEl  = document.getElementById("historyBody");

  // ---- Chẩn đoán nhanh nếu thiếu ID
  function must(el, name){
    if(!el) console.error(`[LỖI] Không tìm thấy #${name}. Kiểm tra lại ID trong HTML!`);
  }
  must(btnStart,"btnStart"); must(btnPause,"btnPause"); must(btnEnd,"btnEnd");
  must(topicInput,"topicInput"); must(chartEl,"weeklyChart"); must(historyEl,"historyBody");

  // ---- Biến trạng thái
  let startTime = null;       // mốc bắt đầu của lần chạy hiện tại
  let elapsedMs = 0;          // thời gian tích lũy qua các lần tạm dừng/tiếp tục
  let tick = null;            // interval hiển thị/log
  let chart = null;           // Chart.js instance

  // ---- Helpers lưu trữ
  const readStore = () => {
    try { return JSON.parse(localStorage.getItem("studyData")) || []; }
    catch { return []; }
  };
  const writeStore = (arr) => localStorage.setItem("studyData", JSON.stringify(arr));
  const todayISO = (d=new Date()) => d.toISOString().slice(0,10);

  // ---- Di trú dữ liệu cũ (nếu từng lưu bằng toLocaleDateString)
  (function migrateOldData(){
    const raw = readStore();
    let changed = false;
    raw.forEach(it => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(it.date)) { // không phải yyyy-mm-dd
        const base = it.time ? new Date(it.time) : new Date();
        it.date = base.toISOString().slice(0,10);
        changed = true;
      }
    });
    if (changed) writeStore(raw);
  })();

  // ---- Lưu một phiên
  function saveSession(topic, minutes){
    const data = readStore();
    data.push({
      date: todayISO(),                         // cho chart
      time: new Date().toLocaleString(),        // hiển thị lịch sử
      topic: topic || "Không có chủ đề",
      minutes: Number(minutes) || 0
    });
    writeStore(data);
    updateChart();
    updateHistory();
  }

  // ---- Vẽ lịch sử
  function updateHistory(){
    if (!historyEl) return;
    const data = readStore();
    if (data.length === 0){
      historyEl.innerHTML = `<tr><td colspan="3" style="opacity:.6;text-align:center">Chưa có dữ liệu</td></tr>`;
      return;
    }
    // mới nhất lên trước
    const rows = data.slice().reverse().map(it => `
      <tr>
        <td>${it.time}</td>
        <td>${it.minutes}</td>
        <td>${it.topic}</td>
      </tr>
    `).join("");
    historyEl.innerHTML = rows;
  }

  // ---- Lấy danh sách 7 ngày gần nhất
  function lastNDays(n=7){
    const arr = [];
    const now = new Date();
    for (let i=n-1;i>=0;i--){
      const d = new Date(now);
      d.setDate(now.getDate()-i);
      arr.push({
        key: d.toISOString().slice(0,10), // yyyy-mm-dd
        label: d.toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit"})
      });
    }
    return arr;
  }

  // ---- Vẽ biểu đồ
  function updateChart(){
    if (!chartEl) return;
    const sessions = readStore();

    // tổng phút theo ngày
    const perDay = sessions.reduce((acc,s)=>{
      acc[s.date] = (acc[s.date] || 0) + (Number(s.minutes)||0);
      return acc;
    },{});

    const days = lastNDays(7);
    const labels = days.map(d => d.label);
    const values = days.map(d => perDay[d.key] || 0);

    if (chart) chart.destroy();
    chart = new Chart(chartEl.getContext("2d"), {
      type: "bar",
      data: {
        labels,
        datasets: [{
          label: "Phút học mỗi ngày",
          data: values,
          backgroundColor: "#3b82f6",
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        scales: { y: { beginAtZero: true, ticks: { stepSize: 10 } } },
        plugins: { legend: { display:false },
          tooltip: { callbacks: { label: ctx => `${ctx.parsed.y} phút` } } }
      }
    });
  }

  // ---- Bộ đếm (tuỳ ý)
  function startTick(){ if(!tick) tick=setInterval(()=>{/* console.log("Studying...") */},1000); }
  function stopTick(){ if(tick){ clearInterval(tick); tick=null; } }

  // ---- Nút Bắt đầu
  btnStart?.addEventListener("click", ()=>{
    if (startTime) return; // đang chạy
    startTime = Date.now();
    startTick();
  });

  // ---- Nút Tạm dừng
  btnPause?.addEventListener("click", ()=>{
    if (!startTime) return;
    elapsedMs += Date.now() - startTime;
    startTime = null;
    stopTick();
  });

  // ---- Nút Kết thúc & lưu
  btnEnd?.addEventListener("click", ()=>{
    if (!startTime && elapsedMs===0){
      alert("Bạn chưa bắt đầu học!");
      return;
    }
    if (startTime){
      elapsedMs += Date.now() - startTime; // cộng nốt quãng cuối
      startTime = null;
    }
    stopTick();

    const minutes = Math.max(1, Math.round(elapsedMs/60000)); // tối thiểu 1 phút
    const topic = (topicInput?.value || "").trim() || "Không có chủ đề";
    saveSession(topic, minutes);
    alert(`✅ Đã lưu ${minutes} phút cho: ${topic}`);
    elapsedMs = 0;
  });

  // ---- Gọi khi mở trang
  updateChart();
  updateHistory();

  // ---- Nút test nhanh (gõ testAdd() trong Console để thêm 2 phút)
  window.testAdd = function(){
    const data = readStore();
    data.push({date: todayISO(), time:new Date().toLocaleString(), topic:"Test", minutes:2});
    writeStore(data); updateChart(); updateHistory();
    console.log("Đã thêm bản ghi test 2 phút.");
  };
});
