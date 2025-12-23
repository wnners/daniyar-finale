import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// === ТВОИ КЛЮЧИ ===
const firebaseConfig = {
  apiKey: "AIzaSyDty63wKAD50-D9ME_ROPjLm3kGmBOOeK4",
  authDomain: "daniyar-e476a.firebaseapp.com",
  projectId: "daniyar-e476a",
  storageBucket: "daniyar-e476a.firebasestorage.app",
  messagingSenderId: "47725310106",
  appId: "1:47725310106:web:babf56a4cfee4ebe7daf23",
  measurementId: "G-L6RTFK25K8",
};

// Инициализация
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const scoresCol = collection(db, "leaderboard");

// Звуки и фразы
const clickSound = new Audio("click.mp3");
const bombSound = new Audio("bunch.mp3"); // Убедись, что файл есть, или удали эту строку если нет
const phrases = [
  "ХВАТИТ!",
  "ЩЕКОТНО!",
  "ОЙ!",
  "ПЕРЕСТАНЬ!",
  "АЙ!",
  "ЕЩЕ!",
  "МЫЛО!",
  "ЧИСТО!",
  "УРА!",
];

// Состояние игры
let game = {
  score: 0,
  time: 30,
  level: 1,
  active: false,
  lastX: 100,
  lastY: 100,
  spawnT: null,
  timerT: null,
};

// --- СНЕГ (Визуал) ---
function createSnow() {
  const cont = document.getElementById("snow-container");
  if (!cont) return;
  for (let i = 0; i < 30; i++) {
    const f = document.createElement("div");
    f.className = "snowflake";
    const s = Math.random() * 4 + 2;
    f.style.width = f.style.height = s + "px";
    f.style.left = Math.random() * 100 + "%";
    f.style.animationDuration = Math.random() * 3 + 4 + "s";
    f.style.animationDelay = Math.random() * 5 + "s";
    cont.appendChild(f);
  }
}
createSnow();

// --- НАВИГАЦИЯ ---
function showScreen(id) {
  document
    .querySelectorAll(".screen")
    .forEach((s) => s.classList.replace("active", "hidden"));
  document.getElementById(id).classList.replace("hidden", "active");
}

// Переход к выбору уровней
document.getElementById("btn-to-levels").onclick = () =>
  showScreen("screen-levels");

// Клик по карточке уровня
document.querySelectorAll(".level-card").forEach((card) => {
  card.onclick = () => {
    game.level = parseInt(card.dataset.level);
    startSession();
  };
});

// Кнопка "В меню" после игры
document.querySelector("#screen-end button").onclick = () => location.reload();

// --- ИГРОВОЙ ПРОЦЕСС ---
function startSession() {
  game.score = 0;
  game.time = 30;
  game.active = true;

  document.getElementById("score").innerText = "0";
  document.getElementById("timer").innerText = "30";
  showScreen("screen-game");

  // Таймер игры
  game.timerT = setInterval(() => {
    game.time--;
    document.getElementById("timer").innerText = game.time;
    if (game.time <= 0) finish();
  }, 1000);

  spawn();
}

function spawn() {
  if (!game.active) return;
  const area = document.getElementById("game-area");
  area.innerHTML = "";

  // Шанс бомбы (только на 3 уровне)
  const isBomb = game.level === 3 && Math.random() < 0.25;

  const target = document.createElement("div");
  target.className = isBomb ? "friend-target bomb" : "friend-target";

  if (!isBomb) {
    // Ставим фото друга
    target.style.backgroundImage = "url('friend-dirty.jpeg')";

    // === ЛОГИКА ГРЯЗИ ===
    // Вычисляем прозрачность накладки (overlay).
    // 0 очков = 1 (грязно), 25 очков = 0 (чисто)
    const dirtOpacity = Math.max(0, 1 - game.score / 25);
    target.style.setProperty("--dirt-opacity", dirtOpacity);
  } else {
    // Если это бомба (можно задать свою картинку)
    target.style.backgroundImage = "url('bomb.jpeg')";
    // Или оставить CSS-стиль для бомбы (черный круг с эмодзи), если картинки нет
  }

  // === КООРДИНАТЫ ===
  const maxX = area.clientWidth - 85; // 85px - размер иконки
  const maxY = area.clientHeight - 85;
  let x, y;

  if (game.level === 1) {
    // Уровень 1: Прыгает недалеко (макс 100px от прошлого места)
    x = Math.max(0, Math.min(maxX, game.lastX + (Math.random() * 200 - 100)));
    y = Math.max(0, Math.min(maxY, game.lastY + (Math.random() * 200 - 100)));
  } else {
    // Уровень 2 и 3: Полный рандом по полю
    x = Math.random() * maxX;
    y = Math.random() * maxY;
  }

  game.lastX = x;
  game.lastY = y;
  target.style.left = x + "px";
  target.style.top = y + "px";

  // === КЛИК ПО ЦЕЛИ ===
  target.onpointerdown = (e) => {
    // Чтобы не выделялся текст при частых кликах
    e.preventDefault();

    if (isBomb) {
      bombSound.play().catch(() => {});
      finish(true);
      return;
    }

    clickSound.currentTime = 0;
    clickSound.play().catch(() => {});

    // --- ВЫЛЕТАЮЩИЕ СЛОВА ---
    const msg = document.createElement("div");
    msg.className = "float-msg";
    msg.innerText = phrases[Math.floor(Math.random() * phrases.length)];

    // Позиционируем по центру иконки сверху
    msg.style.left = "50%";
    msg.style.top = "0px";

    target.appendChild(msg);

    // Удаляем слово через 0.7с
    setTimeout(() => msg.remove(), 700);

    // Обновляем счет
    game.score++;
    document.getElementById("score").innerText = game.score;

    // Сразу спавним нового (чтобы обновилась грязь и позиция)
    spawn();
  };

  area.appendChild(target);

  // === СКОРОСТЬ ===
  clearTimeout(game.spawnT);
  let speed = 1000;
  // На 2 уровне ускоряемся, если осталось мало времени
  if (game.level === 2 && game.time < 15) speed = 600;
  // На 3 уровне всегда быстро
  if (game.level === 3) speed = 700;

  game.spawnT = setTimeout(spawn, speed);
}

// --- ЗАВЕРШЕНИЕ ИГРЫ ---
async function finish(died = false) {
  game.active = false;
  clearInterval(game.timerT);
  clearTimeout(game.spawnT);

  const nameInput = document.getElementById("player-name").value.trim();
  const finalName = nameInput || "АНОНИМ";

  // Сохраняем, если есть очки
  if (game.score > 0) {
    try {
      await addDoc(scoresCol, {
        name: finalName.toUpperCase(),
        score: game.score,
        level: game.level, // Важно: сохраняем уровень!
        date: Date.now(),
      });
    } catch (e) {
      console.error("Ошибка сохранения:", e);
    }
  }

  // Экран результата
  const title = document.getElementById("end-title");
  const img = document.getElementById("result-img");

  if (died) {
    title.innerText = "Проебал(а)!";
    title.style.color = "#FF3B30";
    img.src = "friend-dirty.jpeg"; // При взрыве остается грязным
  } else if (game.score >= 25) {
    title.innerText = "ОТМЫЛ!";
    title.style.color = "#0A84FF";
    img.src = "friend-clean.jpeg";
  } else {
    title.innerText = "ВРЕМЯ ВЫШЛО";
    title.style.color = "#888";
    img.src = "friend-dirty.jpeg";
  }

  showScreen("screen-end");
}

// === ЛОГИКА ТАБОВ ЛИДЕРБОРДА ===
// Функция загрузки топа для конкретного уровня
window.loadLeaderboard = function (lvl) {
  // Подсветка активной кнопки
  document.querySelectorAll(".lb-tab").forEach((btn, index) => {
    // index идет с 0, а уровни с 1, поэтому index+1
    if (index + 1 === lvl) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });

  const list = document.getElementById("leaderboard-list");
  list.innerHTML =
    "<li style='text-align:center; padding:10px'>Загрузка...</li>";

  // Запрос в базу: Level == lvl, сортировка по score
  // ВНИМАНИЕ: Если в консоли (F12) будет ошибка с ссылкой - нажми на ссылку, чтобы создать индекс!
  const q = query(
    scoresCol,
    where("level", "==", lvl),
    orderBy("score", "desc"),
    limit(14)
  );

  // Если была подписка - отменяем её
  if (window.unsubscribe) window.unsubscribe();

  // Слушаем обновления
  window.unsubscribe = onSnapshot(
    q,
    (snap) => {
      list.innerHTML = "";
      if (snap.empty) {
        list.innerHTML =
          "<li style='text-align:center; color:#666; padding:10px'>Пока нет рекордов</li>";
        return;
      }

      // Используем массив, чтобы гарантировать порядок и правильный индекс
      snap.docs.forEach((doc, index) => {
        const d = doc.data();

        // Гарантируем, что rank — это число, чтобы не было #NaN
        const rank = index + 1;

        // Медали для первых трех
        let icon =
          rank === 1
            ? "🥇"
            : rank === 2
            ? "🥈"
            : rank === 3
            ? "🥉"
            : `#${rank}`;

        list.innerHTML += `
            <li>
                <span>${icon} ${d.name}</span>
                <b>${d.score}</b>
            </li>`;
      });
    },
    (error) => {
      console.error(error);
      if (error.message.includes("index")) {
        list.innerHTML =
          "<li style='color:orange; font-size:10px; text-align:center'>Нужен индекс! (См. консоль F12)</li>";
      }
    }
  );
};
loadLeaderboard(1);
