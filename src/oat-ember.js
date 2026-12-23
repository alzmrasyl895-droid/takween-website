import "./oat-ember.css";

/* Entrance video instead of the heavy scroll motion:
   it plays itself full-screen at the highest quality, and when it
   finishes the visitor enters the site. Native <video> = hardware
   decode, no per-frame JS, nothing to lag on a weak phone. */
const intro = document.getElementById("intro");
const video = document.getElementById("introVideo");
const skip = document.getElementById("introSkip");
const prog = document.getElementById("introProg");

const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const seen = (() => { try { return sessionStorage.getItem("oat-intro") === "1"; } catch { return false; } })();
const force = new URLSearchParams(location.search).has("intro");

let entered = false;
function enter() {
  if (entered) return;
  entered = true;
  try { sessionStorage.setItem("oat-intro", "1"); } catch {}
  document.documentElement.classList.remove("lock");
  intro.classList.add("done");
  setTimeout(() => { video.pause(); video.removeAttribute("src"); video.load(); intro.remove(); }, 800);
}

if (!intro || !video || REDUCED || (seen && !force)) {
  intro?.remove();
} else {
  document.documentElement.classList.add("lock");
  scrollTo(0, 0);
  const portrait = innerHeight > innerWidth;
  const conn = navigator.connection;
  const slow = conn && (conn.saveData || /(^|-)2g$|3g$/.test(conn.effectiveType || ""));
  // Highest quality first: 1920x1080 on desktop, 720x1280 portrait on phones
  // (fills the phone screen exactly). Slow connection: still the phone cut,
  // which is the light one, so the entrance never hangs.
  video.src = portrait || slow ? "/videos/oat-intro-mobile.mp4" : "/videos/oat-intro.mp4";
  video.poster = portrait ? "/oat-poster-mobile.jpg" : "/oat-poster.jpg";

  let stallTimer = 0;
  const armStall = (ms) => { clearTimeout(stallTimer); stallTimer = setTimeout(enter, ms); };
  armStall(9000); // failsafe: never trap the visitor on the entrance
  video.addEventListener("playing", () => armStall(12000));
  video.addEventListener("waiting", () => armStall(4500));
  video.addEventListener("error", enter);
  video.addEventListener("ended", enter); // finished -> enter the site
  video.addEventListener("timeupdate", () => {
    if (video.duration) prog.style.width = (video.currentTime / video.duration * 100) + "%";
  });
  skip.addEventListener("click", enter);
  intro.addEventListener("click", (e) => { if (e.target === video) enter(); });
  video.play().catch(() => { /* autoplay refused: poster + skip stay, failsafe enters */ });
}
