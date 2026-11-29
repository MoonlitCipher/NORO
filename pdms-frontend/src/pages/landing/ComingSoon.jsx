import { useEffect, useLayoutEffect, useRef } from "react";
import "./Landing.css";

const VIDEO_SRC =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260912_104036_bd6924f6-3c8e-417e-8465-6d03c8c2e9e6.mp4";

const POSTER_SRC =
  "https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/82e7eb75-c65f-490a-99b5-f3d1cad54200.webp";

function ComingSoon() {
  const rootRef = useRef(null);
  const videoA = useRef(null);
  const videoB = useRef(null);

  useLayoutEffect(() => {
    const html = document.documentElement;
    html.classList.add("lp-lock");
    return () => html.classList.remove("lp-lock");
  }, []);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let started = false;
    let cancelled = false;
    let bootT;
    let safeT;

    root.classList.add("lp-anim");

    const clean = () => {
      clearTimeout(safeT);
      root.removeEventListener("animationend", onEnd, true);
      root.classList.remove("lp-anim", "lp-go");
    };

    const onEnd = (e) => {
      if (
        e.animationName === "lpPillIn" &&
        e.target.classList.contains("lp-primary")
      ) {
        clean();
      }
    };

    const start = () => {
      if (started || cancelled) return;
      started = true;
      clearTimeout(bootT);
      root.addEventListener("animationend", onEnd, true);
      safeT = setTimeout(clean, 2600);
      root.classList.add("lp-go");
    };

    bootT = setTimeout(start, 900);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(start, start);
    } else {
      start();
    }

    return () => {
      cancelled = true;
      clearTimeout(bootT);
      clean();
    };
  }, []);

  useEffect(() => {
    const A = videoA.current;
    const B = videoB.current;

    if (!A || !B) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      A.removeAttribute("autoplay");
      A.pause();
      B.pause();

      try {
        A.currentTime = 0;
      } catch {
        /* hold current frame */
      }

      return;
    }

    const FADE = 0.9;
    let cur = A;
    let nxt = B;
    let swapping = false;
    let timer;

    const play = (v) => {
      const p = v.play();
      if (p && p.catch) p.catch(() => {});
    };

    play(A);

    const tick = () => {
      if (swapping || !cur.duration) return;
      if (cur.duration - cur.currentTime > FADE) return;

      swapping = true;

      const out = cur;
      nxt.currentTime = 0;
      play(nxt);

      nxt.classList.add("is-active");
      out.classList.remove("is-active");

      cur = nxt;
      nxt = out;

      timer = setTimeout(() => {
        out.pause();
        out.currentTime = 0;
        swapping = false;
      }, FADE * 1000 + 100);
    };

    A.addEventListener("timeupdate", tick);
    B.addEventListener("timeupdate", tick);

    return () => {
      clearTimeout(timer);
      A.removeEventListener("timeupdate", tick);
      B.removeEventListener("timeupdate", tick);
    };
  }, []);

  return (
    <main className="lp" ref={rootRef}>
      <div
        className="lp-bg"
        role="img"
        aria-label="Stylised rotating globe against a starfield"
      >
        <video
          ref={videoA}
          className="lp-video is-active"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          aria-hidden="true"
          poster={POSTER_SRC}
        >
          <source src={VIDEO_SRC} type="video/mp4" />
        </video>

        <video
          ref={videoB}
          className="lp-video"
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          aria-hidden="true"
          poster={POSTER_SRC}
        >
          <source src={VIDEO_SRC} type="video/mp4" />
        </video>
      </div>

      <header className="lp-nav">
        <div className="lp-logo">
          <img src={`${import.meta.env.BASE_URL}NORO.png`} alt="NORO — Delivery made easy" />
        </div>
      </header>

      <div className="lp-inner">
        <h1 className="lp-h1">
          <span className="lp-ln">
            <span className="lp-lni">NORO</span>
          </span>
          <span className="lp-ln">
            <span className="lp-lni">Coming Soon!</span>
          </span>
        </h1>

        <p className="lp-sub">
          A new local parcel and delivery service is coming to Nagercoil.
          <br />
          Making everyday deliveries easier, faster and more convenient.
          <br />
          Launching December 2026. Stay tuned!
        </p>

        <div className="lp-ctas">
          <span className="lp-btn lp-btn-lg lp-primary">
            COMING SOON
          </span>
        </div>
      </div>
    </main>
  );
}

export default ComingSoon;
