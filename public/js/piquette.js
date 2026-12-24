// Jokari against Hubert. Five points, counted by Hubert himself: the game always ends 23-0.
const jokari = {
  POINTS: [0, 4, 9, 13, 18, 23],
  HITS_BEFORE_REFUSAL: 3,
  MISSED: ["Raté.", "Encore raté.", "La balle était pourtant là.", "C'était la bonne, celle-là.", "Presque. Non."],
  REFUSED: [
    "Dehors.",
    "Touché, mais refusé.",
    "Le vent était pour vous. Point Hubert.",
    "Vous avez mordu la ligne. Quelle ligne ? Celle-là.",
    "L'arbitre a tranché. L'arbitre est Hubert.",
  ],
  // Size of the photos, and where Hubert holds his racket in them.
  PHOTO: { width: 1200, height: 510, racketX: 660, racketY: 400, focusX: 0.38 },

  width: 1,
  height: 1,
  paddle: { x: 0.6, y: 0.72 },
  ball: null,
  points: 0,
  playing: false,
  pause: 0,
  last: 0,
  keys: {},
  timers: [],

  $: (id) => document.getElementById(id),

  init: function () {
    const { $ } = jokari;
    jokari.stage = $("stage");
    jokari.photos = Array.from(jokari.stage.querySelectorAll("img"));
    jokari.court = $("court");
    jokari.ctx = jokari.court.getContext("2d");

    $("playerName").addEventListener("input", jokari.showName);
    $("start").addEventListener("submit", function (event) {
      event.preventDefault();
      jokari.play();
    });
    $("toggleGame").addEventListener("click", function () {
      if ($("caption").hidden) jokari.finish();
      else jokari.openForm();
    });
    $("copyLink").addEventListener("click", jokari.copyLink);

    const follow = function (event) {
      const box = jokari.stage.getBoundingClientRect();
      jokari.paddle.x = (event.clientX - box.left) / box.width;
      jokari.paddle.y = (event.clientY - box.top) / box.height;
    };
    jokari.court.addEventListener("pointermove", follow);
    jokari.court.addEventListener("pointerdown", follow);
    jokari.court.addEventListener("keydown", function (event) {
      if (!jokari.playing || !event.key.startsWith("Arrow")) return;
      jokari.keys[event.key] = true;
      event.preventDefault();
    });
    jokari.court.addEventListener("keyup", (event) => delete jokari.keys[event.key]);
    jokari.court.addEventListener("blur", () => (jokari.keys = {}));

    new ResizeObserver(jokari.resize).observe(jokari.stage);
    jokari.showName();
    if (jokari.stage.dataset.loser) jokari.finish();
  },

  // Same rule as cleanName() in app/piquette.js.
  cleanName: function (value) {
    const name = value
      .replace(/[^\p{L}\p{M}\p{N} .'’&_-]/gu, "")
      .replace(/\s+/g, " ")
      .replace(/^[ .]+/, "");
    return Array.from(name).slice(0, 24).join("").trim() || "Jack";
  },

  name: () => jokari.cleanName(jokari.$("playerName").value),

  link: () => `${location.origin}/piquette/${encodeURIComponent(jokari.name())}`,

  showName: function () {
    jokari.$("scoreName").textContent = jokari.name();
    jokari.$("shareUrl").textContent = `${location.host}/piquette/${jokari.name()}`;
  },

  showPhoto: function (index) {
    jokari.photos.forEach((photo, i) => photo.classList.toggle("is-on", i === index));
  },

  copyLink: async function () {
    const button = jokari.$("copyLink");
    try {
      await navigator.clipboard.writeText(jokari.link());
      button.textContent = "Copié !";
    } catch (error) {
      button.textContent = "Raté…";
    }
    setTimeout(() => (button.textContent = "Copier le lien"), 1500);
  },

  stopTimers: function () {
    jokari.timers.forEach(clearTimeout);
    jokari.timers = [];
  },

  openForm: function () {
    jokari.stopTimers();
    jokari.$("caption").hidden = true;
    jokari.$("start").hidden = false;
    jokari.$("scoreHubert").textContent = 0;
    jokari.$("toggleGame").textContent = "Voir la piquette";
    jokari.showPhoto(0);
    jokari.$("playerName").focus({ preventScroll: true });
  },

  play: function () {
    jokari.stopTimers();
    jokari.points = 0;
    jokari.ball = null;
    jokari.pause = 0.7;
    jokari.playing = true;
    jokari.last = performance.now();
    jokari.stage.classList.add("is-playing");
    jokari.$("start").hidden = true;
    jokari.$("scoreHubert").textContent = 0;
    jokari.$("referee").textContent = "Service Hubert.";
    jokari.showPhoto(0);
    jokari.court.focus({ preventScroll: true });
    requestAnimationFrame(jokari.loop);
  },

  // The defeat: one photo per part of the quote.
  finish: function () {
    const { $ } = jokari;
    const name = jokari.name();
    const lines = ["23-0 !", `C'est la piquette ${name} !!!`, `Tu sais pas jouer, ${name} !`, "T'es mauvais", "hahahahaha !!!"];
    const say = function (i) {
      jokari.showPhoto(i);
      $("caption").textContent = lines[i];
    };

    jokari.stopTimers();
    jokari.playing = false;
    jokari.ball = null;
    jokari.stage.classList.remove("is-playing");
    jokari.draw();
    $("start").hidden = true;
    $("caption").hidden = false;
    $("scoreHubert").textContent = 23;
    $("referee").textContent = "";
    $("toggleGame").textContent = "Revanche";

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return say(1);
    say(0);
    for (let i = 1; i < lines.length; i++) jokari.timers.push(setTimeout(() => say(i), i * 1500));
  },

  point: function (comment) {
    jokari.points += 1;
    jokari.ball = null;
    jokari.pause = 1.2;
    jokari.$("scoreHubert").textContent = jokari.POINTS[jokari.points];
    jokari.$("referee").textContent = comment;
    jokari.showPhoto(jokari.points % 2 ? 3 : 0);
    if (jokari.points === jokari.POINTS.length - 1) {
      jokari.playing = false;
      jokari.timers.push(setTimeout(jokari.finish, 1200));
    }
  },

  // The ball goes from Hubert (depth 0) to the player (depth 1) and lands on x, y.
  aim: function (ball) {
    ball.x = 0.18 + Math.random() * 0.64;
    ball.y = 0.52 + Math.random() * 0.31;
    ball.direction = 1;
    return ball;
  },

  loop: function (now) {
    if (!jokari.playing) return;
    const { paddle, keys } = jokari;
    const dt = Math.max(0, Math.min(0.04, (now - jokari.last) / 1000));
    jokari.last = now;

    if (keys.ArrowLeft) paddle.x -= dt * 1.1;
    if (keys.ArrowRight) paddle.x += dt * 1.1;
    if (keys.ArrowUp) paddle.y -= dt;
    if (keys.ArrowDown) paddle.y += dt;
    paddle.x = Math.max(0, Math.min(1, paddle.x));
    paddle.y = Math.max(0.2, Math.min(0.95, paddle.y));

    if (jokari.ball) {
      jokari.moveBall(dt);
    } else {
      jokari.pause -= dt;
      if (jokari.pause <= 0) {
        jokari.showPhoto(0);
        jokari.ball = jokari.aim({ depth: 0, hits: 0, speed: 0.75 + jokari.points * 0.09 });
      }
    }
    jokari.draw();
    requestAnimationFrame(jokari.loop);
  },

  moveBall: function (dt) {
    const { ball, paddle, points } = jokari;
    ball.depth += dt * ball.speed * ball.direction;

    if (ball.depth <= 0) {
      ball.depth = 0;
      jokari.aim(ball);
    } else if (ball.depth >= 1) {
      ball.depth = 1;
      const distance = Math.hypot((paddle.x - ball.x) * jokari.width, (paddle.y - ball.y) * jokari.height);
      if (distance > jokari.paddleRadius() * 1.25) return jokari.point(jokari.MISSED[points]);
      ball.hits += 1;
      if (ball.hits >= jokari.HITS_BEFORE_REFUSAL) return jokari.point(jokari.REFUSED[points]);
      ball.direction = -1;
      ball.speed *= 1.22;
      jokari.$("referee").textContent = "";
    }
  },

  resize: function () {
    const box = jokari.stage.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 2);
    jokari.width = box.width;
    jokari.height = box.height;
    jokari.court.width = box.width * ratio;
    jokari.court.height = box.height * ratio;
    jokari.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    jokari.draw();
  },

  paddleRadius: () => Math.min(78, jokari.width * 0.13),

  ballPosition: function () {
    const { ball, width, height, PHOTO } = jokari;
    // Same crop as object-fit: cover, so the ball leaves Hubert's racket.
    const scale = Math.max(width / PHOTO.width, height / PHOTO.height);
    const fromX = (width - PHOTO.width * scale) * PHOTO.focusX + PHOTO.racketX * scale;
    const fromY = (height - PHOTO.height * scale) * 0.5 + PHOTO.racketY * scale;
    const near = ball.depth * ball.depth * 0.75 + ball.depth * 0.25;
    return {
      x: fromX + (ball.x * width - fromX) * near,
      y: fromY + (ball.y * height - fromY) * near - Math.sin(ball.depth * Math.PI) * height * 0.2,
      radius: 5 + near * Math.min(30, width * 0.055),
    };
  },

  disc: function (color, x, y, radiusX, radiusY) {
    const { ctx } = jokari;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
    ctx.fill();
  },

  draw: function () {
    const { ctx, width, height, ball, paddle, disc } = jokari;
    ctx.clearRect(0, 0, width, height);
    if (!jokari.playing) return;

    const blockX = width * 0.64;
    const blockY = height * 0.95;

    if (ball) {
      const { x, y, radius } = jokari.ballPosition();
      ctx.strokeStyle = "#14213d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(blockX, blockY - 16);
      ctx.quadraticCurveTo((blockX + x) / 2, Math.max(blockY, y) + 10, x, y);
      ctx.stroke();
      const shadowY = Math.min(height - 6, y + radius + height * 0.14 * (1 - ball.depth) + 8);
      disc("rgba(20, 33, 61, 0.33)", x, shadowY, radius, radius * 0.28);
      disc("#fe5c10", x, y, radius, radius);
      disc("#ffa56b", x - radius * 0.32, y - radius * 0.35, radius * 0.3, radius * 0.3);
    }

    ctx.fillStyle = "#6e4322";
    ctx.fillRect(blockX - 30, blockY - 20, 60, 30);
    ctx.fillStyle = "#96602f";
    ctx.fillRect(blockX - 30, blockY - 20, 60, 9);

    const r = jokari.paddleRadius();
    ctx.save();
    ctx.translate(paddle.x * width, paddle.y * height);
    ctx.rotate((paddle.x - 0.5) * 0.7);
    ctx.fillStyle = "#8a5a2c";
    ctx.fillRect(-r * 0.15, r * 0.8, r * 0.3, r * 1.15);
    ctx.fillStyle = "#14213d";
    ctx.fillRect(-r * 0.17, r * 1.25, r * 0.34, r * 0.7);
    ctx.globalAlpha = 0.86;
    disc("#8a5a2c", 4, 5, r * 0.86, r);
    disc("#d9a663", 0, 0, r * 0.86, r);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#8a5a2c";
    ctx.font = `${r * 0.5}px "Bebas Neue", Impact, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("117", 0, r * 0.18);
    ctx.restore();
  },
};

document.addEventListener("DOMContentLoaded", jokari.init);
