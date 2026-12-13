import { ArrowRight, Heart, MapPin, ShieldCheck, Star, Truck, X } from 'lucide-react';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ThemeContext } from '../contexts/ThemeContext';
import { ToastContext } from '../contexts/ToastContext';
import {
  BASE_SHIPPING_PROGRESS,
  FREE_DELIVERY_THRESHOLD,
  THEME_KEYS,
  mergeLiveItemsWithShowcase,
} from '../data/arcadeShowcaseData';
import useAuth from '../hooks/useAuth';
import { formatCurrencyVND } from '../utils/formatCurrency';
import { resolveAssetUrl } from '../utils/dateHelpers';

const WISHLIST_STORAGE_KEY = 'p2p_rental_wishlist';
const BAG_STORAGE_KEY = 'p2p_rental_bag';

const getU = () => {
  const isSmall =
    window.innerWidth <= 820 || window.innerHeight >= window.innerWidth;
  return isSmall
    ? Math.min(window.innerWidth / 430, window.innerHeight / 860)
    : Math.min(window.innerWidth / 1440, window.innerHeight / 900);
};

const isSmallLayout = () =>
  window.innerWidth <= 820 || window.innerHeight >= window.innerWidth;

const applyThemeColors = (theme, instant = false) => {
  if (!theme) return;
  const root = document.documentElement;
  if (instant) root.classList.add('notr');
  for (const key of THEME_KEYS) {
    if (theme[key]) root.style.setProperty(`--${key}`, theme[key]);
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme && theme.bgA) metaTheme.setAttribute('content', theme.bgA);
  if (instant) {
    // Force style recalc before removing notr
    void root.offsetHeight;
    requestAnimationFrame(() => root.classList.remove('notr'));
  }
};

const readSavedBag = () => {
  try {
    const saved = localStorage.getItem(BAG_STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const ArcadeHeroStage = ({ liveItems = [] }) => {
  const navigate = useNavigate();
  const { showToast } = useContext(ToastContext);
  const { consoleIndex, setConsoleThemeIndex } = useContext(ThemeContext);
  const { isAuthenticated, user } = useAuth();

  const items = useMemo(() => mergeLiveItemsWithShowcase(liveItems), [liveItems]);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const setThemeIndexRef = useRef(setConsoleThemeIndex);
  setThemeIndexRef.current = setConsoleThemeIndex;
  const initialIndexRef = useRef(
    Math.max(0, Math.min(items.length - 1, Number(consoleIndex) || 0))
  );

  const [cur, setCur] = useState(initialIndexRef.current);
  const [displayedIdx, setDisplayedIdx] = useState(initialIndexRef.current);
  const [giantWords, setGiantWords] = useState(() => items[initialIndexRef.current].words);
  const [guideOpen, setGuideOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [bagItems, setBagItems] = useState(readSavedBag);
  const [bagCount, setBagCount] = useState(() => readSavedBag().length);
  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const wishlistRef = useRef(wishlist);
  wishlistRef.current = wishlist;
  const [subtotal, setSubtotal] = useState(() => {
    const added = readSavedBag().reduce((s, it) => s + (it.pricePerDay || 0), 0);
    return Math.min(FREE_DELIVERY_THRESHOLD, BASE_SHIPPING_PROGRESS + added);
  });
  const [freeShipReached, setFreeShipReached] = useState(() => {
    const added = readSavedBag().reduce((s, it) => s + (it.pricePerDay || 0), 0);
    return BASE_SHIPPING_PROGRESS + added >= FREE_DELIVERY_THRESHOLD;
  });

  const stageRef = useRef(null);
  const trackRef = useRef(null);
  const railRef = useRef(null);
  const pillRef = useRef(null);
  const thumbRefs = useRef([]);
  const shoeLayerRefs = useRef([]);
  const shoeCardRefs = useRef([]);
  const shoeFloatRef = useRef(null);
  const shadowRef = useRef(null);
  const giantRef = useRef(null);
  const bKeyRef = useRef(null);
  const bBadgeRef = useRef(null);
  const prodNameRef = useRef(null);
  const prodNumRef = useRef(null);
  const prodSubRef = useRef(null);
  const prodLocRef = useRef(null);
  const prodDepRef = useRef(null);
  const prodRateRef = useRef(null);
  const descRef = useRef(null);

  const curRef = useRef(initialIndexRef.current);
  const busyRef = useRef(false);
  const queuedIdxRef = useRef(null);
  const wordTokenRef = useRef(0);
  const introDoneRef = useRef(false);
  const autoplayStoppedRef = useRef(false);
  const autoplayTimerRef = useRef(null);
  const wheelStateRef = useRef({
    lastEventTs: 0,
    lastStepTs: 0,
    lastDir: 0,
    lastVal: 0,
    armed: true,
    history: [],
    queuedDir: 0,
    stepTimer: null,
  });
  const touchStartRef = useRef(null);
  const reducedMotionRef = useRef(false);

  const activeItem = items[cur];
  const shownItem = items[displayedIdx];
  const isWishlisted = wishlist.includes(activeItem.num);

  const stopAutoplay = useCallback(() => {
    autoplayStoppedRef.current = true;
    if (autoplayTimerRef.current) {
      clearInterval(autoplayTimerRef.current);
      autoplayTimerRef.current = null;
    }
  }, []);

  // Measure --gk ratio against "Aero Drift" reference width in em
  const computeGk = useCallback((words) => {
    const giantEl = giantRef.current;
    if (!giantEl) return;
    const probe = document.createElement('span');
    probe.style.cssText =
      'position:fixed;visibility:hidden;pointer-events:none;white-space:nowrap;font-family:"Schibsted Grotesk",system-ui,sans-serif;font-weight:900;letter-spacing:-0.05em;font-size:100px;';
    probe.textContent = 'Aero';
    document.body.appendChild(probe);
    const aeroW = probe.getBoundingClientRect().width;
    probe.textContent = 'Drift';
    const driftW = probe.getBoundingClientRect().width;
    const refEm = (aeroW + driftW) / 100 + 1.05;

    probe.textContent = words[0] || '';
    const w0 = probe.getBoundingClientRect().width;
    probe.textContent = words[1] || '';
    const w1 = probe.getBoundingClientRect().width;
    document.body.removeChild(probe);

    const curEm = (w0 + w1) / 100 + 1.05;
    const gk = curEm > 0 ? Math.min(1, refEm / curEm) : 1;
    stageRef.current?.style.setProperty('--gk', gk.toFixed(4));
  }, []);

  const positionRailAndPill = useCallback((idx, animatePill = true) => {
    const track = trackRef.current;
    const rail = railRef.current;
    const pill = pillRef.current;
    const thumb = thumbRefs.current[idx];
    if (!track || !rail || !pill || !thumb) return;

    const thumbCenter = thumb.offsetLeft + thumb.offsetWidth / 2;
    const pillTargetX = thumbCenter - pill.offsetWidth / 2;

    if (animatePill && !reducedMotionRef.current && typeof pill.animate === 'function') {
      const currentTransform = getComputedStyle(pill).transform;
      pill.animate(
        [
          { transform: currentTransform && currentTransform !== 'none' ? currentTransform : `translateX(${pillTargetX}px)` },
          { transform: `translateX(${pillTargetX}px)` },
        ],
        {
          duration: 750,
          easing: 'cubic-bezier(.22,1,.36,1)',
          fill: 'forwards',
        }
      );
    } else {
      pill.style.transform = `translateX(${pillTargetX}px)`;
    }

    const viewW = rail.clientWidth;
    const trackW = track.scrollWidth;
    const maxOffset = Math.max(0, trackW - viewW);
    const rawOffset = thumbCenter - viewW / 2;
    const clamped = Math.max(0, Math.min(maxOffset, rawOffset));
    track.style.transform = `translateX(${-clamped}px)`;
  }, []);

  const swapSlidingLabels = useCallback((nextIdx) => {
    const els = [
      prodNameRef.current,
      prodNumRef.current,
      prodSubRef.current,
      prodLocRef.current,
      prodDepRef.current,
      prodRateRef.current,
      descRef.current,
    ].filter(Boolean);

    if (reducedMotionRef.current) {
      setDisplayedIdx(nextIdx);
      return;
    }

    els.forEach((el) => {
      el.animate(
        [
          { transform: 'translateY(0)', opacity: 1 },
          { transform: 'translateY(-100%)', opacity: 0 },
        ],
        { duration: 260, easing: 'ease-in', fill: 'forwards' }
      );
    });

    setTimeout(() => {
      setDisplayedIdx(nextIdx);
      requestAnimationFrame(() => {
        els.forEach((el) => {
          el.animate(
            [
              { transform: 'translateY(100%)', opacity: 0 },
              { transform: 'translateY(0)', opacity: 1 },
            ],
            { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }
          );
        });
      });
    }, 260);
  }, []);

  const swapGiantWord = useCallback(
    (words) => {
      const token = ++wordTokenRef.current;
      const giantEl = giantRef.current;
      if (!giantEl || reducedMotionRef.current) {
        setGiantWords(words);
        computeGk(words);
        return;
      }

      const oldChars = Array.from(giantEl.querySelectorAll('.ch'));
      if (oldChars.length === 0) {
        setGiantWords(words);
        computeGk(words);
        return;
      }

      const anims = oldChars.map((ch, k) => {
        const curT = getComputedStyle(ch).transform;
        return ch.animate(
          [
            { transform: curT && curT !== 'none' ? curT : 'translateY(0)' },
            { transform: 'translateY(105%)' },
          ],
          {
            duration: 320,
            delay: k * 16,
            easing: 'cubic-bezier(.5,0,.75,0)',
            fill: 'forwards',
          }
        );
      });

      const lastAnim = anims[anims.length - 1];
      const onDown = () => {
        if (token !== wordTokenRef.current) return;
        setGiantWords(words);
        computeGk(words);
        requestAnimationFrame(() => {
          if (token !== wordTokenRef.current) return;
          const newChars = Array.from(giantRef.current?.querySelectorAll('.ch') || []);
          newChars.forEach((ch, k) => {
            ch.animate(
              [{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }],
              {
                duration: 820,
                delay: k * 34,
                easing: 'cubic-bezier(.16,1,.3,1)',
                fill: 'forwards',
              }
            );
          });
        });
      };

      if (lastAnim?.finished) {
        lastAnim.finished.then(onDown).catch(() => {});
      } else {
        setTimeout(onDown, 340 + oldChars.length * 16);
      }
    },
    [computeGk]
  );

  const go = useCallback(
    (rawIdx, { fromUser = true } = {}) => {
      const list = itemsRef.current;
      const targetIdx = Math.max(0, Math.min(list.length - 1, rawIdx));
      if (fromUser) stopAutoplay();
      if (targetIdx === curRef.current) return;

      if (busyRef.current) {
        queuedIdxRef.current = targetIdx;
        return;
      }

      const prevIdx = curRef.current;
      const dir = targetIdx > prevIdx ? 1 : -1;
      const nextItem = list[targetIdx];
      curRef.current = targetIdx;
      setCur(targetIdx);

      // Update 15 theme CSS vars immediately (transitions glide 1.1s) + sync global context
      applyThemeColors(nextItem.theme, reducedMotionRef.current);
      setThemeIndexRef.current?.(targetIdx);
      document.title = `${nextItem.shortName} — P2P Rental`;

      // Update thumbnail pill & rail
      positionRailAndPill(targetIdx, true);

      // Slide product panel & description labels
      swapSlidingLabels(targetIdx);

      // Swap giant background letters
      swapGiantWord(nextItem.words);

      const oldLayer = shoeLayerRefs.current[prevIdx];
      const newLayer = shoeLayerRefs.current[targetIdx];

      if (reducedMotionRef.current) {
        if (oldLayer) oldLayer.style.opacity = '0';
        if (newLayer) newLayer.style.opacity = '1';
        return;
      }

      busyRef.current = true;

      // Shadow dip over 1100ms
      shadowRef.current?.animate(
        [{ opacity: 1 }, { opacity: 0.35, offset: 0.38 }, { opacity: 1 }],
        { duration: 1100, easing: 'ease-in-out' }
      );

      // Old shoe out: 380ms, fully gone before new starts
      if (oldLayer) {
        oldLayer.animate(
          [
            { transform: 'translateX(0) rotate(0deg)', opacity: 1 },
            {
              transform: `translateX(${-dir * 34}%) rotate(${-dir * 7}deg)`,
              opacity: 0,
            },
          ],
          {
            duration: 380,
            easing: 'cubic-bezier(.45,0,.55,1)',
            fill: 'forwards',
          }
        );
      }

      // New shoe in: 820ms delayed 380ms
      if (newLayer) {
        const inAnim = newLayer.animate(
          [
            {
              transform: `translateX(${dir * 34}%) rotate(${dir * 7}deg)`,
              opacity: 0,
            },
            { transform: 'translateX(0) rotate(0deg)', opacity: 1 },
          ],
          {
            duration: 820,
            delay: 380,
            easing: 'cubic-bezier(.22,1,.36,1)',
            fill: 'forwards',
          }
        );

        const finishSwitch = () => {
          busyRef.current = false;
          if (queuedIdxRef.current !== null) {
            const q = queuedIdxRef.current;
            queuedIdxRef.current = null;
            if (q !== curRef.current) go(q, { fromUser: false });
          }
        };

        if (inAnim.finished) {
          inAnim.finished.then(finishSwitch).catch(finishSwitch);
        } else {
          setTimeout(finishSwitch, 1210);
        }
      } else {
        setTimeout(() => {
          busyRef.current = false;
        }, 1210);
      }
    },
    [positionRailAndPill, stopAutoplay, swapGiantWord, swapSlidingLabels]
  );

  const goRef = useRef(go);
  goRef.current = go;

  // Wheel step rate-limiter (Section 7)
  const requestStep = useCallback(
    (dir) => {
      const ws = wheelStateRef.current;
      const now = performance.now();
      const elapsed = now - ws.lastStepTs;
      if (elapsed >= 1200) {
        ws.lastStepTs = now;
        ws.queuedDir = 0;
        go(curRef.current + dir, { fromUser: true });
      } else {
        ws.queuedDir = dir;
        if (!ws.stepTimer) {
          ws.stepTimer = setTimeout(() => {
            ws.stepTimer = null;
            const d = ws.queuedDir;
            ws.queuedDir = 0;
            if (d !== 0) {
              ws.lastStepTs = performance.now();
              go(curRef.current + d, { fromUser: true });
            }
          }, 1200 - elapsed);
        }
      }
    },
    [go]
  );

  // Initial mount: apply theme root classes, reduced motion check, load intro WAAPI timeline
  useEffect(() => {
    const startIdx = initialIndexRef.current;
    document.body.classList.add('arcade-locked');

    reducedMotionRef.current = Boolean(
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    );

    const startItem = itemsRef.current[startIdx];
    applyThemeColors(startItem.theme, true);
    document.title = `${startItem.shortName} — P2P Rental`;

    // Show starting shoe layer immediately before intro animates
    shoeLayerRefs.current.forEach((layer, idx) => {
      if (layer) layer.style.opacity = idx === startIdx ? '1' : '0';
    });

    const stage = stageRef.current;
    computeGk(startItem.words);
    positionRailAndPill(startIdx, false);

    let introStarted = false;
    const runIntro = () => {
      if (introStarted || !stage) return;
      introStarted = true;

      if (reducedMotionRef.current) {
        stage.classList.remove('pre');
        introDoneRef.current = true;
        return;
      }

      stage.classList.remove('pre');
      const u = getU();
      const anims = [];

      // Letters
      const chars = Array.from(giantRef.current?.querySelectorAll('.ch') || []);
      chars.forEach((ch, k) => {
        anims.push(
          ch.animate([{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], {
            duration: 1000,
            delay: 120 + k * 45,
            easing: 'cubic-bezier(.16,1,.3,1)',
            fill: 'backwards',
          })
        );
      });

      // Shoe drop and settle
      const startLayer = shoeLayerRefs.current[startIdx];
      if (startLayer) {
        anims.push(
          startLayer.animate(
            [
              {
                opacity: 0,
                transform: 'translateY(-14%) scale(.94) rotate(-4deg)',
                offset: 0,
              },
              { opacity: 1, offset: 0.35 },
              {
                opacity: 1,
                transform: 'translateY(1.2%) scale(1.005) rotate(.4deg)',
                offset: 0.72,
              },
              { opacity: 1, transform: 'translateY(0) scale(1) rotate(0deg)', offset: 1 },
            ],
            {
              duration: 1500,
              delay: 380,
              easing: 'cubic-bezier(.33,1,.68,1)',
              fill: 'backwards',
            }
          )
        );
      }

      // Shadow
      if (shadowRef.current) {
        anims.push(
          shadowRef.current.animate(
            [
              { opacity: 0, transform: 'translate(-50%, -50%) scale(.5, .6)' },
              { opacity: 1, transform: 'translate(-50%, -50%) scale(1, 1)' },
            ],
            {
              duration: 1300,
              delay: 520,
              easing: 'cubic-bezier(.22,1,.36,1)',
              fill: 'backwards',
            }
          )
        );
      }

      // Fade-ups
      const fadeUp = (selector, delay, dist = 14) => {
        const nodes = Array.from(stage.querySelectorAll(selector));
        nodes.forEach((node, idx) => {
          const d = typeof delay === 'function' ? delay(idx) : delay;
          anims.push(
            node.animate(
              [
                { opacity: 0, transform: `translateY(${dist * u}px)` },
                { opacity: 1, transform: 'translateY(0)' },
              ],
              {
                duration: 800,
                delay: d,
                easing: 'cubic-bezier(.22,1,.36,1)',
                fill: 'backwards',
              }
            )
          );
        });
      };

      fadeUp('.acct', 650);
      fadeUp('.arcade-topnav', 680);
      fadeUp('.prod-brand', 720);
      fadeUp('.prod-row', (k) => 800 + k * 90, 12);
      fadeUp('.desc', 1000);
      fadeUp('.ship', 1080);
      fadeUp('.act-btn', (k) => 1120 + k * 70, 10);

      // Arrows and thumbnails pop in
      const popTargets = [
        ...Array.from(stage.querySelectorAll('.arr')),
        ...thumbRefs.current.filter(Boolean),
      ];
      popTargets.forEach((el, k) => {
        const isSel = el.classList.contains('sel-th');
        const lift = isSel ? (isSmallLayout() ? -17 * u : -31 * u) : 0;
        anims.push(
          el.animate(
            [
              { opacity: 0, transform: `translateY(${lift}px) scale(.55)` },
              { opacity: 1, transform: `translateY(${lift}px) scale(1)` },
            ],
            {
              duration: 700,
              delay: 760 + k * 55,
              easing: 'cubic-bezier(.34,1.56,.64,1)',
              fill: 'backwards',
            }
          )
        );
      });

      // Select pill clip reveal
      if (pillRef.current) {
        anims.push(
          pillRef.current.animate(
            [
              { clipPath: 'inset(60% 0 0 0 round 999px)', opacity: 0 },
              { clipPath: 'inset(0 round 999px)', opacity: 1 },
            ],
            {
              duration: 700,
              delay: 980,
              easing: 'cubic-bezier(.22,1,.36,1)',
              fill: 'backwards',
            }
          )
        );
      }

      Promise.allSettled(anims.map((a) => a.finished)).then(() => {
        introDoneRef.current = true;
        if (!autoplayStoppedRef.current && !reducedMotionRef.current) {
          autoplayTimerRef.current = setInterval(() => {
            if (!autoplayStoppedRef.current && !busyRef.current) {
              const next = (curRef.current + 1) % itemsRef.current.length;
              goRef.current(next, { fromUser: false });
            }
          }, 4200);
        }
      });
    };

    const waitReady = async () => {
      try {
        await Promise.race([
          (async () => {
            if (document.fonts?.ready) await document.fonts.ready;
            const firstImgs = Array.from(stage?.querySelectorAll('.shoe-card img') || []).slice(
              0,
              4
            );
            await Promise.allSettled(
              firstImgs.map((img) =>
                img.decode ? img.decode().catch(() => {}) : Promise.resolve()
              )
            );
          })(),
          new Promise((res) => setTimeout(res, 2500)),
        ]);
      } finally {
        runIntro();
      }
    };

    waitReady();
    const failsafeTimer = setTimeout(runIntro, 4000);

    const handleResize = () => {
      computeGk(itemsRef.current[curRef.current].words);
      positionRailAndPill(curRef.current, false);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      clearTimeout(failsafeTimer);
      stopAutoplay();
      if (wheelStateRef.current.stepTimer) clearTimeout(wheelStateRef.current.stepTimer);
      window.removeEventListener('resize', handleResize);
      document.body.classList.remove('arcade-locked');
      document.title = 'P2P Rental – Nền tảng cho thuê đồ giữa cá nhân';
    };
  }, [computeGk, positionRailAndPill, stopAutoplay]);

  // Hover parallax and idle float (one rAF loop, Section 8)
  useEffect(() => {
    let rafId = 0;
    let tx = 0;
    let ty = 0;
    let mx = 0;
    let my = 0;
    const startTs = performance.now();
    const hasFinePointer = window.matchMedia?.('(pointer: fine)').matches;

    const onPointerMove = (e) => {
      if (!hasFinePointer || isSmallLayout() || reducedMotionRef.current) return;
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const onPointerLeave = () => {
      tx = 0;
      ty = 0;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);

    const tick = (now) => {
      rafId = requestAnimationFrame(tick);
      if (reducedMotionRef.current || isSmallLayout()) return;

      mx += (tx - mx) * 0.07;
      my += (ty - my) * 0.07;

      const u = getU();
      const stage = stageRef.current;
      if (stage) {
        const pxNodes = stage.querySelectorAll('.px');
        pxNodes.forEach((node) => {
          const d = Number(node.getAttribute('data-d') || 0);
          node.style.setProperty('--px-x', `${(-mx * d * u).toFixed(2)}px`);
          node.style.setProperty('--px-y', `${(-my * d * 0.6 * u).toFixed(2)}px`);
        });
      }

      const bob = introDoneRef.current
        ? Math.sin(((now - startTs) / 1000) * ((2 * Math.PI) / 4.2))
        : 0;

      if (shoeFloatRef.current) {
        shoeFloatRef.current.style.transform = `translate3d(${(mx * 8 * u).toFixed(2)}px, ${(
          bob *
          -7 *
          u
        ).toFixed(2)}px, 0) rotateY(${(mx * 9).toFixed(2)}deg) rotateX(${(-my * 5).toFixed(
          2
        )}deg)`;
      }

      if (shadowRef.current && introDoneRef.current) {
        shadowRef.current.style.transform = `translate(-50%, -50%) scale(${(
          1 +
          bob * 0.05
        ).toFixed(4)}, 1)`;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  // Desktop mouse wheel inertia stepper (Section 7)
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    const onWheel = (e) => {
      if (isSmallLayout() || guideOpen || bagOpen) return;
      e.preventDefault();
      stopAutoplay();

      let dx = e.deltaX;
      let dy = e.deltaY;
      if (e.deltaMode === 1) {
        dx *= 33;
        dy *= 33;
      } else if (e.deltaMode === 2) {
        dx *= window.innerHeight;
        dy *= window.innerHeight;
      }

      const raw = Math.abs(dy) >= Math.abs(dx) ? dy : dx;
      const a = Math.abs(raw);
      if (a < 0.5) return;

      const dir = raw > 0 ? 1 : -1;
      const now = performance.now();
      const ws = wheelStateRef.current;

      if (now - ws.lastEventTs > 180 || (ws.lastDir !== 0 && dir !== ws.lastDir)) {
        ws.history = [];
        ws.armed = true;
      }
      ws.lastEventTs = now;
      ws.lastDir = dir;

      if (ws.history.length > 0 && a < ws.lastVal * 0.97) {
        ws.armed = true;
      }
      ws.lastVal = a;

      const last4 = ws.history.slice(-4);
      const avg = last4.length ? last4.reduce((s, v) => s + v, 0) / last4.length : 0;

      const isImpulse =
        ws.armed && (ws.history.length === 0 || a > avg * 1.35 + 2);
      const isSustained =
        ws.history.length >= 2 &&
        a >= avg * 0.98 &&
        a >= 8 &&
        now - ws.lastStepTs >= 1200;

      ws.history.push(a);
      if (ws.history.length > 10) ws.history.shift();

      if (isImpulse) {
        ws.armed = false;
        requestStep(dir);
      } else if (isSustained) {
        requestStep(dir);
      }
    };

    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [bagOpen, guideOpen, requestStep, stopAutoplay]);

  const handleToggleWishlist = useCallback(() => {
    stopAutoplay();
    const currentItem = itemsRef.current[curRef.current];
    const currentList = wishlistRef.current;
    const exists = currentList.includes(currentItem.num);
    const next = exists
      ? currentList.filter((n) => n !== currentItem.num)
      : [...currentList, currentItem.num];
    setWishlist(next);
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(next));
    } catch {}
    showToast(
      exists
        ? `Đã bỏ "${currentItem.shortName}" khỏi danh sách yêu thích`
        : `Đã lưu "${currentItem.shortName}" vào yêu thích`,
      exists ? 'info' : 'success'
    );
  }, [showToast, stopAutoplay]);

  // Add to bag + quadratic Bezier flyer (Section 9)
  const handleAddToBag = useCallback(() => {
    stopAutoplay();
    const itemToAdd = itemsRef.current[curRef.current];
    const sourceCard = shoeCardRefs.current[curRef.current];
    const targetKey = bKeyRef.current;

    const persistAdded = () => {
      setBagCount((c) => c + 1);
      setBagItems((prev) => {
        const next = [...prev, itemToAdd];
        try {
          localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });

      if (!reducedMotionRef.current && bBadgeRef.current?.animate) {
        bBadgeRef.current.animate(
          [
            { transform: 'scale(0)' },
            { transform: 'scale(1.35)', offset: 0.6 },
            { transform: 'scale(1)' },
          ],
          { duration: 480, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' }
        );
      }

      if (!reducedMotionRef.current && targetKey?.animate) {
        targetKey.animate(
          [
            { transform: 'scale(1, 1)' },
            { transform: 'scale(1.28, 0.8)', offset: 0.3 },
            { transform: 'scale(0.9, 1.1)', offset: 0.65 },
            { transform: 'scale(1, 1)' },
          ],
          { duration: 520, easing: 'ease-out' }
        );
      }

      // Count up shipping / delivery protection progress bar over 900ms cubic ease-out
      const fromVal = subtotal;
      const toVal = Math.min(FREE_DELIVERY_THRESHOLD, fromVal + itemToAdd.pricePerDay);
      if (reducedMotionRef.current) {
        setSubtotal(toVal);
        setFreeShipReached(toVal >= FREE_DELIVERY_THRESHOLD);
      } else {
        const startT = performance.now();
        const stepCount = (now) => {
          const t = Math.min(1, (now - startT) / 900);
          const eased = 1 - Math.pow(1 - t, 3);
          const v = Math.round(fromVal + (toVal - fromVal) * eased);
          setSubtotal(v);
          if (v >= FREE_DELIVERY_THRESHOLD) setFreeShipReached(true);
          if (t < 1) requestAnimationFrame(stepCount);
        };
        requestAnimationFrame(stepCount);
      }

      showToast(
        `Đã thêm "${itemToAdd.shortName}" (${formatCurrencyVND(itemToAdd.pricePerDay)}/ngày) vào giỏ thuê`,
        'success'
      );
    };

    if (reducedMotionRef.current || !sourceCard || !targetKey) {
      persistAdded();
      return;
    }

    const startRect = sourceCard.getBoundingClientRect();
    const endRect = targetKey.getBoundingClientRect();

    const flyer = document.createElement('div');
    flyer.className = 'arcade-flyer';
    flyer.style.left = `${startRect.left}px`;
    flyer.style.top = `${startRect.top}px`;
    flyer.style.width = `${startRect.width}px`;
    flyer.style.height = `${startRect.height}px`;
    const img = document.createElement('img');
    img.src = resolveAssetUrl(itemToAdd.image);
    img.alt = itemToAdd.shortName;
    flyer.appendChild(img);
    document.body.appendChild(flyer);

    const startX = startRect.left;
    const startY = startRect.top;
    const endX = endRect.left + endRect.width / 2 - startRect.width / 2;
    const endY = endRect.top + endRect.height / 2 - startRect.height / 2;
    const dx = endX - startX;
    const ctrlX = startX + dx * 0.5 + dx * 0.1;
    const ctrlY = Math.min(startY, endY) - 160;

    const frames = [];
    for (let i = 0; i <= 16; i += 1) {
      const t = i / 16;
      const omt = 1 - t;
      const x = omt * omt * startX + 2 * omt * t * ctrlX + t * t * endX;
      const y = omt * omt * startY + 2 * omt * t * ctrlY + t * t * endY;
      const scale = 1 - 0.9 * t;
      const rot = -18 * t;
      const opacity = t > 0.92 ? Math.max(0, 1 - (t - 0.92) / 0.08) : 1;
      frames.push({
        transform: `translate3d(${x - startX}px, ${y - startY}px, 0) scale(${scale}) rotate(${rot}deg)`,
        opacity,
      });
    }

    const flyAnim = flyer.animate(frames, {
      duration: 950,
      easing: 'cubic-bezier(.45,0,.35,1)',
      fill: 'forwards',
    });

    const cleanupFlyer = () => {
      flyer.remove();
      persistAdded();
    };

    if (flyAnim.finished) {
      flyAnim.finished.then(cleanupFlyer).catch(cleanupFlyer);
    } else {
      setTimeout(cleanupFlyer, 960);
    }
  }, [showToast, stopAutoplay, subtotal]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'Escape') {
        setGuideOpen(false);
        setBagOpen(false);
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(curRef.current - 1, { fromUser: true });
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(curRef.current + 1, { fromUser: true });
      } else if (e.key.toLowerCase() === 'x') {
        stopAutoplay();
        setGuideOpen((v) => !v);
      } else if (e.key.toLowerCase() === 'y') {
        handleToggleWishlist();
      } else if (e.key.toLowerCase() === 'b') {
        handleAddToBag();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [go, handleAddToBag, handleToggleWishlist, stopAutoplay]);

  const handleOpenActiveItem = useCallback(() => {
    stopAutoplay();
    const target = itemsRef.current[curRef.current];
    if (target?._id) {
      navigate(`/items/${target._id}`);
    } else {
      navigate('/items');
    }
  }, [navigate, stopAutoplay]);

  const progressPct = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100);

  return (
    <div
      ref={stageRef}
      className="arcade-stage pre"
      onTouchStart={(e) => {
        const t = e.touches[0];
        if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(e) => {
        const start = touchStartRef.current;
        const t = e.changedTouches[0];
        touchStartRef.current = null;
        if (!start || !t) return;
        const dx = t.clientX - start.x;
        const dy = t.clientY - start.y;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
          go(curRef.current + (dx < 0 ? 1 : -1), { fromUser: true });
        }
      }}
    >
      {/* Top-center console navigation bridge */}
      <nav aria-label="Điều hướng chính" className="arcade-topnav px" data-d="6">
        <Link to="/" className="arcade-topnav-link">
          P2P Rental
        </Link>
        <Link to="/items" className="arcade-topnav-link">
          Khám phá tất cả
        </Link>
        <Link to="/items?view=map" className="arcade-topnav-link">
          Bản đồ
        </Link>
        <Link to="/my-items/new" className="arcade-topnav-link">
          Đăng đồ
        </Link>
        {isAuthenticated ? (
          <Link to="/bookings" className="arcade-topnav-link arcade-topnav-cta">
            {user?.name?.split(' ').slice(-1)[0] || 'Đơn thuê'}
          </Link>
        ) : (
          <Link to="/login" className="arcade-topnav-link arcade-topnav-cta">
            Đăng nhập
          </Link>
        )}
      </nav>

      {/* 1. Account Block */}
      <div className="acct tl px" data-d="8">
        <div className="hx-wrap acct-hex">
          <svg className="hx" aria-hidden="true">
            <use href="#hexS" />
          </svg>
          <div className="hx-inner">
            <div className="acct-avatar">
              <img
                src={resolveAssetUrl(activeItem.image)}
                alt={activeItem.shortName}
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>
        <div className="acct-meta">
          <span className="acct-label">Điểm uy tín</span>
          <span className="acct-pts">2,230</span>
        </div>
        <span className="gold-pill">GOLD</span>
      </div>

      {/* 2. Product Panel */}
      <aside className="prod tr px" data-d="8" aria-label="Thông số sản phẩm đang chọn">
        <div className="prod-brand">P2P RENTAL</div>
        <div className="prod-list">
          <div className="prod-row prod-head">
            <div className="hx-wrap prod-head-hex">
              <svg className="hx" aria-hidden="true">
                <use href="#hexS" />
              </svg>
              <div className="hx-inner">
                <span className="mask">
                  <span ref={prodNumRef} className="mask-inner prod-num">
                    {shownItem.num}
                  </span>
                </span>
              </div>
            </div>
            <div className="prod-head-text">
              <span className="mask">
                <span ref={prodNameRef} className="mask-inner prod-name">
                  {shownItem.shortName}
                </span>
              </span>
              <span className="mask">
                <span ref={prodSubRef} className="mask-inner prod-sub">
                  {shownItem.categoryLabel} · {shownItem.colourway}
                </span>
              </span>
            </div>
          </div>

          <div className="prod-row prod-feat">
            <div className="hx-wrap prod-feat-hex">
              <svg className="hx" aria-hidden="true">
                <use href="#hexS" />
              </svg>
              <div className="hx-inner">
                <MapPin className="prod-feat-icon" aria-hidden="true" />
              </div>
            </div>
            <div>
              <div className="mask">
                <div ref={prodLocRef} className="mask-inner prod-feat-title">
                  {shownItem.location}
                </div>
              </div>
              <div className="prod-feat-sub">GIAO NHẬN</div>
            </div>
          </div>

          <div className="prod-row prod-feat">
            <div className="hx-wrap prod-feat-hex">
              <svg className="hx" aria-hidden="true">
                <use href="#hexS" />
              </svg>
              <div className="hx-inner">
                <ShieldCheck className="prod-feat-icon" aria-hidden="true" />
              </div>
            </div>
            <div>
              <div className="mask">
                <div ref={prodDepRef} className="mask-inner prod-feat-title">
                  {formatCurrencyVND(shownItem.depositAmount)}
                </div>
              </div>
              <div className="prod-feat-sub">CỌC VIETQR</div>
            </div>
          </div>

          <div className="prod-row prod-feat">
            <div className="hx-wrap prod-feat-hex">
              <svg className="hx" aria-hidden="true">
                <use href="#hexS" />
              </svg>
              <div className="hx-inner">
                <Star className="prod-feat-icon" aria-hidden="true" />
              </div>
            </div>
            <div>
              <div className="mask">
                <div ref={prodRateRef} className="mask-inner prod-feat-title">
                  {shownItem.ratingAvg.toFixed(1)} ★ · {shownItem.rentCount} lượt
                </div>
              </div>
              <div className="prod-feat-sub">UY TÍN THẬT</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile wrapper stays display:contents on desktop */}
      <div className="hero-mobile-box">
        {/* 3. Giant Background Model Name */}
        <div ref={giantRef} className="giant c px" data-d="14" aria-hidden="true">
          <span className="w">
            {Array.from(giantWords[0] || '').map((ch, idx) => (
              <span key={`w0-${idx}-${ch}`} className="ch">
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            ))}
          </span>
          <span className="gap" />
          <span className="w">
            {Array.from(giantWords[1] || '').map((ch, idx) => (
              <span key={`w1-${idx}-${ch}`} className="ch">
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            ))}
          </span>
        </div>

        {/* 4. Ground Shadow */}
        <div ref={shadowRef} className="shadow c" aria-hidden="true" />

        {/* 5. Center Hero Product Showcase (12 stacked layers) */}
        <div className="shoeWrap c">
          <div ref={shoeFloatRef} className="shoeFloat">
            {items.map((item, idx) => (
              <div
                key={item.num}
                ref={(el) => {
                  shoeLayerRefs.current[idx] = el;
                }}
                className={`shoe ${idx === cur ? 'active' : ''}`}
              >
                <div
                  ref={(el) => {
                    shoeCardRefs.current[idx] = el;
                  }}
                  role="button"
                  tabIndex={idx === cur ? 0 : -1}
                  aria-label={`Xem chi tiết ${item.shortName}`}
                  onClick={handleOpenActiveItem}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenActiveItem();
                    }
                  }}
                  className="shoe-card"
                >
                  <img
                    src={resolveAssetUrl(item.image)}
                    alt={item.matchTitle}
                    referrerPolicy="no-referrer"
                  />
                  <span className="shoe-cta-chip">
                    {formatCurrencyVND(item.pricePerDay)}/ngày
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 6. Selector Rail & Sliding Pill */}
      <div className="sel c px" data-d="5">
        <button
          type="button"
          className="arr"
          aria-label="Món đồ trước"
          disabled={cur === 0}
          onClick={() => go(cur - 1, { fromUser: true })}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <div ref={railRef} className="rail">
          <div ref={trackRef} className="track">
            <div ref={pillRef} className="pill" aria-hidden="true">
              <div className="pill-glyph">
                <div className="pill-ring" />
              </div>
              <span className="pill-label">Chọn</span>
            </div>

            {items.map((item, idx) => (
              <button
                key={item.num}
                ref={(el) => {
                  thumbRefs.current[idx] = el;
                }}
                type="button"
                aria-label={`${item.num} ${item.shortName} (${item.colourway})`}
                aria-pressed={idx === cur}
                onClick={() => go(idx, { fromUser: true })}
                className={`th ${idx === cur ? 'sel-th' : ''}`}
              >
                {item.isNew && <span className="dot" aria-hidden="true" />}
                <span className="disc">
                  <img
                    src={resolveAssetUrl(item.image)}
                    alt={item.shortName}
                    referrerPolicy="no-referrer"
                  />
                </span>
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="arr"
          aria-label="Món đồ tiếp theo"
          disabled={cur === items.length - 1}
          onClick={() => go(cur + 1, { fromUser: true })}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>

      {/* 7. Description */}
      <p className="desc bl px" data-d="6">
        <span className="mask">
          <span ref={descRef} className="mask-inner">
            {shownItem.description}
          </span>
        </span>
      </p>

      {/* 8. Shipping / Delivery Protection Progress Bar */}
      <div
        className="ship bc px"
        data-d="6"
        role="button"
        tabIndex={0}
        onClick={() => setBagOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setBagOpen(true);
          }
        }}
        title="Xem giỏ đồ thuê đã chọn"
      >
        <div className="ship-hex-wrap">
          <div className="hx-wrap ship-hex">
            <svg className="hx" aria-hidden="true">
              <use href="#hexS" />
            </svg>
            <div className="hx-inner">
              <svg viewBox="0 0 28 28" className="h-[58%] w-[58%]" aria-hidden="true">
                <polygon
                  points="14,3 24,8.5 24,19.5 14,25 4,19.5 4,8.5"
                  fill="var(--esp)"
                  stroke="var(--gold)"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <polyline
                  points="4,8.5 14,14 24,8.5"
                  fill="none"
                  stroke="var(--gold)"
                  strokeWidth="1.6"
                />
                <line
                  x1="14"
                  y1="14"
                  x2="14"
                  y2="25"
                  stroke="var(--gold)"
                  strokeWidth="1.6"
                />
              </svg>
            </div>
          </div>
          <div className="ship-nub" aria-hidden="true" />
        </div>

        <div className="ship-bar">
          <div className="ship-fill" style={{ width: `${progressPct}%` }}>
            <div className="ship-fill-tip" />
          </div>
          <span className="ship-val">
            {Math.round(subtotal / 1000)}k / <em>{Math.round(FREE_DELIVERY_THRESHOLD / 1000)}k</em>
          </span>
        </div>

        <span className="ship-lbl">
          <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
          {freeShipReached ? 'Miễn phí giao nhận' : 'Ưu đãi giao tận nơi'}
        </span>
      </div>

      {/* 9. Console Action Keys */}
      <div className="mobile-actions-row">
        <button
          type="button"
          className="act-btn act-x bl px"
          data-d="6"
          onClick={() => {
            stopAutoplay();
            setGuideOpen(true);
          }}
        >
          <span className="key-circle">X</span>
          <span>Hướng dẫn thuê</span>
        </button>

        <button
          type="button"
          className="act-btn act-y bc px"
          data-d="6"
          onClick={handleToggleWishlist}
        >
          <span className="key-circle">
            {isWishlisted ? (
              <Heart className="h-4 w-4 fill-rose-500 text-rose-500" aria-hidden="true" />
            ) : (
              'Y'
            )}
          </span>
          <span>{isWishlisted ? 'Đã yêu thích' : 'Yêu thích'}</span>
        </button>

        <button
          type="button"
          className="act-btn act-b br px"
          data-d="6"
          onClick={handleAddToBag}
        >
          <span ref={bKeyRef} className="key-circle">
            B
            <span
              ref={bBadgeRef}
              className={`act-badge ${bagCount > 0 ? 'visible' : ''}`}
            >
              {bagCount}
            </span>
          </span>
          <span>Đặt thuê · {formatCurrencyVND(activeItem.pricePerDay)}</span>
        </button>
      </div>

      {/* Rental Guide Modal (X) */}
      {guideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Hướng dẫn thuê đồ"
        >
          <div className="liquid-glass-strong w-full max-w-lg rounded-3xl p-6 text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-200/70 pb-3 dark:border-white/10">
              <h2 className="text-lg font-extrabold">Quy trình thuê đồ an toàn trên P2P Rental</h2>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Đóng hướng dẫn"
                className="rounded-full p-1.5 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <p>
                <strong>1. Chọn thiết bị &amp; ngày trống:</strong> Cuộn chuột hoặc dùng phím mũi tên
                ← / → để chuyển nhanh qua 12 thiết bị nổi bật, bấm vào ảnh giữa màn hình để xem lịch
                trống theo ngày.
              </p>
              <p>
                <strong>2. Đặt cọc minh bạch qua VietQR:</strong> Tiền cọc giữ đồ được đối chiếu rõ
                ràng kèm hợp đồng điện tử in sẵn.
              </p>
              <p>
                <strong>3. Bàn giao có ảnh &amp; chat trực tiếp:</strong> Chụp ảnh tình trạng khi
                nhận và trả đồ để bảo vệ quyền lợi cả hai bên.
              </p>
            </div>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => {
                  setGuideOpen(false);
                  handleOpenActiveItem();
                }}
                className="liquid-btn-primary rounded-xl px-4 py-2 text-sm font-bold text-white cursor-pointer"
              >
                Xem &amp; Đặt thuê món này
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rental Bag Modal (Progress bar click) */}
      {bagOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Danh sách món đồ vừa chọn thuê"
        >
          <div className="liquid-glass-strong w-full max-w-lg rounded-3xl p-6 text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-200/70 pb-3 dark:border-white/10">
              <h2 className="text-lg font-extrabold">Danh sách món đồ đã chọn ({bagItems.length})</h2>
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                aria-label="Đóng danh sách"
                className="rounded-full p-1.5 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto">
              {bagItems.length === 0 ? (
                <p className="py-4 text-center text-sm text-slate-600 dark:text-slate-400">
                  Chưa có món đồ nào trong giỏ. Bấm nút <strong>B · Đặt thuê</strong> để thêm ngay!
                </p>
              ) : (
                bagItems.map((it, idx) => (
                  <div
                    key={`${it.num}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/70 p-2.5 dark:border-white/10 dark:bg-slate-800/70"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={resolveAssetUrl(it.image)}
                        alt={it.shortName}
                        className="h-12 w-16 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold">{it.shortName}</p>
                        <p className="text-xs text-emerald-700 dark:text-emerald-400">
                          {formatCurrencyVND(it.pricePerDay)} / ngày · {it.location}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setBagOpen(false);
                        navigate(it._id ? `/items/${it._id}` : '/items');
                      }}
                      className="liquid-btn-primary shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                    >
                      Đặt lịch
                    </button>
                  </div>
                ))
              )}
            </div>
            <div className="mt-5 flex justify-between gap-2.5 border-t border-slate-200/70 pt-4 dark:border-white/10">
              {bagItems.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setBagItems([]);
                    setBagCount(0);
                    setSubtotal(BASE_SHIPPING_PROGRESS);
                    setFreeShipReached(false);
                    try {
                      localStorage.removeItem(BAG_STORAGE_KEY);
                    } catch {}
                  }}
                  className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Xóa giỏ
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => {
                  setBagOpen(false);
                  handleOpenActiveItem();
                }}
                className="liquid-btn-primary rounded-xl px-4 py-2 text-sm font-bold text-white cursor-pointer"
              >
                Đặt lịch món đang xem
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ArcadeHeroStage;
