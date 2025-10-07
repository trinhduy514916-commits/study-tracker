// history.js — Lưu & hiển thị lịch sử chat bằng localStorage
(function () {
  const KEY = "kaito_history";

  window.HistoryStore = {
    save(role, text) {
      const list = JSON.parse(localStorage.getItem(KEY) || "[]");
      list.push({ role, text, time: new Date().toLocaleString() });
      localStorage.setItem(KEY, JSON.stringify(list));
    },
    all() {
      return JSON.parse(localStorage.getItem(KEY) || "[]");
    },
    clear() {
      localStorage.removeItem(KEY);
    },
    render(container) {
      container.innerHTML = "";
      this.all().forEach(msg => {
        const div = document.createElement("div");
        div.className = `msg ${msg.role}`;
        div.textContent = `${msg.text}`;
        container.appendChild(div);
      });
      container.scrollTop = container.scrollHeight;
    },
    export() {
      const data = JSON.stringify(this.all(), null, 2);
      const blob = new Blob([data], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "history.json";
      a.click();
    }
  };
})();
